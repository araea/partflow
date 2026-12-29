// 顺码目录引擎：折叠键倒排索引 + 视图模型缓存 + 虚拟窗口令牌流。
// 纯逻辑，无 DOM 依赖，可在 Node 与浏览器中复用；语义与 2.x 的 catalog 分组/搜索保持一致。
(function (root) {
  'use strict';
  const M = root.SortQR || (typeof require === 'function' ? require('./model.js') : null);

  const TOKEN = {SECTION: 0, VARIANT: 1, ROW: 2, PAIR: 3, EMPTY: 4};
  const PAIR_RE = /^(.*949)([34])([A-Z0-9]{3})$/;

  class LRU {
    constructor(limit = 64) { this.limit = limit; this.map = new Map(); }
    get(key) {
      const value = this.map.get(key);
      if (value === undefined) return undefined;
      this.map.delete(key); this.map.set(key, value);
      return value;
    }
    set(key, value) {
      if (this.map.has(key)) this.map.delete(key);
      else if (this.map.size >= this.limit) this.map.delete(this.map.keys().next().value);
      this.map.set(key, value);
      return value;
    }
    clear() { this.map.clear(); }
    get size() { return this.map.size; }
  }

  const fold = text => M.codeOf(String(text ?? ''));

  class CatalogEngine {
    constructor() {
      this.version = 0;
      this.entries = [];
      this.records = [];
      this.groups = [];
      this.byCategory = new Map();
      this.entryIndex = new Map();
      this.resolveFn = null;
      this.vmCache = new LRU(48);
      this.baseView = null;
      // Inverted index storage: unigram direct table, bigram open-addressed hash table.
      this._uPost = new Array(65536).fill(null);
      this._bMask = (1 << 17) - 1;
      this._bKeys = new Int32Array(this._bMask + 1).fill(-1);
      this._bPost = new Array(this._bMask + 1).fill(null);
      this.stamp = new Int32Array(0);
      this.stampId = 0;
      this._indexed = false;
    }

    setCatalog(entries, lookup, resolveFn) {
      this.version++;
      this.entries = entries;
      this.resolveFn = resolveFn || null;
      this.vmCache.clear();
      this.baseView = null;
      this.records = new Array(entries.length);
      this.groups = [];
      this.groupById = [];
      this.catGids = new Map();
      this.byCategory = new Map();
      this.entryIndex = new Map();

      const byCat = new Map();
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const detail = M.vendorDetails(entry.code) || null;
        const key = fold([entry.code, ...entry.aliases, entry.note, detail?.label, detail?.variant].join(' '));
        const category = M.catalogCategory(entry.note);
        const pair = PAIR_RE.exec(entry.code);
        const rec = {
          idx: i, entry, key, category, detail,
          side: pair ? (pair[2] === '4' ? '左' : '右') : null,
          family: pair ? pair[3] : null,
          pairKey: pair ? `${pair[1]}*${pair[3]}` : null,
          gid: -1
        };
        this.records[i] = rec;
        this.entryIndex.set(entry, i);
        let list = byCat.get(category);
        if (!list) { list = []; byCat.set(category, list); }
        list.push(rec);
      }

      // Group and order exactly like M.groupCatalog: family key sort, 右/左 → 左/右 pairs.
      let gid = 0;
      const catOrder = [...M.categories, undefined];
      for (const category of catOrder) {
        const recs = byCat.get(category);
        if (!recs || !recs.length) continue;
        const map = new Map();
        for (let i = 0; i < recs.length; i++) {
          const rec = recs[i];
          const k = rec.pairKey ?? rec.entry.code;
          let bucket = map.get(k);
          if (!bucket) { bucket = {family: rec.family, rows: []}; map.set(k, bucket); }
          bucket.rows.push({entry: rec.entry, side: rec.side, record: rec});
        }
        const keys = [...map.keys()].sort();
        const display = [];
        for (let i = 0; i < keys.length; i++) {
          const bucket = map.get(keys[i]);
          if (bucket.rows[0].side === '右' && bucket.rows.length === 2) bucket.rows.reverse();
          const group = {gid: gid++, category, family: bucket.family, rows: bucket.rows, detail: bucket.rows[0].record.detail};
          for (const row of bucket.rows) row.record.gid = group.gid;
          display.push(group);
          this.groups.push(group);
          this.groupById[group.gid] = group;
        }
        this.byCategory.set(category, display);
        const ids = new Int32Array(display.length);
        for (let i = 0; i < display.length; i++) ids[i] = display[i].gid;
        this.catGids.set(category, ids);
      }

      // The inverted index is built lazily on the first text query so startup and plain browsing
      // never pay for it; app.js warms it during idle time.
      this._indexed = false;
      if (this.stamp.length !== entries.length) { this.stamp = new Int32Array(entries.length); this.stampId = 0; }
      return this;
    }

    ensureIndex() { if (!this._indexed) this._buildIndex(); return this; }

    _buildIndex() {
      this._indexed = true;
      const bKeys = this._bKeys, bPost = this._bPost, bMask = this._bMask;
      const uPost = this._uPost;
      // Forget the previous build's slots/keys so rebuilds start clean.
      if (this._lastB) for (let t = 0; t < this._lastB.length; t++) {
        const slot = this._lastB[t]; bKeys[slot] = -1; bPost[slot] = null;
      }
      if (this._lastU) for (let t = 0; t < this._lastU.length; t++) uPost[this._lastU[t]] = null;
      const touchedU = [];
      const touchedB = [];
      const uStamp = new Int32Array(65536);
      const bStamp = new Int32Array(bMask + 1);
      const records = this.records;
      for (let i = 0; i < records.length; i++) {
        const words = records[i].key.split(/\s+/);
        for (let w = 0; w < words.length; w++) {
          const word = words[w];
          if (!word) continue;
          for (let p = 0; p < word.length; p++) {
            const c = word.charCodeAt(p);
            if (uStamp[c] !== i + 1) {
              uStamp[c] = i + 1;
              let list = uPost[c];
              if (!list) { list = uPost[c] = []; touchedU.push(c); }
              list.push(i);
            }
            if (p + 1 < word.length) {
              const key = (c << 16) | word.charCodeAt(p + 1);
              let slot = (Math.imul(key, 0x9E3779B1) >>> 15) & bMask;
              while (true) {
                const k = bKeys[slot];
                if (k === key) {
                  if (bStamp[slot] !== i + 1) { bStamp[slot] = i + 1; bPost[slot].push(i); }
                  break;
                }
                if (k === -1) {
                  bKeys[slot] = key;
                  bStamp[slot] = i + 1;
                  bPost[slot] = [i];
                  touchedB.push(slot);
                  break;
                }
                slot = (slot + 1) & bMask;
              }
            }
          }
        }
      }
      for (let t = 0; t < touchedU.length; t++) {
        const list = uPost[touchedU[t]];
        uPost[touchedU[t]] = Int32Array.from(list);
      }
      for (let t = 0; t < touchedB.length; t++) {
        const list = bPost[touchedB[t]];
        bPost[touchedB[t]] = Int32Array.from(list);
      }
      this._lastB = touchedB;
      this._lastU = touchedU;
    }

    _postingFor(word) {
      if (word.length === 1) return this._uPost[word.charCodeAt(0)] || null;
      for (let p = 0; p + 1 < word.length; p++) {
        const key = (word.charCodeAt(p) << 16) | word.charCodeAt(p + 1);
        let slot = (Math.imul(key, 0x9E3779B1) >>> 15) & this._bMask;
        let found = null;
        while (true) {
          const k = this._bKeys[slot];
          if (k === key) { found = this._bPost[slot]; break; }
          if (k === -1) break;
          slot = (slot + 1) & this._bMask;
        }
        if (!found) return null;
        if (!this._rare || found.length < this._rare.length) this._rare = found;
      }
      const rarest = this._rare;
      this._rare = null;
      return rarest;
    }

    // Return ascending record indices matching ALL words in the folded query, plus exact resolution.
    matchQuery(queryFold) {
      if (!queryFold) return null;
      if (!this._indexed) this._buildIndex();
      const words = queryFold.split(/\s+/).filter(Boolean);
      if (!words.length) return null;
      const records = this.records;
      if (this.stamp.length !== records.length) { this.stamp = new Int32Array(records.length); this.stampId = 0; }
      let candidates = null;
      for (let wi = 0; wi < words.length; wi++) {
        const word = words[wi];
        const posting = this._postingFor(word);
        if (!posting || !posting.length) { candidates = []; break; }
        if (candidates === null) {
          const out = [];
          for (let i = 0; i < posting.length; i++) {
            const idx = posting[i];
            if (records[idx].key.includes(word)) out.push(idx);
          }
          candidates = out;
        } else if (!candidates.length) break;
        else if (posting.length <= candidates.length) {
          const stamp = ++this.stampId;
          for (let i = 0; i < candidates.length; i++) this.stamp[candidates[i]] = stamp;
          const out = [];
          for (let i = 0; i < posting.length; i++) {
            const idx = posting[i];
            if (this.stamp[idx] === stamp && records[idx].key.includes(word)) out.push(idx);
          }
          candidates = out;
        } else {
          const out = [];
          for (let i = 0; i < candidates.length; i++) {
            const idx = candidates[i];
            if (records[idx].key.includes(word)) out.push(idx);
          }
          candidates = out;
        }
      }
      candidates = candidates || [];
      // Exact part resolution (suffix matching) can add an entry that has no matching key.
      if (M.codePattern.test(queryFold) && this.resolveFn) {
        const resolved = this.resolveFn(queryFold);
        if (resolved) {
          const idx = this.entryIndex.get(resolved);
          if (idx !== undefined && !candidates.includes(idx)) {
            let lo = 0, hi = candidates.length;
            while (lo < hi) { const mid = (lo + hi) >> 1; if (candidates[mid] < idx) lo = mid + 1; else hi = mid; }
            candidates.splice(lo, 0, idx);
          }
        }
      }
      return candidates;
    }

    view(queryRaw, scopes, heights) {
      const query = fold(queryRaw);
      const scopeList = scopes && scopes.size ? [...scopes].sort() : [];
      const key = `${query}\u0000${scopeList.join(',')}`;
      const cached = this.vmCache.get(key);
      if (cached) return cached;
      const view = this._buildView(query, scopeList, heights);
      this.vmCache.set(key, view);
      return view;
    }

    _buildView(query, scopeList, heights) {
      const scopeSet = scopeList.length ? new Set(scopeList) : null;
      const matched = query ? this.matchQuery(query) : null;
      const tokens = [];
      const visibleCodes = [];
      let total = 0, ready = 0;
      const self = this;
      const records = this.records;

      // Emit groups in display order for a gid iterator. Sections/variants are emitted lazily so
      // filtered views only touch matching groups (O(matches) instead of O(catalog)).
      const emit = gids => {
        let currentCat = null, sectionIndex = -1, count = 0, variant = null, started = false;
        const closeSection = () => {
          if (started && count === 0) tokens.length = sectionIndex;
          else if (started) tokens[sectionIndex] = {type: TOKEN.SECTION, category: currentCat, count, height: heights.section};
          started = false; count = 0; variant = null;
        };
        for (let gi = 0; gi < gids.length; gi++) {
          const group = self.groupById[gids[gi]];
          if (!group) continue;
          if (scopeSet && !scopeSet.has(group.category)) continue;
          if (!started || group.category !== currentCat) {
            if (started) closeSection();
            currentCat = group.category; started = true; sectionIndex = tokens.length; tokens.push(null); count = 0; variant = null;
          }
          const detail = group.detail;
          if (detail && detail.vendor === currentCat && detail.variant !== variant) {
            variant = detail.variant;
            tokens.push({type: TOKEN.VARIANT, text: variant, height: heights.variant});
          }
          if (group.rows.length === 2) {
            tokens.push({type: TOKEN.PAIR, category: currentCat, family: group.family, rows: group.rows, height: heights.pair});
          } else {
            tokens.push({type: TOKEN.ROW, category: currentCat, row: group.rows[0], height: heights.row});
          }
          const rows = group.rows;
          for (let r = 0; r < rows.length; r++) {
            const entry = rows[r].entry;
            visibleCodes.push(entry.code);
            if (entry.qrText || entry.image) ready++;
          }
          count += rows.length;
        }
        if (started) closeSection();
      };

      if (matched !== null) {
        if (matched.length) {
          const gidSet = new Set();
          for (let i = 0; i < matched.length; i++) {
            const gid = records[matched[i]].gid;
            if (gid >= 0) gidSet.add(gid);
          }
          const gids = [...gidSet].sort((a, b) => a - b);
          emit(gids);
        }
      } else {
        const catOrder = [...M.categories, undefined];
        for (let ci = 0; ci < catOrder.length; ci++) {
          const category = catOrder[ci];
          if (scopeSet && !scopeSet.has(category)) continue;
          const ids = this.catGids.get(category);
          if (ids) emit(ids);
        }
      }
      total = visibleCodes.length;
      const offsets = new Array(tokens.length + 1);
      offsets[0] = 0;
      for (let i = 0; i < tokens.length; i++) offsets[i + 1] = offsets[i] + tokens[i].height;
      if (!total) {
        const narrowed = Boolean(query || scopeSet);
        tokens.push({type: TOKEN.EMPTY, height: heights.empty, reset: narrowed, title: '', message: ''});
        offsets.push(offsets[offsets.length - 1] + heights.empty);
      }
      return {tokens, offsets, total, ready, visibleCodes, narrowed: Boolean(query || scopeSet), query, scopes: scopeList};
    }

    base(heights) {
      if (!this.baseView) this.baseView = this._buildView('', [], heights);
      return this.baseView;
    }
  }

  const api = {CatalogEngine, LRU, TOKEN, fold};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PartFlowEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
