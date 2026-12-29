(() => {
  'use strict';
  const M = SortQR;
  const QR = PartFlowQR;
  const E = PartFlowEngine;
  const $ = id => document.getElementById(id);
  const native = window.PartFlowAndroid;
  const svgNS = 'http://www.w3.org/2000/svg';
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const icon = name => {
    const s = document.createElementNS(svgNS, 'svg');
    s.classList.add('icon'); s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(svgNS, 'use'); u.setAttribute('href', `#i-${name}`); s.append(u);
    return s;
  };
  function button(label, cls, fn, symbol, suffix) {
    const b = make('button', `btn ${cls}`); b.type = 'button';
    if (symbol && !suffix) b.append(icon(symbol));
    b.append(label);
    if (symbol && suffix) b.append(icon(symbol));
    b.addEventListener('click', fn); return b;
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { tell('本机空间不足或存储不可用，改动可能无法续用。'); return false; }
  }
  const isJsdom = /jsdom/i.test(navigator.userAgent);
  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const canAnimate = (el, frames, options) => {
    if (reducedMotion() || typeof el?.animate !== 'function') return;
    try { el.animate(frames, options); } catch {}
  };
  const haptic = kind => { try { native?.haptic?.(kind); } catch {} };

  // ---------- Notice (snackbar with optional undo action) ----------
  let noticeTimer;
  function tell(msg, action) {
    clearTimeout(noticeTimer);
    const n = $('notice');
    n.replaceChildren(make('span', 'notice-text', msg));
    let actionButton = null;
    if (action && action.label) {
      actionButton = make('button', 'notice-action', action.label); actionButton.type = 'button';
      actionButton.addEventListener('click', () => { clearTimeout(noticeTimer); n.replaceChildren(); action.run?.(); });
      n.append(actionButton);
    }
    noticeTimer = setTimeout(() => { n.replaceChildren(); }, action ? 6000 : 4200);
    return actionButton;
  }
  const ERROR_KEY = 'partflow-errors';
  function logError(kind, detail) {
    console.error('PartFlow UI', kind, detail);
    const entries = read(ERROR_KEY, []);
    const next = [...(Array.isArray(entries) ? entries : []), { t: new Date().toISOString(), kind, detail: String(detail).slice(0, 300) }].slice(-30);
    try { localStorage.setItem(ERROR_KEY, JSON.stringify(next)); } catch {}
  }
  window.addEventListener('error', event => {
    if (event.message) logError('error', `${event.message} @ ${event.lineno}`);
  });
  window.addEventListener('unhandledrejection', event => {
    logError('rejection', event.reason?.stack || event.reason);
  });
  async function copy(text) {
    if (native) { native.copy(text); return true; }
    try { await navigator.clipboard.writeText(text); return true; }
    catch { return false; }
  }
  async function paste() {
    try { return native ? native.paste() : await navigator.clipboard.readText(); }
    catch { return ''; }
  }

  // ---------- Local store: catalog + images + atomic JSON snapshot ----------
  const DB_NAME = 'partflow-local', DB_VERSION = 5;
  let wake;
  let wakeRequest = false;
  let db;
  const imageCache = new Map();
  const IMAGE_CACHE_LIMIT = 24;

  function idbTx(stores, mode, apply) {
    return new Promise((resolve, reject) => {
      if (!db) { reject(new Error('本机料号库未打开。')); return; }
      const t = db.transaction(stores, mode);
      const out = {};
      t.oncomplete = () => resolve(out);
      t.onabort = () => reject(t.error || new Error('保存中断。'));
      t.onerror = () => reject(t.error || new Error('保存中断。'));
      try { apply(t, out); }
      catch (e) { try { t.abort(); } catch {} reject(e); }
    });
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = event => {
        const database = req.result, old = event.oldVersion, t = req.transaction;
        if (!database.objectStoreNames.contains('catalog')) database.createObjectStore('catalog', {keyPath: 'code'});
        if (!database.objectStoreNames.contains('images')) database.createObjectStore('images', {keyPath: 'code'});
        if (!database.objectStoreNames.contains('meta')) database.createObjectStore('meta', {keyPath: 'key'});
        const catalog = t.objectStore('catalog');
        const images = t.objectStore('images');
        const meta = t.objectStore('meta');
        const all = catalog.getAll();
        all.onsuccess = () => {
          const entries = new Map(all.result.map(e => [e.code, e]));
          if (old === 0) {
            for (const seed of M.seeds()) entries.set(seed.code, seed);
          } else {
            if (old < 2) {
              const {writes} = M.presetChanges(entries, true);
              for (const entry of writes) entries.set(entry.code, entry);
            }
            if (old < 4) for (const entry of entries.values()) {
              if (entry.templateQr !== true || !entry.qrText || !M.catalogCategory(entry.note, ['物产', '乔路铭'])) continue;
              const qrText = M.replacePart(entry.qrText, entry.code, entry.code);
              if (qrText && qrText !== entry.qrText) entry.qrText = qrText;
            }
          }
          // Normalize legacy photo QR blobs into the images store; catalog stays JSON-only.
          const clean = [];
          for (const entry of entries.values()) {
            const image = entry.image, thumb = entry.thumb;
            const rest = {...entry};
            delete rest.image; delete rest.thumb; delete rest.hasImage;
            if (image) {
              images.put({code: rest.code, image, thumb: thumb || null});
              rest.hasImage = true;
            }
            clean.push(rest);
            catalog.put(rest);
          }
          meta.put({key: 'catalog', entries: JSON.stringify(clean), count: clean.length, savedAt: Date.now()});
        };
      };
      req.onblocked = () => reject(new Error('请先关闭其他顺码窗口。'));
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        req.result.onversionchange = () => req.result.close();
        resolve(req.result);
      };
    });
  }

  async function loadImage(code) {
    if (imageCache.has(code)) {
      const rec = imageCache.get(code);
      imageCache.delete(code); imageCache.set(code, rec);
      return rec;
    }
    const out = await idbTx(['images'], 'readonly', (t, o) => { o.req = t.objectStore('images').get(code); });
    const rec = out.req?.result || null;
    if (rec) {
      if (imageCache.size >= IMAGE_CACHE_LIMIT) imageCache.delete(imageCache.keys().next().value);
      imageCache.set(code, rec);
    }
    return rec;
  }
  function dropImageCache(code) {
    if (code === undefined) imageCache.clear(); else imageCache.delete(code);
  }
  const SNAP_KEY = 'partflow-snapshot';
  function snapshotOf(entries) { return JSON.stringify(entries); }
  function cacheSnapshot(snapshot) {
    try { localStorage.setItem(SNAP_KEY, snapshot); return true; } catch { return false; }
  }
  function clearSnapshotCache() { try { localStorage.removeItem(SNAP_KEY); } catch {} }
  function readSnapshotCache() {
    try {
      const raw = localStorage.getItem(SNAP_KEY);
      if (typeof raw !== 'string' || !raw) return null;
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : null;
    } catch { return null; }
  }
  // Write catalog + images + snapshot atomically, then switch the in-memory catalog.
  async function writeCatalog(entries, change) {
    const snapshot = snapshotOf(entries);
    cacheSnapshot(snapshot);
    await idbTx(['catalog', 'images', 'meta'], 'readwrite', (t, o) => {
      change(t.objectStore('catalog'), t.objectStore('images'), t.objectStore('meta'));
      o.metaReq = t.objectStore('meta').put({key: 'catalog', entries: snapshot, count: entries.length, savedAt: Date.now()});
    });
    setCatalog(entries);
  }

  // ---------- Catalog state & engine ----------
  let catalogEntries = [], catalog = new Map(), lookup = new Map(), loaded = false, engineReady = false;
  let promptText = M.PROMPT;
  const engine = new E.CatalogEngine();
  let H = null;
  let rowStamp = 0;
  const resolvePart = code => M.resolvePart(code, lookup);
  const templateLinks = items => M.templateLinks(items, lookup);
  const TEMPLATE = {
    section: $('tpl-section'), variant: $('tpl-variant'), row: $('tpl-row'), pair: $('tpl-pair')
  };

  function readHeights() {
    const T = window.PartFlowTokens;
    const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const toPx = v => {
      const text = String(v).trim();
      const n = parseFloat(text);
      return text.endsWith('rem') ? n * rootFont : n;
    };
    const compact = document.documentElement.dataset.density === 'compact';
    const h = T?.heights || {};
    H = {
      section: toPx(compact ? (h.compactSection || '2.375rem') : (h.section || '2.625rem')),
      variant: toPx(compact ? (h.compactVariant || '1.625rem') : (h.variant || '1.75rem')),
      row: toPx(compact ? (h.compactRow || '3rem') : (h.row || '3.5rem')),
      pair: toPx(compact ? (h.compactPair || '7.5rem') : (h.pair || '8.25rem')),
      empty: toPx(compact ? (h.compactEmpty || '11rem') : (h.empty || '12rem'))
    };
    return H;
  }
  readHeights();

  function ensureEngine() {
    if (engineReady) return;
    engine.setCatalog(catalogEntries, lookup, resolvePart);
    engineReady = true;
  }
  function invalidateEngine() {
    engineReady = false;
    // Rebuild lazily; outstanding views are discarded.
    currentView = null; windowDirty = true; visibleRange = [-1, -1];
  }

  function setCatalog(entries) {
    catalogEntries = entries;
    lookup = M.index(entries);
    catalog = new Map(entries.map(e => [e.code, e]));
    for (const code of [...selectedCodes]) if (!catalog.has(code)) selectedCodes.delete(code);
    if (engineReady) { engine.setCatalog(entries, lookup, resolvePart); engineReady = true; }
    rowStamp++;
    updateCategoryCounts();
    invalidate('queue', 'library', 'scan');
  }
  function updateCategoryCounts() {
    if (!scopeButtons.length) return;
    const counts = new Map(M.categories.map(c => [c, 0]));
    for (const entry of catalogEntries) {
      const c = M.catalogCategory(entry.note);
      if (counts.has(c)) counts.set(c, counts.get(c) + 1);
    }
    for (const b of scopeButtons) {
      const scope = b.dataset.scope;
      const span = b.querySelector('.chip-count');
      if (span) span.textContent = scope ? String(counts.get(scope) || 0) : String(catalogEntries.length);
    }
  }
  async function saveTemplateLinks(links) {
    const build = addAliases => {
      const merged = new Map(catalog), writes = [];
      for (const {entry, fullCode, qrText} of links) {
        const aliases = addAliases && !entry.aliases.includes(fullCode) && entry.aliases.length < 8
          ? [...entry.aliases, fullCode] : entry.aliases;
        if (qrText === entry.qrText && aliases === entry.aliases) continue;
        const next = {...entry, qrText, aliases};
        if (entry.templateQr) next.templateQr = true;
        merged.set(entry.code, next); writes.push(next);
      }
      M.index(merged.values());
      return {merged, writes};
    };
    let built;
    try { built = build(true); } catch { built = build(false); }
    if (!built.writes.length) return 0;
    await writeCatalog([...built.merged.values()], (s, images) => {
      for (const entry of built.writes) { s.put(entry); if (entry.qrText) images.delete(entry.code); }
    }).catch(() => { throw new Error('无法保存自动关联的模板码，请检查本机存储空间。'); });
    return built.writes.length;
  }

  // ---------- Preferences & theme ----------
  let page = 'queue';
  let draftTimer, draftUndo;
  const preferences = read('partflow-preferences', {});
  let job = null, cursor = 0;
  const SERIALS_KEY = 'partflow-serials';
  function storedSerialBatches() {
    const stored = read(SERIALS_KEY, null);
    return stored && typeof stored.batches === 'object' && !Array.isArray(stored.batches)
      ? M.mergeSerialBatches(stored.batches, {}) : {};
  }
  let serials = {batches: storedSerialBatches(), assigned: {}, confirmedThrough: 0};
  const freshSerials = () => ({...serials, assigned: {}, confirmedThrough: 0});
  function persistSerialBatches(batches) { return save(SERIALS_KEY, {batches}); }
  const isComplete = () => Boolean(job && cursor === job.items.length);
  let acceptedAt = -Infinity;
  let scanGeneration = 0, scanHasCode = false;
  let railColors = null;

  const draft = $('draft');
  const storedDraft = read('partflow-draft', '');
  draft.value = typeof storedDraft === 'string' ? storedDraft : '';
  $('prompt-text').textContent = promptText;
  $('boost').checked = preferences.boost !== false;
  $('auto-serial').checked = preferences.autoSerial !== false;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const PALETTES = ['olive', 'mist', 'indigo', 'clay'];
  function readRailColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = n => cs.getPropertyValue(n).trim();
    railColors = {primary: v('--primary'), ink: v('--ink'), layer2: v('--layer-2'), layer: v('--layer'), error: v('--error'), muted: v('--muted'), paper: v('--paper')};
  }
  function applyTheme() {
    const root = document.documentElement;
    const chosen = preferences.themeMode === 'light' || preferences.themeMode === 'dark' ? preferences.themeMode : 'system';
    const mode = chosen === 'system' ? (dark.matches ? 'dark' : 'light') : chosen;
    root.dataset.theme = mode;
    root.dataset.palette = PALETTES.includes(preferences.theme) ? preferences.theme : 'olive';
    root.dataset.textsize = preferences.textSize === 'large' ? 'large' : 'standard';
    root.dataset.density = preferences.density === 'compact' ? 'compact' : 'comfortable';
    for (const b of $('theme-mode').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.mode === chosen));
    for (const b of $('theme-textsize').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.size === root.dataset.textsize));
    for (const b of $('theme-density').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.density === root.dataset.density));
    for (const input of $('theme-palette').querySelectorAll('input')) input.checked = input.value === root.dataset.palette;
    readRailColors();
    const oldRow = H?.row;
    readHeights();
    if (oldRow !== H.row) refreshLayoutCaches();
    native?.setDark(mode === 'dark', getComputedStyle(root).getPropertyValue('--paper').trim().toUpperCase());
  }
  function refreshLayoutCaches() {
    if (engineReady) { engine.vmCache.clear(); engine.baseView = null; }
    windowDirty = true; visibleRange = [-1, -1]; catalogTopDirty = true; catalogDirty = true;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#F3F5EF');
  }
  function updatePreferences(patch) {
    const next = {...preferences, ...patch};
    const saved = save('partflow-preferences', next);
    if (saved) Object.assign(preferences, patch);
    applyTheme();
    if (saved && (patch.density !== undefined || patch.textSize !== undefined)) {
      // Row heights changed: recompute catalog geometry and redraw any rails.
      invalidate('queue', 'library', 'scan');
    }
    return saved;
  }
  dark.addEventListener('change', () => { if (preferences.themeMode !== 'light' && preferences.themeMode !== 'dark') applyTheme(); });
  $('theme-mode').addEventListener('click', event => {
    const option = event.target.closest('button[data-mode]');
    if (option) updatePreferences({themeMode: option.dataset.mode});
  });
  $('theme-textsize').addEventListener('click', event => {
    const option = event.target.closest('button[data-size]');
    if (option) updatePreferences({textSize: option.dataset.size});
  });
  $('theme-palette').addEventListener('change', event => {
    const option = event.target.closest('input[name="theme-palette"]');
    if (option) updatePreferences({theme: option.value});
  });
  $('theme-density').addEventListener('click', event => {
    const option = event.target.closest('button[data-density]');
    if (option) { updatePreferences({density: option.dataset.density}); catalogDirty = true; }
  });
  $('copy-diagnostics').onclick = async () => {
    const entries = read(ERROR_KEY, []);
    const payload = { app: '顺码', version: '3.0.0', theme: document.documentElement.dataset, errors: entries };
    tell(await copy(JSON.stringify(payload, null, 2)) ? `已复制诊断信息（${entries.length} 条错误）。` : '无法自动复制诊断信息。');
  };

  // ---------- Job persistence ----------
  function persistJob(nextJob, nextCursor, nextSerials = serials) {
    const record = {text: nextJob.text, cursor: nextCursor};
    if (nextJob.unit?.label) record.unit = nextJob.unit;
    if (typeof nextJob.chainRoot === 'string') record.chainRoot = nextJob.chainRoot;
    if (nextJob.companions?.length) record.companions = nextJob.companions;
    record.serials = {assigned: nextSerials.assigned || {}, confirmedThrough: nextSerials.confirmedThrough || 0};
    if (!persistSerialBatches(nextSerials.batches)) return false;
    if (!save('partflow-job', record)) return false;
    serials = nextSerials;
    rowStamp++;
    jobDirty = true;
    return true;
  }
  function persistDraft() {
    clearTimeout(draftTimer); draftTimer = undefined;
    const value = draft.value;
    if (value.length <= M.MAX_TEXT) save('partflow-draft', value);
  }
  async function syncDisplay() {
    const scanning = page === 'scan' && scanHasCode;
    if (native) { native.scanMode(scanning, $('boost').checked); return; }
    if (!scanning) { if (wake) { const old = wake; wake = null; await old.release().catch(() => {}); } return; }
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || wake || wakeRequest) return;
    wakeRequest = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (page !== 'scan' || !scanHasCode || document.visibilityState !== 'visible') await lock.release();
      else {
        wake = lock;
        lock.addEventListener('release', () => { if (wake === lock) wake = null; });
      }
    } catch {} finally { wakeRequest = false; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (draftTimer) persistDraft(); }
    else syncDisplay();
  });

  // ---------- Restore job ----------
  const savedJob = read('partflow-job', null);
  if (typeof savedJob?.text === 'string') {
    const parsed = M.parse(savedJob.text);
    if (parsed.items) {
      job = {...parsed, text: savedJob.text};
      if (savedJob.unit?.label) job.unit = savedJob.unit;
      if (typeof savedJob.chainRoot === 'string') job.chainRoot = savedJob.chainRoot;
      if (Array.isArray(savedJob.companions)) job.companions = savedJob.companions.filter(c => typeof c?.text === 'string' && c.label);
      cursor = Number.isInteger(savedJob.cursor) ? Math.max(0, Math.min(savedJob.cursor, job.items.length)) : 0;
      if (savedJob.serials) {
        const stored = savedJob.serials;
        serials = {
          batches: M.mergeSerialBatches(serials.batches, stored.batches || {}),
          assigned: stored.assigned && typeof stored.assigned === 'object' ? stored.assigned : {},
          confirmedThrough: Number.isInteger(stored.confirmedThrough) ? Math.max(0, stored.confirmedThrough) : 0
        };
      }
    }
  }

  // ---------- Carousel page navigation ----------
  const nav = window.PartFlowNav.createNav({
    canEnter: target => target !== 'scan' || Boolean(job && loaded),
    onBlocked: target => tell(target === 'scan' ? '先校验清单并配齐二维码，再进入扫码。' : '该页面暂不可用。'),
    onLeave: old => {
      if (old === 'scan') { scanGeneration++; releaseScan(); }
      if (old === 'library') { batchMode = false; selectedCodes.clear(); }
    },
    onEnter: (target, opts) => {
      page = target;
      if (target === 'library' && opts.params && (opts.params.q || opts.params.scope)) {
        const q = opts.params.q || '', scope = opts.params.scope || '';
        if (q !== search.value) { search.value = q; catalogDirty = true; }
        catalogScopes.clear();
        if (scope) for (const s of scope.split(',')) if (M.categories.includes(s)) catalogScopes.add(s);
        catalogDirty = true;
      }
      if (target === 'scan' && opts.params?.cursor != null && job) {
        const next = Math.max(0, Math.min(opts.params.cursor - 1, job.items.length));
        if (next !== cursor) { cursor = next; persistJob(job, cursor); }
      }
    },
    onRender: target => renderPage(target),
    libraryQuery: () => search.value.trim(),
    libraryScope: () => [...catalogScopes].join(',')
  });
  page = nav.current();
  const go = (target, focus = true) => nav.go(target, { focus });
  window.partFlowNavState = () => nav.state();
  document.querySelector('.skip').addEventListener('click', e => { e.preventDefault(); $('main').focus(); });
  for (const b of document.querySelectorAll('.nav-btn')) b.onclick = () => go(b.dataset.page);
  $('exit-scan').onclick = () => go('queue');
  $('boost').onchange = () => { preferences.boost = $('boost').checked; save('partflow-preferences', preferences); syncDisplay(); };
  $('auto-serial').onchange = () => {
    const enabled = $('auto-serial').checked;
    if (save('partflow-preferences', {...preferences, autoSerial: enabled})) preferences.autoSerial = enabled;
    else $('auto-serial').checked = preferences.autoSerial !== false;
  };
  window.partFlowBack = () => {
    for (const id of ['confirm-dialog', 'jump-dialog', 'date-dialog', 'batch-dialog', 'manual-qr-dialog', 'match-dialog', 'edit-dialog']) {
      const dialog = $(id);
      if (!dialog.open) continue;
      if ((id === 'edit-dialog' && (editBusy || imageBusy)) || (id === 'date-dialog' && dateBusy) || (id === 'match-dialog' && matchBusy) || (id === 'batch-dialog' && catalogBusy)) return true;
      dialog.close('cancel'); return true;
    }
    if (page === 'library' && batchMode) { toggleBatch(false); return true; }
    return nav.back();
  };
  window.partFlowNativeMessage = tell;

  // ---------- Confirm dialog ----------
  const confirmBox = $('confirm-dialog');
  function ask(title, message, ok = '确认', destructive = false) {
    if (confirmBox.open) return Promise.resolve(false);
    $('confirm-title').textContent = title; $('confirm-message').textContent = message;
    const confirm = $('confirm-ok'); confirm.textContent = ok;
    confirm.classList.toggle('primary', !destructive); confirm.classList.toggle('danger', destructive);
    confirmBox.returnValue = 'cancel';
    return new Promise(resolve => {
      confirmBox.addEventListener('close', () => resolve(confirmBox.returnValue === 'ok'), {once: true});
      confirmBox.showModal();
    });
  }

  // ---------- Queue · composer ----------
  function renderComposer() {
    const hasText = Boolean(draft.value);
    $('clear-draft').disabled = !hasText;
    $('paste-label').textContent = hasText ? '粘贴替换' : '粘贴清单';
    $('validate-label').textContent = isComplete() ? '校验新清单' : '校验清单';
    $('draft-help').textContent = isComplete() ? '上单已完成。校验新清单后，从第一件开始。'
      : job ? '此处只编辑草稿。点击校验后才会更新当前清单。'
        : '可直接编辑，或粘贴 AI 返回的整段清单。';
    $('draft-recovery').hidden = !draftUndo;
    $('draft-change').textContent = draftUndo?.message || '';
    $('flow-steps').hidden = Boolean(job);
  }
  function hideErrors() {
    $('job-errors').hidden = true;
    draft.removeAttribute('aria-invalid'); draft.setAttribute('aria-describedby', 'draft-help');
  }
  function showErrors(errors) {
    const p = $('job-errors'); const title = make('h2', '', '清单需要核对'); title.id = 'job-errors-title';
    const list = make('ul'); list.id = 'job-errors-list';
    for (const err of errors) list.append(make('li', '', err));
    p.replaceChildren(title, list, button('返回修改', 'text sm', () => draft.focus()));
    p.hidden = false;
    draft.setAttribute('aria-invalid', 'true'); draft.setAttribute('aria-describedby', 'draft-help job-errors-list');
    p.focus();
    haptic('warn');
  }
  draft.addEventListener('input', () => {
    draftUndo = undefined; hideErrors(); renderComposer();
    clearTimeout(draftTimer); draftTimer = setTimeout(persistDraft, 280);
  });
  function putDraft(text, message) {
    if (text === draft.value) return false;
    if (draft.value) draftUndo = {text: draft.value, message};
    else if (draftUndo) draftUndo.message = message;
    draft.value = text; hideErrors(); persistDraft(); renderComposer();
    $('draft-status').textContent = message;
    return true;
  }
  $('clear-draft').onclick = () => {
    if (putDraft('', '已清空文本。')) $('undo-draft').focus();
  };
  $('undo-draft').onclick = () => {
    if (!draftUndo) return;
    draft.value = draftUndo.text; draftUndo = undefined;
    hideErrors(); persistDraft(); renderComposer();
    $('draft-status').textContent = '已恢复上次的清单文本。';
    $('paste').focus();
  };
  $('paste').onclick = async () => {
    const before = draft.value;
    const text = await paste();
    if (page !== 'queue' || draft.value !== before) return;
    if (!text.trim()) { draft.focus(); tell('剪贴板没有可用文本，可以在输入框手动编辑或粘贴。'); return; }
    if (text.length > M.MAX_TEXT) { tell('剪贴板里的文本太长，未替换清单。'); return; }
    putDraft(text, before ? '已替换文本。' : '已粘贴清单。');
  };
  $('sample').onclick = () => putDraft(M.SAMPLE, '已载入样例。');
  function nextDraft() {
    if (draft.value === job?.text || draft.value === job?.chainRoot) putDraft('', '已清空上单文本。');
    if (page === 'queue') window.scrollTo(0, 0);
    nav.go('queue', { focus: false, restore: false });
    $('paste').focus();
  }
  $('validate').onclick = async () => {
    const text = draft.value;
    const parsed = M.parse(text);
    if (!parsed.items) { showErrors(parsed.errors); return; }
    const completed = isComplete();
    const continuing = !completed && job?.signature === parsed.signature;
    if (!continuing && !completed && cursor > 0 && !await ask('更换未完成的清单？', '启用新清单会清除 App 中尚未完成的扫码进度，不会撤销现场系统的录入。', '更换清单')) return;
    const next = {...parsed, text};
    const related = M.relatedLists(parsed.items, parsed.first, parsed.last);
    if (related.companions?.length) {
      next.unit = {label: related.label, direction: related.direction, part: related.part, group: related.group};
      next.companions = related.companions;
      next.chainRoot = text;
    }
    if (!persistJob(next, continuing ? cursor : 0, continuing ? serials : freshSerials())) return;
    job = next; if (!continuing) cursor = 0;
    const links = templateLinks(parsed.items);
    let linked = 0;
    if (links.length) {
      try { linked = await saveTemplateLinks(links); }
      catch (err) { await ask('模板码未自动更新', err.message, '知道了'); }
    }
    persistDraft(); hideErrors(); renderJob(); $('job-heading')?.focus();
    if (linked) tell(next.companions?.length
      ? `已更新 ${linked} 个模板码的完整料号前缀，并生成 ${next.companions.length} 张同类单。`
      : `已更新 ${linked} 个模板码的完整料号前缀。`);
    else if (next.companions?.length) tell(`已生成 ${next.companions.length} 张同类单：${next.companions.map(c => c.direction).join('、')}。`);
    else if (continuing && cursor > 0) tell('扫码顺序相同，已保留进度。若是在处理新的一单，请先重置进度。');
  };

  // ---------- Job helpers ----------
  const jobPanel = $('active-job');
  const hasQr = entry => Boolean(entry?.qrText || entry?.hasImage || entry?.image);
  const entryTemplate = entry => M.serialTemplate(entry?.qrText, entry?.note);
  function latestQrText(entry) {
    const template = entryTemplate(entry);
    const latest = template && serials.batches[template.key]?.latest;
    if (!latest || latest.length !== template.width || !/^\d+$/.test(latest)) return entry?.qrText;
    if (Number(template.digits) > Number(latest)) return entry.qrText;
    return template.prefix + latest + template.suffix;
  }
  function missingItems() {
    const list = new Map();
    if (loaded && job) for (const item of job.items) {
      const entry = resolvePart(item.code);
      const key = entry?.code || item.code;
      if (!hasQr(entry) && !list.has(key)) list.set(key, {source: item.code, entry});
    }
    return list;
  }
  function jobStatus(entry) {
    if (!loaded) return '读取中';
    return !entry ? '未关联' : hasQr(entry) ? '已配码' : '待配码';
  }
  function chainPanel() {
    const section = make('section', 'chain-panel');
    section.append(make('h3', '', '同类连续单'));
    const intro = job.unit
      ? `本单 ${job.unit.label}。已自动生成其余 ${job.companions.length} 张同类单，切换时保留自动编号。`
      : `已自动生成其余 ${job.companions.length} 张同类单。`;
    section.append(make('p', 'hint', intro));
    const list = make('div', 'chain-list');
    if (job.unit) {
      const current = make('div', 'chain-row is-current');
      current.append(make('strong', 'chain-dir', job.unit.direction), make('span', 'chain-name', job.unit.part || ''),
        make('span', 'badge badge-ok', '当前'));
      list.append(current);
    }
    for (const companion of job.companions) {
      const row = make('button', 'chain-row'); row.type = 'button';
      row.append(make('strong', 'chain-dir', companion.direction), make('span', 'chain-name', companion.part || job.unit?.part || ''),
        make('span', 'tiny', `${companion.count ?? '?'} 件`), icon('arrow'));
      row.onclick = () => openCompanion(companion);
      list.append(row);
    }
    section.append(list);
    const texts = make('details', 'chain-texts');
    texts.append(make('summary', '', `查看生成的清单原文（${job.companions.length}）`));
    for (const companion of job.companions) {
      const block = make('div', 'chain-text-block');
      const head = make('div', 'row wrap');
      head.append(make('strong', '', companion.label), button('复制原文', 'text sm', async () =>
        tell(await copy(companion.text) ? `已复制 ${companion.label}。` : '无法自动复制，请展开后手动选择。')));
      block.append(head, make('pre', '', companion.text));
      texts.append(block);
    }
    section.append(texts);
    return section;
  }
  async function openCompanion(companion) {
    if (!job || !companion) return;
    const parsed = M.parse(companion.text);
    if (!parsed.items) { tell('这张同类单无法校验，请重新录入本单生成。'); return; }
    if (cursor > 0 && !isComplete() && !await ask('切换同类单？',
      `App 中「${job.unit?.label || '当前清单'}」的扫码进度会被清除，不会撤销现场系统的录入。`, '切换并开始')) return;
    const rest = job.companions.filter(item => item !== companion);
    const next = {...parsed, text: companion.text, chainRoot: job.chainRoot || job.text,
      unit: {label: companion.label, direction: companion.direction, part: companion.part}, companions: rest};
    if (!persistJob(next, 0, freshSerials())) return;
    job = next; cursor = 0;
    const links = templateLinks(parsed.items);
    if (links.length) {
      try { await saveTemplateLinks(links); }
      catch (err) { await ask('模板码未自动更新', err.message, '知道了'); }
    }
    invalidate('queue', 'library', 'scan'); go('scan');
    tell(`已切换到 ${companion.label}。`);
  }

  // ---------- Slot rail (canvas) ----------
  const railObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(entries => {
    for (const entry of entries) {
      entry.target._cssW = entry.contentRect.width;
      entry.target._cssH = entry.contentRect.height;
    }
  }) : null;
  function watchRail(canvas) {
    if (railObserver && !canvas._watched) { canvas._watched = true; railObserver.observe(canvas); }
  }
  function drawSlotRail(canvas, total, cursorIndex, isIssue) {
    if (!canvas || !total) return;
    watchRail(canvas);
    const cssW = canvas._cssW ?? canvas.clientWidth ?? 0;
    if (!cssW) return;
    const cssH = (canvas._cssH ?? canvas.clientHeight) || 18;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(cssW * dpr)), Hh = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== Hh) canvas.height = Hh;
    let ctx; try { ctx = canvas.getContext('2d'); } catch { ctx = null; }
    if (!ctx) return;
    const colors = railColors || (readRailColors(), railColors);
    const gap = total <= 32 ? 2 * dpr : total <= 64 ? dpr : 0;
    const tickW = (W - gap * (total - 1)) / total;
    const barY = 5 * dpr, barH = Math.max(2, Hh - 7 * dpr);
    const w = Math.max(1, Math.round(Math.max(tickW, dpr > 1.5 ? 1.25 : 0.9)));
    const drawTick = i => {
      const x = Math.round(i * (tickW + gap));
      const full = Math.max(1, Math.round(tickW) + 2);
      ctx.clearRect(x - 1, 0, full, Hh);
      let color = colors.layer2, current = false;
      if (isIssue && isIssue(i)) color = colors.error;
      else if (i === cursorIndex) { color = colors.ink; current = true; }
      else if (i < cursorIndex) color = colors.primary;
      ctx.fillStyle = color;
      ctx.fillRect(x, Math.round(current ? 2 * dpr : barY), w, Math.round(current ? barH + 3 * dpr : barH));
    };
    const prev = canvas._railState;
    if (!isIssue && prev && prev.total === total && prev.W === W && Math.abs(prev.cursor - cursorIndex) === 1) {
      ctx.clearRect(0, 0, W, Hh);
      for (let i = 0; i < total; i++) { if (i < cursorIndex) { ctx.fillStyle = colors.primary; ctx.fillRect(Math.round(i * (tickW + gap)), Math.round(barY), w, Math.round(barH)); } else if (i !== cursorIndex) { ctx.fillStyle = colors.layer2; ctx.fillRect(Math.round(i * (tickW + gap)), Math.round(barY), w, Math.round(barH)); } }
      drawTick(cursorIndex);
    } else if (!isIssue && prev && prev.total === total && prev.W === W && prev.cursor !== cursorIndex) {
      // small jump: full clear then targeted redraw of changed statuses
      ctx.clearRect(0, 0, W, Hh);
      const lo = Math.min(prev.cursor, cursorIndex), hi = Math.max(prev.cursor, cursorIndex);
      ctx.fillStyle = colors.layer2;
      for (let i = 0; i < total; i++) if (i < lo || i > hi) ctx.fillRect(Math.round(i * (tickW + gap)), Math.round(barY), w, Math.round(barH));
      ctx.fillStyle = colors.primary;
      for (let i = 0; i < lo; i++) ctx.fillRect(Math.round(i * (tickW + gap)), Math.round(barY), w, Math.round(barH));
      for (let i = lo; i <= hi; i++) drawTick(i);
    } else {
      ctx.clearRect(0, 0, W, Hh);
      for (let i = 0; i < total; i++) drawTick(i);
    }
    canvas._railState = {total, cursor: cursorIndex, W};
  }

  // ---------- Queue · active job ----------
  let jobDirty = true;
  function renderJob() {
    if (!jobDirty && jobPanel._rendered) return;
    renderComposer();
    jobDirty = false; jobPanel._rendered = true;
    jobPanel.replaceChildren(); jobPanel.hidden = !job;
    const pending = missingItems();
    const completed = isComplete();
    $('queue-resume').hidden = !(cursor > 0 && !completed && loaded && pending.size === 0);
    if (!job) return;
    const total = job.items.length;
    const card = make('section', 'card job-card'); card.setAttribute('aria-labelledby', 'job-heading');
    const head = make('div', 'job-head');
    const headLeft = make('div');
    const title = make('h2', '', completed ? '上一张清单' : '当前清单'); title.id = 'job-heading'; title.tabIndex = -1;
    const unresolved = [...pending.values()].filter(x => !x.entry).length;
    const missingQr = pending.size - unresolved;
    const problem = [unresolved && `未关联 ${unresolved} 个`, missingQr && `缺码 ${missingQr} 个`].filter(Boolean).join(' · ');
    const ready = loaded && pending.size === 0;
    const status = completed ? '已完成' : !loaded ? '料号库未就绪' : problem || (cursor ? '扫码未完成' : '已配齐');
    const badge = make('span', `badge ${completed || ready ? 'badge-ok' : 'badge-warn'}`, status);
    headLeft.append(title);
    if (job.unit?.label) headLeft.append(make('span', 'badge badge-unit', job.unit.label));
    head.append(headLeft, badge); card.append(head);
    const metrics = make('div', 'metrics');
    for (const [value, label] of [[`${job.first}–${job.last}`, '地址范围'], [`${total}`, '总件数'], [`${cursor}/${total}`, '已确认']]) {
      const m = make('div', 'metric'); m.append(make('strong', '', value), make('small', '', label)); metrics.append(m);
    }
    card.append(metrics);
    const rail = make('canvas', 'slot-rail'); rail.setAttribute('role', 'img');
    rail.setAttribute('aria-label', `料车地址进度：已确认 ${cursor} / ${total} 件${pending.size ? `，${pending.size} 个料号待配码` : ''}`);
    card.append(rail);
    const note = completed
      ? job.companions?.length ? `本单已完成。下一张同类单：${job.companions[0].label}。` : '如需处理下一单，可直接录入新清单。'
      : !loaded ? '清单已校验，料号库读取完成后才能开始。'
      : unresolved ? '先关联或新增未识别的料号，再补齐二维码。' : pending.size ? '给以下料号添加二维码后，就可以开始扫码。'
        : cursor ? `下次从地址 ${job.items[cursor].slot} 继续。` : '先核对原单。扫码枪录入成功后，再确认当前件。';
    card.append(make('p', 'job-note', note));
    if (job.companions?.length) card.append(chainPanel());
    if (completed) {
      const actions = make('div', 'job-actions');
      const record = button('查看完成记录', 'text', startScan); record.disabled = !loaded;
      if (job.companions?.length) {
        const followup = job.companions[0];
        actions.append(button(`扫下一单：${followup.label}`, 'primary', () => openCompanion(followup), 'arrow', true));
        actions.append(button('录入下一单', 'text', nextDraft, 'plus'));
      } else actions.append(button('录入下一单', 'tonal', nextDraft, 'plus'));
      actions.append(record);
      card.append(actions);
    } else if (pending.size) {
      const group = make('div', 'pending-list');
      for (const [key, {source, entry}] of pending) {
        const candidates = entry ? [] : M.suffixCandidates(source, lookup);
        const b = make('button', 'pending-line'); b.type = 'button'; b.dataset.pendingCode = key;
        const details = make('div'); details.append(make('strong', 'mono', key));
        if (entry?.note) details.append(make('div', 'tiny', entry.note));
        if (source !== key) details.append(make('div', 'tiny mono', `${lookup.has(source) ? '' : '尾号匹配 · '}${source}`));
        if (candidates.length) details.append(make('div', 'tiny', `找到 ${candidates.length} 个候选短号`));
        const action = entry ? '添加二维码' : candidates.length ? '查看尾号建议' : '新增料号';
        b.append(details, make('span', 'btn-label', action));
        b.onclick = () => candidates.length ? openMatch(source) : openEdit(entry, key);
        group.append(b);
      }
      card.append(group);
    } else {
      const start = button(cursor ? '继续扫码' : '开始扫码', 'primary full', startScan, 'scan');
      start.disabled = !loaded; card.append(start);
    }
    const details = make('details', 'details');
    details.append(make('summary', '', `核对顺序 · ${total} 件`));
    details.addEventListener('toggle', () => {
      if (!details.open || details.querySelector('ol')) return;
      const list = make('ol', 'seq-list'); list.tabIndex = 0; list.setAttribute('aria-label', '按料车地址升序排列的清单');
      for (const {slot, code} of job.items) {
        const entry = resolvePart(code);
        const line = make('li'); const label = make('div', 'mono', entry?.code || code);
        if (entry && entry.code !== code) label.append(make('div', 'tiny', `${lookup.has(code) ? '' : '尾号匹配 · '}${code}`));
        line.append(make('span', 'seq-slot mono', String(slot)), label, make('span', 'tiny', jobStatus(entry))); list.append(line);
      }
      details.append(list);
    });
    card.append(details);
    if (!completed && cursor > 0) {
      card.append(make('p', 'hint', '若要用同一顺序处理新的一单，请先重置进度。'));
      card.append(button('重置扫码进度', 'text', async () => {
        if (!await ask('从头扫码？', '现场记录不会撤销；从头扫码时自动编号会接着发新号。只想核对上一件，请用「回退」。', '重置进度')) return;
        const prev = {cursor, serials, jobRef: job};
        if (!persistJob(job, 0, freshSerials())) return;
        cursor = 0; renderJob(); $('job-heading')?.focus();
        const noticeAction = tell('已重置，请和现场系统记录核对。', {label: '撤销', run: () => {
          if (job !== prev.jobRef) return;
          if (!persistJob(job, prev.cursor, prev.serials)) return;
          cursor = prev.cursor; renderJob(); tell('已恢复重置前的进度。');
        }});
      }));
    }
    jobPanel.append(card);
    // Draw the rail after the card is laid out.
    if (rail.isConnected || true) {
      const paint = () => drawSlotRail(rail, total, cursor, pending.size ? i => {
        const item = job.items[i];
        if (!item) return false;
        const entry = resolvePart(item.code);
        return pending.has(entry?.code || item.code);
      } : null);
      if (isJsdom) paint(); else requestAnimationFrame(paint);
    }
  }
  $('queue-resume').onclick = startScan;
  async function startScan() {
    if (!loaded || !job || (!isComplete() && missingItems().size)) return;
    const upcoming = job.items.slice(cursor).map(item => resolvePart(item.code));
    const needsSerialConsent = preferences.autoSerial !== false && !read('partflow-serial-authorized', false) && upcoming.some(entryTemplate);
    const needsTemplateConsent = !read('partflow-template-authorized', false) && upcoming.some(entry => entry?.templateQr);
    if (needsTemplateConsent) {
      const extra = needsSerialConsent ? '雾灯、物产会自动更换序号；乔路铭保持原样。' : '';
      if (!await ask('核对模板码后扫屏？', `本单含模板码：零件号会优先使用清单中的完整料号，日期与供应商编码来自模板，不是实物标签。${extra}请确认与现场要求一致，并试扫核对。`, '已核对，开始')) return;
      if (!save('partflow-template-authorized', true)) return;
      if (needsSerialConsent && !save('partflow-serial-authorized', true)) return;
      save('partflow-first-scan', true);
    } else if (needsSerialConsent) {
      if (!await ask('确认允许自动编号？', '雾灯使用日期后的六位序号，物产使用五位，乔路铭不编号。生成的码不是从实物读到的；若要求记录实物序列号，请扫实物。可在设置关闭自动编号。', '已确认，开始')) return;
      if (!save('partflow-serial-authorized', true)) return;
      save('partflow-first-scan', true);
    } else if (cursor === 0 && !read('partflow-first-scan', false)) {
      if (!await ask('确认可以扫屏复用？', '若二维码含随实物变化的单件码或批次，必须扫实物。请先用现场扫码枪试扫并核对内容；App 不会自动接收扫码枪的结果。', '已确认，开始')) return;
      save('partflow-first-scan', true);
    }
    go('scan');
  }

  // ---------- Library · virtualized catalog ----------
  let batchMode = false, visibleCodes = [];
  const catalogScopes = new Set(), selectedCodes = new Set();
  const search = $('search');
  const scopeButtons = [...$('catalog-filters').querySelectorAll('button')];
  let currentView = null, catalogTokens = [], catalogOffsets = [0], visibleRange = [-1, -1];
  let activeNodes = new Map(), catalogTop = 0, scrollTopHint = 0, viewportH = (typeof window !== 'undefined' && window.innerHeight) || 900, windowDirty = true, catalogDirty = true;
  const pool = { section: [], variant: [], rowBtn: [], rowLabel: [], pair: [], empty: [] };
  const POOL_NAME = {[E.TOKEN.SECTION]: 'section', [E.TOKEN.VARIANT]: 'variant', [E.TOKEN.PAIR]: 'pair', [E.TOKEN.EMPTY]: 'empty'};
  const catalogList = $('catalog');
  const spacer = make('div', '', ''); spacer.id = 'catalog-spacer';
  const windowEl = make('div', '', ''); windowEl.id = 'catalog-window';
  catalogList.replaceChildren(spacer, windowEl);
  for (const b of scopeButtons) b.append(make('span', 'chip-count', ''));
  let catalogTopDirty = true;
  const syncCatalogTop = (force = false) => {
    if (!force && !catalogTopDirty) return;
    catalogTop = catalogList.getBoundingClientRect().top + window.scrollY;
    catalogTopDirty = false;
  };

  function ageLabel(iso) {
    const days = M.daysSince(iso);
    if (days === null) return '';
    if (days < 0) return `${-days} 天后`;
    return days === 0 ? '今天' : `${days} 天前`;
  }
  function drawQr(canvas, text, pixels = 320) {
    canvas.dataset.qrText = text;
    if (canvas.width !== pixels) canvas.width = pixels;
    if (canvas.height !== pixels) canvas.height = pixels;
    try { return QR.draw(canvas, text, {pixels, fixed: true}); } catch { return false; }
  }
  // Thumbnail QR rendering is batched off the interaction path with a per-frame budget.
  const thumbQueue = new Set();
  let thumbRaf = 0;
  function queueThumb(node, text) {
    if (node._refs.canvas.dataset.qrText === text) return;
    node._thumbText = text;
    thumbQueue.add(node);
    if (isJsdom) { flushThumbs(); return; }
    if (!thumbRaf) thumbRaf = requestAnimationFrame(flushThumbs);
  }
  function flushThumbs() {
    thumbRaf = 0;
    const started = performance.now();
    for (const node of thumbQueue) {
      thumbQueue.delete(node);
      const text = node._thumbText;
      if (!text || !node.isConnected || !node._refs?.canvas) continue;
      drawQr(node._refs.canvas, text, 88);
      if (!isJsdom && performance.now() - started > 7) {
        if (thumbQueue.size) thumbRaf = requestAnimationFrame(flushThumbs);
        return;
      }
    }
  }

  function createRowEl(asLabel) {
    const node = document.createElement(asLabel ? 'label' : 'button');
    node.className = 'catalog-row';
    if (!asLabel) node.type = 'button';
    node.append(TEMPLATE.row.content.cloneNode(true));
    const refs = {
      thumb: node.querySelector('.catalog-thumb'), canvas: node.querySelector('.catalog-thumb canvas'),
      img: node.querySelector('.catalog-thumb img'), ph: node.querySelector('.catalog-thumb .icon'),
      code: node.querySelector('.catalog-code'), side: node.querySelector('.catalog-side'),
      detail: node.querySelector('.catalog-detail'), date: node.querySelector('.catalog-date'),
      badge: node.querySelector('.catalog-badge'), check: node.querySelector('.batch-check')
    };
    node._refs = refs;
    if (asLabel) {
      refs.check.hidden = false;
      refs.check.addEventListener('change', () => {
        const code = node._entry?.code; if (!code) return;
        if (refs.check.checked) selectedCodes.add(code); else selectedCodes.delete(code);
        renderBatchTools();
      });
    } else {
      node.addEventListener('click', () => { if (!batchMode && node._entry) openEdit(node._entry); });
    }
    return node;
  }

  function fillRow(node, row, category) {
    const entry = row.entry;
    const R = node._refs;
    node._entry = entry; node.dataset.code = entry.code;
    R.code.textContent = entry.code;
    if (row.side) {
      R.side.hidden = false; R.side.textContent = row.side;
      R.side.className = `catalog-side ${row.side === '左' ? 'side-left' : 'side-right'}`;
    } else R.side.hidden = true;
    const detailLabel = row.record?.detail?.label || '';
    const note = entry.note && entry.note !== category ? entry.note : '';
    const metaText = [detailLabel, note].filter(Boolean).join(' · ');
    R.detail.textContent = metaText; R.detail.hidden = !metaText;
    const date = entry.qrText && M.qrDate(entry.qrText);
    if (date) {
      const days = M.daysSince(date.iso);
      R.date.textContent = `生产 ${date.iso} · ${ageLabel(date.iso)}`;
      R.date.hidden = false; R.date.classList.toggle('is-stale', days != null && days > 30);
    } else R.date.hidden = true;
    const ready = hasQr(entry);
    R.badge.textContent = entry.templateQr ? '模板码' : entry.qrText ? '已配码' : entry.hasImage ? '原图' : '待配码';
    R.badge.className = `badge catalog-badge ${entry.templateQr ? 'badge-template' : ready ? 'badge-ok' : 'badge-warn'}`;
    R.thumb.hidden = batchMode;
    R.check.hidden = !batchMode;
    if (batchMode) R.check.checked = selectedCodes.has(entry.code);
    if (node._url) { URL.revokeObjectURL(node._url); node._url = null; }
    node._imgToken = (node._imgToken || 0) + 1;
    const qrText = batchMode ? null : latestQrText(entry);
    if (qrText) {
      R.canvas.hidden = false; R.img.hidden = true; R.ph.hidden = true;
      queueThumb(node, qrText);
    } else if (!batchMode && entry.hasImage) {
      R.canvas.hidden = true; R.img.hidden = true; R.ph.hidden = false;
      const token = node._imgToken;
      loadImage(entry.code).then(rec => {
        if (!rec || !rec.image || node._imgToken !== token || node._entry !== entry) return;
        node._url = URL.createObjectURL(rec.thumb || rec.image);
        R.img.src = node._url; R.img.hidden = false; R.ph.hidden = true;
      }).catch(() => {});
    } else {
      R.canvas.hidden = true; R.img.hidden = true; R.ph.hidden = batchMode;
    }
  }

  // Entries are immutable objects (edits create new ones), so identity + rowStamp is a complete
  // row signature: O(1) with zero regex or normalization on the hot path.
  const entryIds = new WeakMap();
  let nextEntryId = 1;
  const entryId = entry => {
    let id = entryIds.get(entry);
    if (!id) { id = nextEntryId++; entryIds.set(entry, id); }
    return id;
  };
  function rowSig(row) {
    return `${entryId(row.entry)}|${row.side || ''}`;
  }
  function tokenSig(token) {
    switch (token.type) {
      case E.TOKEN.SECTION: return `s|${token.category}|${token.count}`;
      case E.TOKEN.VARIANT: return `v|${token.text}`;
      case E.TOKEN.ROW: return `r|${rowSig(token.row)}|${batchMode ? 1 : 0}|${rowStamp}`;
      case E.TOKEN.PAIR: return `p|${token.family}|${rowSig(token.rows[0])}|${rowSig(token.rows[1])}|${batchMode ? 1 : 0}|${rowStamp}`;
      default: return `e|${token.reset}|${loaded}|${currentView?.narrowed ? 1 : 0}`;
    }
  }

  function createPairRow() {
    const row = createRowEl(batchMode);
    row.classList.add('pair-row');
    return row;
  }
  function createPairEl() {
    const node = document.createElement('div');
    node.className = 'catalog-pair';
    node.append(make('h3', 'catalog-pair-title'), createPairRow(), createPairRow());
    return node;
  }
  function ensurePairRows(node) {
    const rows = node.querySelectorAll('.pair-row');
    const wantLabel = batchMode;
    const isLabel = rows[0]?.tagName === 'LABEL';
    if (isLabel !== wantLabel) {
      for (let i = 0; i < rows.length; i++) rows[i].replaceWith(createPairRow());
    }
  }

  function fillTokenNode(node, token) {
    switch (token.type) {
      case E.TOKEN.SECTION: {
        const h = node.firstElementChild;
        const text = token.category || '其他备注';
        if (h.textContent !== text) h.textContent = text;
        const id = `catalog-section-${M.categories.indexOf(token.category) + 1}`;
        if (h.id !== id) h.id = id;
        if (node.getAttribute('aria-labelledby') !== id) node.setAttribute('aria-labelledby', id);
        const label = `${token.count} 条`;
        if (node.lastElementChild.textContent !== label) node.lastElementChild.textContent = label;
        break;
      }
      case E.TOKEN.VARIANT:
        if (node.textContent !== token.text) node.textContent = token.text;
        break;
      case E.TOKEN.ROW:
        fillRow(node, token.row, token.category);
        break;
      case E.TOKEN.PAIR: {
        const title = `${token.family} · 左右配对`;
        if (node.firstElementChild.textContent !== title) node.firstElementChild.textContent = title;
        ensurePairRows(node);
        const rows = node.querySelectorAll('.pair-row');
        fillRow(rows[0], token.rows[0], token.category);
        fillRow(rows[1], token.rows[1], token.category);
        break;
      }
      default: {
        const narrowed = Boolean(token.reset);
        const title = !loaded ? '料号库尚未就绪' : narrowed ? '没有匹配的料号' : '料号库还是空的';
        const message = !loaded ? '如果长时间未就绪，请重新打开 App。' : narrowed ? '试试少输几个字，或查看全部备注。' : '先新增料号，二维码可以稍后补。';
        const needsButton = loaded && narrowed;
        const existing = node.querySelector('h2');
        if (!existing || existing.textContent !== title || node._emptyState !== `${title}|${message}|${needsButton}`) {
          node._emptyState = `${title}|${message}|${needsButton}`;
          node.replaceChildren(make('h2', '', title), make('p', '', message));
          if (needsButton) node.append(button('重置搜索和筛选', 'tonal', () => {
            search.value = ''; catalogScopes.clear(); catalogDirty = true; renderCatalog(); scopeButtons[0].focus();
          }));
        }
        break;
      }
    }
  }

  function createTokenNode(type) {
    if (type === E.TOKEN.SECTION) {
      const node = pool.section.pop();
      return node || TEMPLATE.section.content.firstElementChild.cloneNode(true);
    }
    if (type === E.TOKEN.VARIANT) {
      return pool.variant.pop() || make('h3', 'catalog-variant');
    }
    if (type === E.TOKEN.PAIR) {
      return pool.pair.pop() || createPairEl();
    }
    if (type === E.TOKEN.EMPTY) {
      return pool.empty.pop() || make('div', 'card empty catalog-empty');
    }
    const wantLabel = batchMode;
    const poolName = wantLabel ? 'rowLabel' : 'rowBtn';
    const otherName = wantLabel ? 'rowBtn' : 'rowLabel';
    let node = pool[poolName].pop();
    while (node && node.tagName !== (wantLabel ? 'LABEL' : 'BUTTON')) { pool[otherName].push(node); node = pool[poolName].pop(); }
    return node || createRowEl(wantLabel);
  }

  function renderCatalogWindow() {
    const n = catalogTokens.length;
    if (!n) { windowEl.replaceChildren(); visibleRange = [-1, -1]; return; }
    const top = isJsdom ? 0 : Math.max(0, scrollTopHint - catalogTop);
    const vh = isJsdom ? 1e6 : viewportH;
    const overscan = 240;
    const seek = y => {
      let lo = 0, hi = n;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (catalogOffsets[mid + 1] <= y) lo = mid + 1; else hi = mid; }
      return lo;
    };
    const start = seek(top - overscan);
    const end = isJsdom ? n : Math.min(n, seek(top + vh + overscan) + 1);
    if (start === visibleRange[0] && end === visibleRange[1] && !windowDirty) return;
    visibleRange = [start, end];
    const keep = new Set();
    for (let i = start; i < end; i++) keep.add(i);
    const recycle = (node, type) => {
      if (node.parentNode) node.remove();
      if (type === E.TOKEN.ROW) {
        if (node.tagName === 'LABEL') pool.rowLabel.push(node); else pool.rowBtn.push(node);
        if (node._url) { URL.revokeObjectURL(node._url); node._url = null; }
      } else {
        const name = POOL_NAME[type];
        if (name) pool[name].push(node);
      }
    };
    for (const [i, entry] of activeNodes) {
      if (!keep.has(i)) { recycle(entry.node, entry.type); activeNodes.delete(i); }
    }
    const frag = document.createDocumentFragment();
    const rowTagOk = node => (node.tagName === 'LABEL') === batchMode;
    for (let i = start; i < end; i++) {
      const token = catalogTokens[i];
      const type = token.type;
      const sig = tokenSig(token);
      const current = activeNodes.get(i);
      if (current && current.sig === sig && current.node.isConnected) continue;
      if (current && current.type === type && (type !== E.TOKEN.ROW || rowTagOk(current.node)) && current.node.isConnected) {
        // Same node type at the same slot: update in place, no detach/re-append churn.
        fillTokenNode(current.node, token);
        current.sig = sig;
        continue;
      }
      if (current) { recycle(current.node, current.type); activeNodes.delete(i); }
      const node = createTokenNode(type);
      fillTokenNode(node, token);
      if (!node.isConnected) frag.append(node);
      activeNodes.set(i, {node, sig, type});
    }
    if (frag.childNodes.length) windowEl.append(frag);
    let orderedOk = windowEl.children.length === end - start;
    for (let i = 0; orderedOk && i < end - start; i++) if (windowEl.children[i] !== activeNodes.get(start + i)?.node) orderedOk = false;
    if (!orderedOk) {
      const ordered = [];
      for (let i = start; i < end; i++) { const a = activeNodes.get(i); if (a) ordered.push(a.node); }
      windowEl.replaceChildren(...ordered);
    }
    windowEl.style.transform = `translate3d(0, ${catalogOffsets[start]}px, 0)`;
    windowDirty = false;
  }

  function syncScopeButtons() {
    const selected = M.categories.filter(category => catalogScopes.has(category));
    for (const b of scopeButtons) b.setAttribute('aria-pressed', String(b.dataset.scope ? catalogScopes.has(b.dataset.scope) : !selected.length));
  }
  function renderNotReady() {
    catalogTopDirty = true;
    currentView = null; catalogTokens = [{type: E.TOKEN.EMPTY, height: H.empty, reset: false}];
    catalogOffsets = [0, H.empty]; visibleCodes = [];
    spacer.style.height = `${H.empty}px`;
    $('catalog-count').textContent = '料号库未就绪';
    windowDirty = true; visibleRange = [-1, -1];
    renderCatalogWindow();
    renderBatchTools();
  }
  function renderCatalog(force = false) {
    if (page !== 'library') { catalogDirty = true; return; }
    if (!force && !catalogDirty && !windowDirty && loaded && currentView) return;
    $('add-code').disabled = !loaded || catalogBusy;
    $('clear-search').hidden = !search.value;
    syncScopeButtons();
    if (!loaded) { renderNotReady(); return; }
    ensureEngine();
    const view = engine.view(search.value, catalogScopes, H);
    if (view !== currentView) {
      if (!currentView) catalogTopDirty = true;
      currentView = view; catalogTokens = view.tokens; catalogOffsets = view.offsets;
      visibleCodes = view.visibleCodes;
      spacer.style.height = `${view.offsets[view.offsets.length - 1]}px`;
      $('catalog-count').textContent = `显示 ${view.total} 条 · ${view.ready} 条已配码`;
      windowDirty = true; visibleRange = [-1, -1];
    }
    if (windowDirty || visibleRange[0] < 0) renderCatalogWindow();
    catalogDirty = false;
    renderBatchTools();
  }
  let scrollRaf = 0;
  const refreshScrollTop = () => {
    scrollTopHint = window.scrollY;
  };
  window.addEventListener('scroll', () => {
    if (page !== 'library' || scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0; refreshScrollTop(); renderCatalogWindow();
      // Focus transitions and layout-affecting animations can leave scroll metrics stale;
      // refresh the page-relative catalog origin once the frame settles.
      if (catalogTopDirty) syncCatalogTop();
    });
  }, { passive: true });
  window.addEventListener('resize', () => { viewportH = window.innerHeight || 900; catalogTopDirty = true; if (page === 'library') { syncCatalogTop(); refreshScrollTop(); renderCatalogWindow(); } });
  window.addEventListener('load', () => { catalogTopDirty = true; if (document.fonts?.ready) document.fonts.ready.then(() => { catalogTopDirty = true; }); });
  search.oninput = () => { catalogDirty = true; renderCatalog(); };
  $('clear-search').onclick = () => { search.value = ''; catalogDirty = true; renderCatalog(); search.focus(); };
  for (const b of scopeButtons) b.onclick = () => {
    const {scope} = b.dataset;
    if (!scope) catalogScopes.clear();
    else if (!catalogScopes.delete(scope)) catalogScopes.add(scope);
    catalogDirty = true; renderCatalog();
  };
  $('add-code').onclick = () => openEdit(undefined, '', catalogScopes.size === 1 ? [...catalogScopes][0] : '');
  function focusCatalog(code) {
    if (!currentView) return;
    const tokens = currentView.tokens, offsets = currentView.offsets;
    const idx = tokens.findIndex(t => (t.type === E.TOKEN.ROW && t.row.entry.code === code) || (t.type === E.TOKEN.PAIR && t.rows.some(r => r.entry.code === code)));
    if (idx >= 0) {
      window.scrollTo(0, Math.max(0, window.scrollY + catalogList.getBoundingClientRect().top + offsets[idx] - 120));
      windowDirty = true; renderCatalogWindow();
    }
    const row = [...windowEl.querySelectorAll('[data-code]')].find(b => b.dataset.code === code);
    (row || $('catalog-filters').querySelector('[aria-pressed="true"]') || $('add-code')).focus();
  }

  function renderBatchTools() {
    const active = page === 'library' && batchMode;
    $('batch-tools').hidden = !active;
    $('batch-toggle').textContent = active ? '完成管理' : '批量管理';
    $('batch-toggle').setAttribute('aria-expanded', String(active));
    $('batch-toggle').disabled = $('add-code').disabled = $('date-all').disabled = !loaded || catalogBusy || !catalog.size;
    $('add-code').hidden = active;
    const count = selectedCodes.size;
    const visibleSelected = visibleCodes.filter(code => selectedCodes.has(code)).length;
    $('batch-count').textContent = `已选 ${count} 条${count > visibleSelected ? `（${count - visibleSelected} 条不在当前结果）` : ''}`;
    $('batch-select-visible').disabled = catalogBusy || !visibleCodes.length || visibleSelected === visibleCodes.length;
    $('batch-unselect').disabled = catalogBusy || !count;
    $('batch-dates').disabled = catalogBusy || !count;
    $('batch-delete').disabled = catalogBusy || !count;
    $('batch-clear').disabled = catalogBusy || !catalog.size;
    for (const id of ['batch-restore', 'batch-add', 'batch-add-cancel', 'batch-apply']) $(id).disabled = catalogBusy;
    batchText.readOnly = catalogBusy;
    for (const check of $('catalog').querySelectorAll('.batch-check')) check.disabled = catalogBusy;
  }
  function toggleBatch(value) {
    if (!loaded || catalogBusy) return;
    batchMode = value; selectedCodes.clear();
    windowDirty = true; visibleRange = [-1, -1]; catalogTopDirty = true; catalogDirty = true; catalogDirty = true;
    renderCatalog();
    syncCatalogTop();
    renderCatalogWindow();
    $('batch-toggle').focus();
  }
  function syncVisibleChecks() {
    for (const check of $('catalog').querySelectorAll('.batch-check')) {
      const code = check.closest('[data-code]')?.dataset.code;
      if (code) check.checked = selectedCodes.has(code);
    }
    renderBatchTools();
  }
  $('batch-toggle').onclick = () => toggleBatch(!batchMode);
  $('batch-select-visible').onclick = () => { visibleCodes.forEach(code => selectedCodes.add(code)); syncVisibleChecks(); $('batch-delete').focus({preventScroll: true}); };
  $('batch-unselect').onclick = () => { selectedCodes.clear(); syncVisibleChecks(); ($('batch-select-visible').disabled ? $('batch-add') : $('batch-select-visible')).focus({preventScroll: true}); };

  // ---------- Scan · instrument readout ----------
  let scanURL = null, scanCtx = null, scanImgPending = null;
  const scanRoot = $('scan-content');
  let scanEls = null;
  function buildScanSkeleton() {
    const top = make('div', 'scan-top');
    const slotWrap = make('div', 'scan-slot-wrap');
    const slotOver = make('span', 'overline', '料车地址 · SLOT');
    const slot = make('strong', 'scan-slot mono', '1');
    slotWrap.append(slotOver, slot);
    const id = make('div', 'scan-id');
    const pos = make('span', 'overline');
    const part = make('strong', 'scan-part mono');
    const meta = make('span', 'scan-meta');
    id.append(pos, part, meta);
    top.append(slotWrap, id);
    const rail = make('canvas', 'slot-rail scan-rail'); rail.setAttribute('role', 'img');
    const navBar = make('div', 'scan-nav');
    const progress = make('progress', 'scan-progress');
    const jump = button('跳转', 'tonal sm jump-open', () => openJump(jump), 'grid');
    jump.id = 'scan-jump'; jump.setAttribute('aria-haspopup', 'dialog');
    navBar.append(progress, jump);
    const frame = make('div', 'scan-frame');
    const canvas = make('canvas'); canvas.setAttribute('role', 'img'); canvas.width = 720; canvas.height = 720;
    const img = make('img'); img.alt = ''; img.hidden = true;
    frame.append(canvas, img);
    const actions = make('div', 'scan-actions');
    const advance = button('已扫，下一件', 'primary full', onAdvance, 'check');
    advance.id = 'advance';
    const label = make('span', '', '已扫，下一件');
    advance.replaceChildren(icon('check'), label);
    const nextHint = make('p', 'hint scan-next');
    actions.append(advance, nextHint);
    const state = make('section', 'card empty done'); state.id = 'scan-state'; state.hidden = true;
    scanRoot.replaceChildren(top, rail, navBar, frame, actions, state);
    scanEls = {top, rail, navBar, progress, jump, frame, canvas, img, actions, advance, label, nextHint, state, slot, pos, part, meta};
    img.addEventListener('load', () => {
      if (page !== 'scan' || !scanImgPending) return;
      const pending = scanImgPending;
      if (pending.gen !== scanGeneration) return;
      advance.disabled = false; scanHasCode = true; syncDisplay();
      afterScanReady(pending.focus);
    });
    img.addEventListener('error', () => {
      if (page !== 'scan') return;
      scanImgPending = null; scanHasCode = false; syncDisplay();
      showScanState('missing', '二维码无法显示', '请退出扫码，去料号库重新设置。');
      $('scan-announcement').textContent = '二维码无法显示，不能确认当前件。';
    });
  }
  function releaseScan() {
    scanHasCode = false; scanCtx = null; scanImgPending = null;
    if (scanURL) { URL.revokeObjectURL(scanURL); scanURL = null; }
    if (scanEls) {
      scanEls.advance.disabled = true;
      scanEls.canvas.dataset.qrText = '';
      scanEls.img.removeAttribute('src');
    }
  }
  function afterScanReady(continueFocus) {
    if (continueFocus && document.activeElement === document.body) scanEls.advance.focus({preventScroll: true});
  }
  function showScanState(kind, title, message) {
    scanView = kind;
    const {top, rail, navBar, frame, actions, state} = scanEls;
    if (!top.hidden) { top.hidden = rail.hidden = navBar.hidden = frame.hidden = actions.hidden = true; }
    state.hidden = false;
    state.replaceChildren();
    scanEls.advance.disabled = true;
    if (kind === 'done') return;
    state.className = 'card scan-missing';
    state.append(make('h2', '', title), make('p', 'hint', message));
  }
  let scanView = 'none';
  function showScanLive() {
    if (scanView === 'live') return;
    scanView = 'live';
    const {top, rail, navBar, frame, actions, state} = scanEls;
    top.hidden = rail.hidden = navBar.hidden = frame.hidden = actions.hidden = false;
    state.hidden = true;
  }
  function assignScanCode(entry) {
    const template = entryTemplate(entry);
    const assigned = serials.assigned[cursor];
    const original = template && M.serialTemplate(assigned, entry.note);
    if (original && (cursor < serials.confirmedThrough ||
        (original.key === template?.key && Number(template.digits) <= Number(original.digits)))) {
      return {text: assigned, digits: original.digits};
    }
    if (!template || preferences.autoSerial === false) return {};
    const issued = M.issueSerial(template, serials.batches[template.key]);
    if (!issued) return {error: `该批次的${template.width} 位序号已用完，不会从零重来。请更新新批次的二维码，或扫码实物。`};
    const updated = {
      ...serials, batches: {...serials.batches, [template.key]: {...serials.batches[template.key], ...issued.sequence}},
      assigned: {...serials.assigned, [cursor]: issued.text}
    };
    if (!persistJob(job, cursor, updated)) return {error: '无法保存本机序号，未显示二维码。请检查存储空间后重试。'};
    return {text: issued.text, digits: issued.digits};
  }
  function renderScan(continueFocus = false) {
    releaseScan();
    if (page !== 'scan' || !job || !loaded || !scanEls) return;
    const total = job.items.length;
    $('undo').disabled = cursor === 0;
    if (cursor === total) {
      const unit = job.unit?.label ? `${job.unit.label} · ` : '';
      showScanState('done');
      const card = scanEls.state;
      card.className = 'card empty done';
      const symbol = make('div', 'info-icon'); symbol.append(icon('check'));
      const heading = make('h2', '', '清单已确认完毕'); heading.tabIndex = -1;
      card.append(symbol, heading, make('p', '', `${unit}${total} / ${total} 件 · 地址 ${job.first}–${job.last}。请与现场系统核对结果。`));
      const actions = make('div', 'row wrap');
      if (job.companions?.length) {
        const followup = job.companions[0];
        actions.append(button(`扫下一单：${followup.label}`, 'primary', () => openCompanion(followup), 'arrow', true));
        actions.append(button('录入下一单', 'tonal', nextDraft, 'plus'));
      } else actions.append(button('录入下一单', 'primary', nextDraft, 'arrow', true));
      actions.append(button('返回清单', 'text', () => go('queue')));
      card.append(actions);
      $('scan-announcement').textContent = `已手动确认全部 ${total} 件。`;
      return;
    }
    const item = job.items[cursor]; const entry = resolvePart(item.code);
    if (!hasQr(entry)) {
      showScanState('missing', '当前料号缺码', '返回清单补齐后，再继续扫码。');
      return;
    }
    const {text, digits, error} = assignScanCode(entry);
    if (error) {
      showScanState('missing', '无法分配序号', error);
      $('scan-announcement').textContent = error;
      return;
    }
    showScanLive();
    const prevSlot = scanEls.slot.textContent;
    scanEls.slot.textContent = String(item.slot);
    if (prevSlot && prevSlot !== String(item.slot)) {
      const flip = scanEls.slot.classList.contains('flip-a') ? 'flip-b' : 'flip-a';
      scanEls.slot.classList.remove('flip-a', 'flip-b');
      scanEls.slot.classList.add(flip);
    }
    scanEls.pos.textContent = `${job.unit?.label ? `${job.unit.label} · ` : ''}第 ${cursor + 1} / ${total} 件`;
    scanEls.part.textContent = entry.code;
    const metaParts = [];
    if (item.code !== entry.code) metaParts.push(item.code);
    if (digits) metaParts.push(`自动序号 ${digits}`);
    if (entry.templateQr) metaParts.push('模板码 · 核对批次');
    scanEls.meta.textContent = metaParts.join(' · ');
    scanEls.meta.hidden = !metaParts.length;
    const progress = scanEls.progress;
    progress.max = total; progress.value = cursor; progress.setAttribute('aria-label', `已手动确认 ${cursor} / ${total} 件`);
    drawSlotRail(scanEls.rail, total, cursor, null);
    scanEls.rail.setAttribute('aria-label', `已确认 ${cursor} / ${total} 件`);
    scanEls.advance.disabled = true;
    scanCtx = {entry, text, total, slot: item.slot};
    const shownText = text || latestQrText(entry);
    if (shownText) {
      scanEls.canvas.hidden = false; scanEls.img.hidden = true;
      drawQr(scanEls.canvas, shownText, 720);
      scanEls.canvas.setAttribute('aria-label', `地址 ${item.slot}、料号 ${entry.code} 的二维码${digits ? `、序号 ${digits}` : ''}`);
      scanEls.advance.disabled = false;
      scanHasCode = true;
      afterScanReady(continueFocus);
    } else if (entry.hasImage) {
      scanEls.canvas.hidden = true; scanEls.img.hidden = false;
      const gen = ++scanGeneration, index = cursor;
      scanImgPending = {gen, focus: continueFocus};
      scanEls.img.alt = `地址 ${item.slot}、料号 ${entry.code} 的二维码`;
      loadImage(entry.code).then(rec => {
        if (gen !== scanGeneration || page !== 'scan' || cursor !== index) return;
        if (!rec?.image) { scanImgPending = null; showScanState('missing', '二维码无法显示', '请退出扫码，去料号库重新设置。'); return; }
        scanURL = URL.createObjectURL(rec.image);
        scanEls.img.src = scanURL;
      }).catch(() => {
        if (gen !== scanGeneration || page !== 'scan') return;
        scanImgPending = null; showScanState('missing', '二维码无法显示', '请退出扫码，去料号库重新设置。');
      });
    } else {
      showScanState('missing', '二维码无法显示', '请退出扫码，去料号库重新设置。');
      return;
    }
    const next = job.items[cursor + 1];
    scanEls.label.textContent = cursor === total - 1 ? '已扫，完成清单' : '已扫，下一件';
    scanEls.nextHint.textContent = next ? `下一地址 ${next.slot} · ${resolvePart(next.code)?.code || next.code}` : '最后一件 · 听到扫码枪确认后再完成';
    $('scan-announcement').textContent = `第 ${cursor + 1} 件，地址 ${item.slot}，料号 ${entry.code}。`;
  }
  function onAdvance(event) {
    if (!scanCtx || !job || scanEls.advance.disabled) return;
    const now = performance.now();
    if (now - acceptedAt < 400) return;
    const {entry, text, total} = scanCtx;
    const updated = {...serials, confirmedThrough: Math.max(serials.confirmedThrough, cursor + 1)};
    const confirmedTemplate = text && M.serialTemplate(text, entry.note);
    if (confirmedTemplate && cursor >= serials.confirmedThrough) {
      updated.batches = {...serials.batches, [confirmedTemplate.key]: {...serials.batches[confirmedTemplate.key], latest: confirmedTemplate.digits}};
    } else if (!text && serials.assigned[cursor]) {
      updated.assigned = {...serials.assigned}; delete updated.assigned[cursor];
    }
    if (!persistJob(job, cursor + 1, updated)) return;
    acceptedAt = now; cursor++; haptic('light');
    renderScan(event?.detail === 0); syncDisplay();
    if (cursor === total) $('scan-state')?.querySelector('h2')?.focus();
  }
  $('undo').onclick = async () => {
    if (!job || !cursor || !await ask('回到上一件？', '这不会撤销扫码枪在现场系统的录入。请核对后，避免重复扫描。', '回到上一件')) return;
    if (!persistJob(job, cursor - 1)) return;
    cursor--; renderScan(); syncDisplay(); $('scan-title').focus({preventScroll: true});
  };

  // ---------- Jump locator ----------
  const jumpDialog = $('jump-dialog');
  const jumpInput = $('jump-input');
  let jumpCells = [], jumpBusy = false;
  function clearJumpError() {
    jumpInput.removeAttribute('aria-invalid');
    $('jump-input-hint').hidden = true; $('jump-input-hint').textContent = '';
  }
  function jumpState(index) {
    if (index < cursor) return 'done';
    return index === cursor ? 'current' : 'next';
  }
  function renderJump() {
    if (!job) return;
    const total = job.items.length;
    $('jump-help').textContent = `整单 ${total} 件，当前第 ${cursor + 1} 件。点按序号直接定位，也可输入序号后跳转。`;
    jumpInput.value = String(Math.min(cursor + 1, total));
    clearJumpError();
    const grid = $('jump-grid'); grid.replaceChildren(); jumpCells = [];
    const focusIndex = Math.min(cursor, total - 1);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i++) {
      const {slot, code} = job.items[i];
      const entry = resolvePart(code);
      const state = jumpState(i), issue = !hasQr(entry);
      const cell = make('button', `jump-cell is-${state}${issue ? ' has-issue' : ''}`);
      cell.type = 'button'; cell.dataset.index = String(i); cell.tabIndex = i === focusIndex ? 0 : -1;
      cell.append(make('span', 'jump-num', String(i + 1)));
      if (issue) cell.append(make('span', 'jump-flag', '!'));
      if (i === cursor) cell.setAttribute('aria-current', 'step');
      const status = state === 'done' ? '已扫' : state === 'current' ? '当前件' : '未扫';
      cell.setAttribute('aria-label', `第 ${i + 1} 件，地址 ${slot}，料号 ${entry?.code || code}，${status}${issue ? '，待配码' : ''}`);
      frag.append(cell); jumpCells.push(cell);
    }
    grid.append(frag);
  }
  function openJump() {
    if (!job || page !== 'scan' || jumpDialog.open || !job.items.length) return;
    renderJump();
    jumpDialog.showModal();
    const cell = jumpCells[Math.min(cursor, jumpCells.length - 1)];
    cell?.focus({preventScroll: true});
    const grid = $('jump-grid');
    if (cell) {
      const box = grid.getBoundingClientRect(), spot = cell.getBoundingClientRect();
      if (spot.top < box.top || spot.bottom > box.bottom) grid.scrollTop += spot.top - box.top - 6;
    }
  }
  function closeJump() { if (jumpDialog.open && !jumpBusy) jumpDialog.close('cancel'); }
  async function jumpTo(index, control) {
    if (!job || jumpBusy) return;
    const total = job.items.length;
    if (!Number.isInteger(index) || index < 0 || index >= total) return;
    if (index === cursor) { jumpDialog.close(); tell(`已经在第 ${index + 1} 件。`); return; }
    jumpBusy = true;
    try {
      if (index > cursor) {
        const ok = await ask(`跳到第 ${index + 1} 件？`,
          `第 ${cursor + 1} 至 ${index} 件会记为已确认，自动编号不会补发。请确认这些件已在现场系统录入。`,
          `跳到第 ${index + 1} 件`);
        if (!ok) { control?.focus?.({preventScroll: true}); return; }
        if (!persistJob(job, index, {...serials, confirmedThrough: Math.max(serials.confirmedThrough, index)})) return;
      } else if (!persistJob(job, index)) return;
      cursor = index;
      if (jumpDialog.open) jumpDialog.close();
      renderScan(); syncDisplay();
      $('scan-title').focus({preventScroll: true});
      tell(`已定位到第 ${index + 1} 件 · 地址 ${job.items[index].slot}。`);
    } finally { jumpBusy = false; }
  }
  $('jump-close').onclick = closeJump;
  jumpDialog.addEventListener('cancel', event => { if (jumpBusy) event.preventDefault(); });
  jumpDialog.addEventListener('close', () => { jumpCells = []; });
  jumpInput.addEventListener('input', clearJumpError);
  $('jump-form').onsubmit = event => {
    event.preventDefault();
    if (!job || jumpBusy) return;
    const raw = jumpInput.value.trim(), value = Number(raw), total = job.items.length;
    if (!/^\d{1,4}$/.test(raw) || value < 1 || value > total) {
      clearJumpError();
      jumpInput.setAttribute('aria-invalid', 'true');
      $('jump-input-hint').textContent = `请输入 1–${total} 之间的序号。`;
      $('jump-input-hint').hidden = false;
      jumpInput.focus(); jumpInput.select?.();
      return;
    }
    jumpTo(value - 1);
  };
  $('jump-grid').addEventListener('click', event => {
    const cell = event.target.closest?.('.jump-cell');
    if (cell && jumpDialog.open) jumpTo(Number(cell.dataset.index), cell);
  });
  $('jump-grid').addEventListener('keydown', event => {
    const cell = event.target.closest?.('.jump-cell');
    if (!cell) return;
    const index = jumpCells.indexOf(cell);
    if (index < 0) return;
    const firstRow = jumpCells.filter(item => item.offsetTop === jumpCells[0].offsetTop).length || 1;
    let target;
    switch (event.key) {
      case 'ArrowRight': target = index + 1; break;
      case 'ArrowLeft': target = index - 1; break;
      case 'ArrowDown': target = index + firstRow; break;
      case 'ArrowUp': target = index - firstRow; break;
      case 'PageDown': target = index + firstRow * 3; break;
      case 'PageUp': target = index - firstRow * 3; break;
      case 'Home': target = 0; break;
      case 'End': target = jumpCells.length - 1; break;
      default: return;
    }
    if (target < 0 || target >= jumpCells.length) return;
    event.preventDefault();
    for (const item of jumpCells) item.tabIndex = -1;
    jumpCells[target].tabIndex = 0;
    jumpCells[target].focus({preventScroll: true});
    jumpCells[target].scrollIntoView?.({block: 'nearest'});
  });

  // ---------- Page rendering ----------
  const dirty = { queue: true, library: true, scan: true };
  function renderPage(name) {
    if (name === 'queue') renderJob();
    else if (name === 'library') { syncCatalogTop(); renderCatalog(); }
    else if (name === 'scan') renderScan();
    dirty[name] = false;
    syncDisplay();
  }
  function invalidate(...pages) {
    const list = pages.length ? pages : ['queue', 'library', 'scan'];
    for (const p of list) dirty[p] = true;
    if (list.includes('queue')) jobDirty = true;
    if (list.includes('library')) catalogDirty = true;
    if (typeof nav !== 'undefined') renderPage(nav.current());
  }

  // ---------- Match dialog ----------
  const matchDialog = $('match-dialog');
  let matchSource = '', matchBusy = false;
  function matchError(text) { $('match-error').textContent = text; $('match-error').hidden = !text; }
  function matchLock(value) {
    matchBusy = value;
    for (const b of matchDialog.querySelectorAll('button')) b.disabled = value;
  }
  function openMatch(source) {
    if (!loaded || matchDialog.open || catalogBusy || resolvePart(source)) return;
    const candidates = M.suffixCandidates(source, lookup);
    if (!candidates.length) return;
    matchSource = source;
    $('match-source').textContent = source;
    const list = $('match-list'); list.replaceChildren();
    for (const candidate of candidates) {
      const b = make('button', 'pending-line'); b.type = 'button'; b.dataset.matchCode = candidate.code;
      const detail = make('div'); detail.append(make('strong', 'mono', candidate.code));
      if (candidate.note) detail.append(make('div', 'tiny', candidate.note));
      b.append(detail, make('span', `badge ${hasQr(candidate) ? 'badge-ok' : 'badge-warn'}`, hasQr(candidate) ? '已配码' : '待配码'));
      b.addEventListener('click', () => confirmMatch(source, candidate.code, b)); list.append(b);
    }
    matchError(''); matchLock(false); matchDialog.showModal();
  }
  async function confirmMatch(source, target, control) {
    if (matchBusy || catalogBusy) return;
    matchLock(true); matchError('');
    let saved = false;
    try {
      const entry = catalog.get(target);
      if (!entry || resolvePart(source) || !M.suffixCandidates(source, lookup).includes(entry)) throw new Error('可匹配料号已变化，请关闭后重新查看建议。');
      if (!await ask('确认关联这两个料号？', `${source} → ${target}。以后清单上的这个完整料号会使用该短号的二维码。请确认两者对应的是同一物料。`, '确认关联')) return;
      const qrText = entry.templateQr ? M.replacePart(entry.qrText, entry.code, source) ?? entry.qrText : entry.qrText;
      const next = makeEntry(entry.code, entry.note, [...entry.aliases, source], qrText ?? null, entry);
      if (entry.templateQr && next.qrText && next.qrText !== entry.qrText) next.templateQr = true;
      const entries = [...catalog.values()].map(e => e.code === target ? next : e);
      saved = await commitCatalog(entries, s => s.put(next));
      if (saved) {
        matchDialog.close();
        tell(hasQr(entry) ? `已关联到 ${target}，使用该料号的二维码。` : `已关联到 ${target}，还需添加二维码。`);
        const pending = [...jobPanel.querySelectorAll('[data-pending-code]')].find(b => b.dataset.pendingCode === target);
        (pending || $('job-heading'))?.focus();
      }
    } catch (err) { matchError(err.message || '未能保存关联，请重试。'); }
    finally { matchLock(false); if (!saved && matchDialog.open) control.focus({preventScroll: true}); }
  }
  matchDialog.addEventListener('cancel', e => { if (matchBusy) e.preventDefault(); });
  $('match-close').onclick = () => { if (!matchBusy) matchDialog.close(); };
  $('match-new').onclick = () => {
    if (matchBusy) return;
    matchDialog.close(); openEdit(lookup.get(matchSource), matchSource);
  };

  // ---------- Edit dialog & QR preview ----------
  const editDialog = $('edit-dialog');
  let editEntry, editQrText, editURL, editBusy = false, imageBusy = false, catalogBusy = false, previewState = 'ready', previewGen = 0;
  const shownQrText = () => editQrText ?? latestQrText(editEntry);
  function releaseEdit() { if (editURL) URL.revokeObjectURL(editURL); editURL = null; }
  function previewEdit() {
    releaseEdit();
    const preview = $('edit-preview'); preview.replaceChildren();
    previewState = 'ready';
    const shownText = shownQrText();
    const shown = shownText ? {qrText: shownText} : editEntry;
    const gen = ++previewGen;
    if (shownText || shown?.qrText) {
      const canvas = make('canvas');
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', editQrText !== null ? '根据原文生成的二维码' : '已保存的二维码');
      preview.append(canvas);
      try { drawQr(canvas, shownText || shown.qrText, 320); }
      catch { previewState = 'failed'; fieldError('无法生成二维码预览。请检查原文或重新选图，已保存的二维码未更改。'); }
    } else if (shown?.hasImage) {
      previewState = 'loading';
      preview.append(make('span', '', '正在读取原图…'));
      loadImage(shown.code).then(rec => {
        if (gen !== previewGen || !editDialog.open || !preview.isConnected) return;
        if (!rec?.image) {
          previewState = 'failed'; editLock();
          fieldError('无法读取已存原图，原图未更改。'); return;
        }
        editURL = URL.createObjectURL(rec.thumb || rec.image);
        const image = make('img'); image.alt = '已保存的原图'; image.src = editURL;
        preview.replaceChildren(image);
        previewState = 'ready'; editLock();
      }).catch(() => {
        if (gen !== previewGen) return;
        previewState = 'failed'; editLock(); fieldError('无法读取已存原图，原图未更改。');
      });
    } else {
      preview.append(icon('image'), make('span', '', '还没有二维码'));
    }
    $('edit-qr-content').hidden = !shownText;
    $('edit-qr-content').open = true;
    $('edit-qr-summary').textContent = editQrText === null ? '二维码原文' : '二维码原文 · 待保存';
    $('edit-qr-text').textContent = shownText ?? '';
    $('manual-qr').replaceChildren(icon('edit'), shownText ? '编辑二维码原文' : '手动输入原文');
    $('edit-template-note').hidden = !editEntry?.templateQr || editQrText !== null;
    $('edit-legacy-note').hidden = !editEntry?.hasImage;
    $('reuse-image').hidden = !editEntry?.hasImage || editQrText !== null;
    const dateInfo = shownText && M.qrDate(shownText);
    $('edit-date').hidden = !dateInfo;
    $('edit-date-hint').hidden = !dateInfo;
    if (dateInfo) {
      const days = M.daysSince(dateInfo.iso);
      $('edit-date-hint').textContent = `当前生产日期 ${dateInfo.iso} · ${ageLabel(dateInfo.iso)}${days > 30 ? '。日期较旧时，可直接修改或到料号库批量更新。' : '。'}`;
    }
    editLock();
  }
  function fieldError(detail) { $('edit-error').textContent = detail; $('edit-error').hidden = !detail; }
  function editLock() {
    for (const id of ['delete-code', 'manual-qr', 'edit-date', 'pick-image', 'reuse-image', 'edit-close']) $(id).disabled = editBusy || imageBusy;
    $('save-code').disabled = editBusy || imageBusy || previewState !== 'ready';
    const status = $('edit-qr-status');
    const message = imageBusy ? '正在读取并识别二维码…'
      : previewState === 'loading' ? '正在读取原图…'
        : editQrText !== null && previewState === 'ready' ? '预览已生成。核对无误后，点「保存料号」。' : '';
    if (status.textContent !== message) status.textContent = message;
  }
  function openEdit(entry, suggest = '', note = '') {
    if (!loaded || editDialog.open || catalogBusy) return;
    editEntry = entry; editQrText = null;
    $('edit-title').textContent = entry ? '编辑料号' : '新增料号';
    $('edit-code').value = entry?.code || suggest;
    $('edit-note').value = entry?.note ?? note;
    $('edit-aliases').value = entry?.aliases.join(', ') || '';
    $('delete-code').hidden = !entry;
    fieldError(''); previewEdit(); editDialog.showModal();
  }
  editDialog.addEventListener('cancel', e => { if (editBusy || imageBusy) e.preventDefault(); });
  editDialog.addEventListener('close', () => { releaseEdit(); editEntry = editQrText = null; });
  $('edit-close').onclick = () => editDialog.close();
  const manualDialog = $('manual-qr-dialog');
  const manualText = $('manual-qr-text');
  let rawManualText = '', manualRevision = 0;
  function fillManual(text) { manualRevision++; rawManualText = text; manualText.value = text; }
  function manualError(message, invalid = false) {
    const error = $('manual-qr-error'); error.textContent = message; error.hidden = !message;
    manualText.setAttribute('aria-describedby', message ? 'manual-qr-help manual-qr-error' : 'manual-qr-help');
    if (invalid) manualText.setAttribute('aria-invalid', 'true'); else manualText.removeAttribute('aria-invalid');
  }
  $('manual-qr').onclick = () => {
    if (editBusy || imageBusy || manualDialog.open) return;
    const currentText = shownQrText();
    fillManual(currentText ?? ''); manualError('');
    $('manual-qr-help').textContent = currentText
      ? '已带入当前原文，可直接改日期或批次。请按新标签核对大小写、空格和符号。'
      : '可键入或粘贴完整原文。请核对大小写、空格和 # 等符号。';
    manualDialog.showModal(); manualText.focus();
  };
  $('edit-date').onclick = () => openManualDate(editEntry, shownQrText(), $('edit-date'));
  manualDialog.addEventListener('close', () => { if (!manualDialog.open) fillManual(''); });
  $('manual-qr-cancel').onclick = () => manualDialog.close();
  $('manual-qr-close').onclick = () => manualDialog.close();
  manualText.oninput = () => {
    manualRevision++; rawManualText = M.updateQrText(rawManualText, manualText.value); manualError('');
  };
  manualText.addEventListener('paste', e => {
    if (manualText.selectionStart !== 0 || manualText.selectionEnd !== manualText.value.length) return;
    const text = e.clipboardData?.getData('text/plain');
    if (text) { e.preventDefault(); fillManual(text); manualError(''); }
  });
  $('manual-qr-paste').onclick = async () => {
    const revision = manualRevision;
    const text = await paste();
    if (!manualDialog.open || revision !== manualRevision) return;
    if (text) { fillManual(text); manualError(''); manualText.focus(); }
    else manualError('剪贴板没有可用文本，可直接键入原文。');
  };
  $('manual-qr-form').onsubmit = e => {
    e.preventDefault();
    if (!manualDialog.open || !editDialog.open || editBusy || imageBusy) return;
    const text = M.updateQrText(rawManualText, manualText.value);
    if (!M.validQrText(text)) {
      const detail = !text ? '请输入二维码原文。'
        : /[\uD800-\uDFFF]/u.test(text) ? '原文包含无效字符，请核对后重新输入。'
          : `原文过长，二维码最多支持 ${M.MAX_QR_BYTES.toLocaleString('zh-CN')} 个 UTF-8 字节。`;
      manualError(detail, true); manualText.focus(); return;
    }
    manualDialog.close(); fieldError('');
    editQrText = text; previewEdit(); $('edit-qr-summary').focus();
  };
  function beginQr() {
    if (imageBusy || editBusy) return false;
    if (!native?.pickQrImage) { fieldError('请在 Android App 中识别二维码照片。'); return false; }
    imageBusy = true; editLock(); fieldError(''); return true;
  }
  $('pick-image').onclick = () => { if (beginQr()) native.pickQrImage(); };
  $('reuse-image').onclick = async () => {
    if (!editEntry?.hasImage || !beginQr()) return;
    try {
      const rec = await loadImage(editEntry.code);
      if (!rec?.image || !native?.recognizeSavedQr) throw new Error('missing');
      const encoded = await dataURL(rec.image);
      native.recognizeSavedQr(encoded.slice(encoded.indexOf(',') + 1));
    } catch { window.partFlowQrResult(null, '无法读取已存原图，原图未更改。'); }
  };
  window.partFlowQrResult = (text, error) => {
    if (!imageBusy || !editDialog.open) return;
    imageBusy = false; editLock();
    if (M.validQrText(text)) { editQrText = text; previewEdit(); }
    else if (error || text !== null) fieldError(error || '二维码内容无法保存。');
    $('pick-image').focus({preventScroll: true});
  };
  function typeOf(bytes) {
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) return 'image/png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
    return '';
  }
  async function prepareImage(file) {
    if (file.size < 12 || file.size > M.MAX_IMAGE) throw new Error('请选择不超过 8 MB 的 PNG、JPG 或 WebP 图片。');
    const type = typeOf(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!type) throw new Error('图片格式不支持，请选择 PNG、JPG 或 WebP 原图。');
    const image = file.slice(0, file.size, type);
    const url = URL.createObjectURL(image);
    const preview = new Image();
    try {
      preview.src = url; await preview.decode();
      if (preview.naturalWidth < 12 || preview.naturalHeight < 12) throw new Error();
      let thumb = null;
      try {
        const scale = Math.min(1, 144 / Math.max(preview.naturalWidth, preview.naturalHeight));
        const canvas = make('canvas'); canvas.width = Math.max(1, Math.round(preview.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(preview.naturalHeight * scale));
        canvas.getContext('2d').drawImage(preview, 0, 0, canvas.width, canvas.height);
        thumb = await new Promise(resolve => canvas.toBlob ? canvas.toBlob(resolve, 'image/png') : resolve(null));
      } catch { thumb = null; }
      return {image, thumb};
    } catch { throw new Error('图片无法读取，或尺寸太小。请换一张清晰原图。'); }
    finally { URL.revokeObjectURL(url); }
  }
  function makeEntry(codeValue, note, aliasList, qrText, legacy = null) {
    const code = M.codeOf(codeValue);
    if (!M.codePattern.test(code)) throw new Error('请输入有效料号：1–64 个大写英数字，可含 . _ / -。');
    const aliases = Array.from(new Set(aliasList.map(M.codeOf))).filter(key => key && key !== code);
    if (aliases.length > 8 || aliases.some(key => !M.codePattern.test(key))) throw new Error('别名格式与料号相同，最多 8 个。');
    if (typeof note !== 'string' || note.length > 100) throw new Error('备注最多 100 个字符。');
    if (qrText !== null && !M.validQrText(qrText)) throw new Error(`料号 ${code} 的二维码文本无效或过长。`);
    const entry = {code, note: note.trim(), aliases, qrText};
    if (qrText === null && legacy?.hasImage) entry.hasImage = true;
    if (qrText && legacy?.templateQr && qrText === legacy.qrText) entry.templateQr = true;
    return entry;
  }
  function orderImpact(nextIndex) {
    return cursor > 0 && job?.items.some(({code}) => {
      const before = resolvePart(code); const after = M.resolvePart(code, nextIndex);
      if (before?.code !== after?.code || Boolean(before?.hasImage) !== Boolean(after?.hasImage)) return true;
      if ((before?.qrText ?? null) === (after?.qrText ?? null)) return false;
      if (before?.templateQr && after?.templateQr) return false;
      const beforeDate = before?.qrText && M.qrDate(before.qrText);
      const afterDate = after?.qrText && M.qrDate(after.qrText);
      if (beforeDate && afterDate && beforeDate.part === afterDate.part && beforeDate.vendor === afterDate.vendor) return false;
      const family = entryTemplate(before)?.family;
      return !family || family !== entryTemplate(after)?.family;
    });
  }
  async function commitCatalog(entries, change, confirmation) {
    const impact = orderImpact(M.index(entries));
    const warning = '这次修改会重置当前清单的 App 扫码进度，不会撤销现场系统记录。';
    if (confirmation) {
      const {title, message, action, destructive} = confirmation;
      if (!await ask(title, impact ? `${message}${warning}` : message, action, destructive)) return false;
    } else if (impact && !await ask('料号映射会影响当前清单', warning, '继续并重置')) return false;
    if (impact) {
      if (!persistJob(job, 0, freshSerials())) return false;
      cursor = 0;
    }
    try { await writeCatalog(entries, change); }
    catch { invalidate('queue', 'library', 'scan'); throw new Error('无法保存料号库，请检查本机剩余存储空间。'); }
    return true;
  }
  $('edit-form').onsubmit = async e => {
    e.preventDefault(); if (editBusy || imageBusy || catalogBusy || manualDialog.open || previewState !== 'ready') return;
    editBusy = true; editLock(); fieldError('');
    try {
      const aliases = $('edit-aliases').value.normalize('NFKC').split(/[,、]/);
      const entry = makeEntry($('edit-code').value, $('edit-note').value, aliases, editQrText ?? editEntry?.qrText ?? null, editQrText === null ? editEntry : null);
      const oldCode = editEntry?.code;
      const entries = [...catalog.values()];
      const index = entries.findIndex(item => item.code === oldCode);
      if (index < 0) entries.push(entry); else entries[index] = entry;
      const movingImage = !editQrText && entry.hasImage && oldCode && oldCode !== entry.code;
      const movedImage = movingImage ? await loadImage(oldCode) : null;
      if (await commitCatalog(entries, (s, images) => {
        if (oldCode && oldCode !== entry.code) s.delete(oldCode);
        s.put(entry);
        if (entry.qrText) { images.delete(entry.code); if (oldCode && oldCode !== entry.code) images.delete(oldCode); }
        else if (movingImage) { images.delete(oldCode); if (movedImage) images.put({code: entry.code, image: movedImage.image, thumb: movedImage.thumb || null}); }
      })) {
        dropImageCache(entry.code); if (oldCode) dropImageCache(oldCode);
        editDialog.close(); tell(hasQr(entry) ? '已保存料号和二维码。' : '已保存料号，稍后可添加二维码。');
        if (page === 'library') focusCatalog(entry.code);
        else $('job-heading')?.focus({preventScroll: true});
      }
    } catch (err) { fieldError(err.message); }
    finally { editBusy = false; editLock(); }
  };
  $('delete-code').onclick = async () => {
    if (!editEntry || editBusy || imageBusy || catalogBusy) return;
    editBusy = true; editLock(); fieldError('');
    const removed = editEntry;
    try {
      const code = removed.code;
      const rec = removed.hasImage ? await loadImage(code) : null;
      if (await commitCatalog([...catalog.values()].filter(e => e.code !== code), (s, images) => { s.delete(code); images.delete(code); }, {
        title: `删除 ${code}？`, message: '这会删除本机的料号、别名和二维码。', action: '删除料号', destructive: true
      })) {
        dropImageCache(code);
        editDialog.close(); tell('已删除料号。', {label: '撤销', run: async () => {
          try {
            if (catalog.has(removed.code)) { tell('无法撤销：料号已重新存在。'); return; }
            const next = [...catalog.values(), removed];
            M.index(next);
            await writeCatalog(next, (s, images) => { s.put(removed); if (rec) images.put({code: removed.code, image: rec.image, thumb: rec.thumb || null}); });
            tell('已恢复删除的料号。');
          } catch (err) { tell('无法撤销：' + (err.message || '料号冲突')); }
        }});
        if (page === 'library') focusCatalog();
        else $('job-heading')?.focus({preventScroll: true});
      }
    } catch (err) { fieldError(err.message); }
    finally { editBusy = false; editLock(); }
  };

  // ---------- Batch management ----------
  const batchDialog = $('batch-dialog'), batchText = $('batch-text');
  async function bulkDelete(all) {
    if (!loaded || catalogBusy) return;
    const codes = all ? new Set(catalog.keys()) : new Set(selectedCodes);
    if (!codes.size) return;
    setCatalogBusy(true);
    try {
      const removed = [...catalog.values()].filter(entry => codes.has(entry.code));
      const removedImages = [];
      for (const entry of removed) {
        if (!entry.hasImage) continue;
        const rec = await loadImage(entry.code);
        if (rec?.image) removedImages.push({code: entry.code, image: rec.image, thumb: rec.thumb || null});
      }
      const remaining = [...catalog.values()].filter(entry => !codes.has(entry.code));
      const saved = await commitCatalog(remaining, (s, images) => {
        if (all) { s.clear(); images.clear(); }
        else for (const code of codes) { s.delete(code); images.delete(code); }
      }, {
        title: all ? `清空整个料号库（${codes.size} 条）？` : `删除选中的 ${codes.size} 条料号？`,
        message: all ? '即使正在筛选，也会删掉整个本机库及其中的别名和二维码。可恢复内置数据，但自定义资料须从备份导入。' : '所选条目的别名和二维码也会一并移除。',
        action: all ? '清空料号库' : '删除所选', destructive: true
      });
      if (saved) {
        dropImageCache(); selectedCodes.clear();
        tell(`已删除 ${codes.size} 条料号。`, {label: '撤销', run: async () => {
          try {
            const current = [...catalog.values()];
            const existing = new Set(current.map(e => e.code));
            const add = removed.filter(e => !existing.has(e.code));
            const next = [...current, ...add];
            M.index(next);
            const imgByCode = new Map(removedImages.map(r => [r.code, r]));
            await writeCatalog(next, (s, images) => {
              for (const e of add) s.put(e);
              for (const e of add) { const img = imgByCode.get(e.code); if (img) images.put(img); }
            });
            dropImageCache();
            tell(`已恢复 ${add.length} 条料号。`);
          } catch (err) { tell('无法撤销：' + (err.message || '料号冲突')); }
        }});
      }
    } catch (err) { await ask('未能删除料号', err.message, '知道了'); }
    finally { setCatalogBusy(false); (all && catalog.size ? $('batch-clear') : selectedCodes.size ? $('batch-delete') : $('batch-add')).focus({preventScroll: true}); }
  }
  $('batch-delete').onclick = () => bulkDelete(false);
  $('batch-clear').onclick = () => bulkDelete(true);
  $('batch-restore').onclick = async () => {
    if (!loaded || catalogBusy) return;
    setCatalogBusy(true);
    try {
      const {writes, added, filled, conflicts} = M.presetChanges(catalog, true);
      if (!writes.length) { tell(conflicts ? `没有可恢复的内置条目，${conflicts} 条料号或别名有冲突。` : '内置料号已齐全。'); return; }
      const merged = new Map(catalog); for (const entry of writes) merged.set(entry.code, entry);
      const summary = `新增 ${added} 条、补码 ${filled} 条${conflicts ? `，跳过 ${conflicts} 条冲突` : ''}`;
      if (await commitCatalog([...merged.values()], (s, images) => { for (const entry of writes) { s.put(entry); if (entry.qrText) images.delete(entry.code); } }, {
        title: '恢复内置料号和二维码？', message: `${summary}。不会替换已有的二维码、别名或备注。`, action: '恢复内置'
      })) tell(`已恢复：${summary}。`);
    } catch (err) { await ask('恢复失败', err.message, '知道了'); }
    finally { setCatalogBusy(false); $('batch-restore').focus({preventScroll: true}); }
  };
  function batchError(text) {
    $('batch-error').textContent = text; $('batch-error').hidden = !text;
    batchText.setAttribute('aria-describedby', text ? 'batch-help batch-error' : 'batch-help');
    if (text) batchText.setAttribute('aria-invalid', 'true'); else batchText.removeAttribute('aria-invalid');
  }
  $('batch-add').onclick = () => { if (!catalogBusy) { batchText.value = ''; batchError(''); batchDialog.showModal(); } };
  $('batch-add-cancel').onclick = () => batchDialog.close();
  $('batch-close').onclick = () => { if (!catalogBusy) batchDialog.close(); };
  batchDialog.addEventListener('cancel', e => { if (catalogBusy) e.preventDefault(); });
  batchText.oninput = () => batchError('');
  $('batch-form').onsubmit = async e => {
    e.preventDefault(); if (!loaded || catalogBusy || !batchDialog.open) return;
    batchError(''); setCatalogBusy(true);
    let done = false;
    try {
      const rows = M.batchRows(batchText.value, catalog, lookup);
      const merged = new Map(catalog), writes = [];
      let added = 0, updated = 0, skipped = 0;
      for (const row of rows) {
        const existing = lookup.get(row.code);
        if (existing && existing.code !== row.code) throw new Error(`${row.code} 是 ${existing.code} 的别名，请改用主料号。`);
        if (existing && !row.note && !row.qrText) { skipped++; continue; }
        if (existing) updated++; else added++;
        const entry = makeEntry(row.code, row.note || existing?.note || '', existing?.aliases || [], row.qrText || existing?.qrText || null, row.qrText ? null : existing);
        writes.push(entry); merged.set(entry.code, entry);
      }
      const summary = `新增 ${added} 条、更新 ${updated} 条${skipped ? `，跳过 ${skipped} 条已存在的料号` : ''}`;
      if (!writes.length || await commitCatalog([...merged.values()], (s, images) => {
        for (const entry of writes) { s.put(entry); if (entry.qrText) images.delete(entry.code); }
      }, {
        title: '应用这批修改？', message: `${summary}。同名料号仅更新本次填写的备注和二维码，现有别名保留。`, action: '应用修改'
      })) { done = true; batchDialog.close(); tell(`${summary}。`); }
    } catch (err) { batchError(err.message); }
    finally { setCatalogBusy(false); if (done) $('batch-add').focus({preventScroll: true}); else if (batchDialog.open) batchText.focus(); }
  };

  // ---------- Production dates ----------
  const dateDialog = $('date-dialog'), dateValue = $('date-value');
  let dateMode = 'batch', dateWindow = 30, dateThreshold = 30;
  let dateTargets = [], dateRows = [], dateTrigger = null, dateBusy = false, manualBase = '';
  const dateBaseText = entry => latestQrText(entry) ?? entry.qrText;
  function dateError(text) {
    $('date-error').textContent = text; $('date-error').hidden = !text;
    dateValue.setAttribute('aria-describedby', text ? 'date-help date-error' : 'date-help');
    if (text) dateValue.setAttribute('aria-invalid', 'true'); else dateValue.removeAttribute('aria-invalid');
  }
  function setSegment(group, active) {
    for (const btn of group.querySelectorAll('.seg-btn')) btn.setAttribute('aria-pressed', String(btn === active));
  }
  function setDateLock(value) {
    dateBusy = value;
    for (const btn of dateDialog.querySelectorAll('button')) btn.disabled = value;
    dateValue.disabled = value;
    if (!value && dateDialog.open) {
      if (dateMode === 'batch') updateBatchDates(); else renderManualDate();
    }
  }
  function openBatchDates(entries, trigger, scope) {
    if (!loaded || catalogBusy || dateDialog.open) return;
    dateMode = 'batch'; dateTargets = [...entries]; dateRows = []; dateTrigger = trigger || document.activeElement;
    $('date-manual').hidden = true; $('date-batch').hidden = false; $('date-reroll').hidden = false;
    $('date-apply-label').textContent = '应用新日期';
    $('date-title').textContent = scope === 'all' ? '更新全部生产日期' : '更新所选生产日期';
    $('date-help').textContent = `${scope === 'all' ? '为料号库中的' : '为选中的'} ${dateTargets.length} 条料号检查生产日期。只改 #T 后的日期，新日期只会比原日期更近；零件号、序号和供应商保持不变。`;
    $('date-window').querySelectorAll('.seg-btn').forEach(btn => btn.onclick = () => {
      if (dateBusy) return;
      setSegment($('date-window'), btn); dateWindow = Number(btn.dataset.window); updateBatchDates();
    });
    $('date-threshold').querySelectorAll('.seg-btn').forEach(btn => btn.onclick = () => {
      if (dateBusy) return;
      setSegment($('date-threshold'), btn);
      dateThreshold = btn.dataset.threshold === 'all' ? 'all' : Number(btn.dataset.threshold);
      updateBatchDates();
    });
    setSegment($('date-window'), $('date-window').querySelector('[data-window="30"]'));
    setSegment($('date-threshold'), $('date-threshold').querySelector('[data-threshold="30"]'));
    dateWindow = 30; dateThreshold = 30; dateError(''); updateBatchDates();
    dateDialog.showModal();
    requestAnimationFrame(() => $('date-window').querySelector('[aria-pressed="true"]')?.focus({preventScroll: true}));
  }
  function updateBatchDates() {
    if (dateMode !== 'batch') return;
    const threshold = dateThreshold === 'all' ? null : Number(dateThreshold);
    const plan = M.datePlan(dateTargets, {thresholdDays: threshold, windowDays: dateWindow, textOf: dateBaseText});
    dateRows = plan.rows;
    const list = $('date-preview'); list.replaceChildren();
    const frag = document.createDocumentFragment();
    for (const row of plan.rows.slice(0, 120)) {
      const li = make('li');
      const details = make('div', 'date-item');
      details.append(make('strong', 'mono date-code', row.entry.code));
      if (row.entry.note) details.append(make('span', 'tiny', row.entry.note));
      const shift = make('div', 'date-shift');
      shift.append(make('span', 'date-old', row.oldIso), make('span', 'date-arrow', '→'),
        make('span', 'date-new', row.iso), make('span', 'tiny', ageLabel(row.iso)));
      li.append(details, shift); frag.append(li);
    }
    list.append(frag);
    const count = plan.rows.length;
    $('date-count').textContent = count ? `将更新 ${count} 条` : '没有需要更新的日期';
    $('date-count').className = `badge ${count ? 'badge-ok' : 'badge-warn'}`;
    const skipped = [plan.tooNew && `${plan.tooNew} 条较新`, plan.noDate && `${plan.noDate} 条无日期或格式不支持`, plan.unchanged && `${plan.unchanged} 条已是最新，无法再前移`].filter(Boolean);
    const notes = [];
    if (skipped.length) notes.push(`跳过 ${skipped.join('、')}。`);
    if (count > 120) notes.push(`预览显示前 120 条，其余同样按范围更新。`);
    if (!count && !plan.candidates) notes.push('所选料号没有可识别的 #T 生产日期。需要带 #T 日期、#V 供应商的标签原文。');
    else if (!count && plan.unchanged && !plan.tooNew && !plan.noDate) notes.push('这些日期已经是今天，无法再前移；可手动修改单个料号。');
    else if (!count) notes.push('可放宽旧日期门槛，或选择「全部」后再更新。');
    $('date-preview-note').textContent = notes.join(' ');
    $('date-apply').disabled = dateBusy || !count;
    $('date-reroll').disabled = dateBusy || !plan.candidates;
  }
  function openManualDate(entry, base, trigger) {
    if (!base || dateDialog.open) return;
    const info = M.qrDate(base);
    if (!info) { fieldError('当前二维码没有可识别的生产日期，请用「手动输入原文」修改。'); return; }
    dateMode = 'manual'; manualBase = base; dateTrigger = trigger || document.activeElement;
    $('date-title').textContent = '修改生产日期';
    $('date-help').textContent = `${entry?.code || '当前料号'} · 只改日期，零件号、序号和供应商保持不变。保存料号后才会写入料号库。`;
    $('date-manual').hidden = false; $('date-batch').hidden = true; $('date-reroll').hidden = true;
    $('date-apply-label').textContent = '应用日期';
    dateValue.max = M.todayIso(); dateValue.value = info.iso;
    dateError(''); renderManualDate();
    dateDialog.showModal();
    requestAnimationFrame(() => dateValue.focus({preventScroll: true}));
  }
  function renderManualDate() {
    if (dateMode !== 'manual') return;
    const iso = M.validIsoDate(dateValue.value), today = M.todayIso();
    const preview = $('date-manual-preview'); preview.replaceChildren();
    for (const btn of dateDialog.querySelectorAll('.quick-date')) {
      btn.setAttribute('aria-pressed', String(M.shiftIso(today, -Number(btn.dataset.days)) === iso));
    }
    if (!iso) { dateError('请选择有效的生产日期。'); $('date-apply').disabled = true; return; }
    if (iso > today) { dateError('生产日期不能晚于今天。'); $('date-apply').disabled = true; return; }
    const info = M.qrDate(manualBase), next = M.withQrDate(manualBase, iso);
    if (!info || !next) { dateError('无法修改这个日期，请用「手动输入原文」。'); $('date-apply').disabled = true; return; }
    dateError('');
    const shift = make('div', 'date-shift');
    shift.append(make('span', 'date-old', info.iso), make('span', 'date-arrow', '→'),
      make('span', 'date-new', next ? iso : info.iso), make('span', 'tiny', ageLabel(iso)));
    preview.append(shift, make('pre', 'qr-text', next));
    if (info.iso === iso) preview.prepend(make('p', 'hint', '日期没有变化。'));
    $('date-apply').disabled = dateBusy;
  }
  async function applyDateRows() {
    if (dateBusy || !dateRows.length) return;
    setDateLock(true); dateError('');
    let done = false;
    try {
      const merged = new Map(catalog), writes = [], prevTexts = new Map();
      for (const row of dateRows) {
        const existing = catalog.get(row.entry.code);
        if (!existing || !M.validQrText(row.text)) continue;
        const next = {...existing, qrText: row.text};
        if (existing.templateQr) next.templateQr = true;
        writes.push(next); merged.set(next.code, next); prevTexts.set(next.code, existing.qrText);
      }
      if (!writes.length) throw new Error('没有可保存的日期更改。');
      if (await commitCatalog([...merged.values()], (s, images) => { for (const entry of writes) { s.put(entry); images.delete(entry.code); } })) {
        done = true;
        dateDialog.close();
        tell(`已更新 ${writes.length} 条料号的生产日期。`, {label: '撤销', run: async () => {
          try {
            const current = [...catalog.values()].map(e => prevTexts.has(e.code) && e.qrText === merged.get(e.code)?.qrText ? {...e, qrText: prevTexts.get(e.code)} : e);
            await writeCatalog(current, s => { for (const e of current) if (prevTexts.has(e.code)) s.put(e); });
            tell(`已恢复 ${writes.length} 条料号的原生产日期。`);
          } catch (err) { tell('无法撤销：' + (err.message || '保存失败')); }
        }});
      }
    } catch (err) { dateError(err.message || '无法保存日期更新，请检查本机存储空间。'); }
    finally { setDateLock(false); if (done) dateTrigger?.focus?.({preventScroll: true}); }
  }
  function applyManualDate() {
    const iso = M.validIsoDate(dateValue.value);
    if (!iso || iso > M.todayIso()) { dateError(!iso ? '请选择有效的生产日期。' : '生产日期不能晚于今天。'); return; }
    const next = M.withQrDate(manualBase, iso);
    if (!next || !editDialog.open) { dateError('无法应用日期，请重新打开编辑窗口。'); return; }
    dateDialog.close();
    editQrText = next; previewEdit(); $('edit-qr-summary').focus();
    tell('已填入新的生产日期，点「保存料号」后生效。');
  }
  $('date-all').onclick = () => openBatchDates([...catalog.values()], $('date-all'), 'all');
  $('batch-dates').onclick = () => {
    const entries = [...selectedCodes].map(code => catalog.get(code)).filter(Boolean);
    openBatchDates(entries, $('batch-dates'), 'selected');
  };
  $('date-close').onclick = $('date-cancel').onclick = () => { if (!dateBusy) dateDialog.close('cancel'); };
  dateDialog.addEventListener('cancel', event => { if (dateBusy) event.preventDefault(); });
  dateDialog.addEventListener('close', () => {
    dateRows = []; dateTargets = []; manualBase = '';
    if (!dateBusy) dateTrigger?.focus?.({preventScroll: true});
  });
  dateValue.oninput = renderManualDate;
  for (const btn of dateDialog.querySelectorAll('.quick-date')) btn.onclick = () => {
    if (dateBusy) return;
    dateValue.value = M.shiftIso(M.todayIso(), -Number(btn.dataset.days));
    renderManualDate(); dateValue.focus();
  };
  $('date-reroll').onclick = () => { if (!dateBusy) updateBatchDates(); };
  $('date-form').onsubmit = event => {
    event.preventDefault();
    if (dateBusy || !dateDialog.open) return;
    if (dateMode === 'manual') applyManualDate(); else applyDateRows();
  };
  $('copy-prompt').onclick = async () => tell(await copy(promptText) ? '已复制提示词。' : '无法自动复制，可展开后手动选择。');

  // ---------- Backup ----------
  function dataURL(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob);
    });
  }
  const BACKUP_ID = 'partflow.catalog/3';
  const BACKUP_IDS = new Set([BACKUP_ID, 'partflow.catalog/2', 'partflow.catalog/1']);
  const LEGACY_BACKUP_ID = 'partflow.catalog/1';
  function parseBackupSerials(value) {
    if (value == null) return {};
    const source = value && typeof value === 'object' && !Array.isArray(value) && value.batches ? value.batches : value;
    if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('备份中的发号记录格式有误。');
    const entries = Object.entries(source);
    if (entries.length > 5000) throw new Error('备份中的发号记录过多。');
    const batches = {};
    for (const [key, state] of entries) {
      if (typeof key !== 'string' || key.length > 200) throw new Error('备份中的发号记录格式有误。');
      const normalized = M.parseSerialState(state, Number.MAX_SAFE_INTEGER);
      if (!normalized) throw new Error('备份中的发号记录格式有误。');
      batches[key] = normalized;
    }
    return batches;
  }
  function exportSerialBatches() {
    const batches = {};
    for (const entry of catalog.values()) {
      const template = M.serialTemplate(entry.qrText, entry.note);
      const state = template && serials.batches[template.key];
      const normalized = state && M.parseSerialState(state, Number.MAX_SAFE_INTEGER);
      if (normalized) {
        if (normalized.latest && (normalized.latest.length !== template.width || !/^\d+$/.test(normalized.latest))) delete normalized.latest;
        batches[template.key] = normalized;
      }
    }
    return batches;
  }
  async function readBackup(file) {
    if (file.size > M.MAX_BACKUP) throw new Error('备份超过 64 MB，无法导入。');
    let parsed;
    try { parsed = JSON.parse(await file.text()); } catch { throw new Error('无法读取备份。请选择顺码导出的 JSON 文件。'); }
    if (!BACKUP_IDS.has(parsed?.format) || !Array.isArray(parsed.catalog) || parsed.catalog.length > 3000) throw new Error('不是受支持的顺码备份，或料号太多。');
    const batches = parseBackupSerials(parsed.serials);
    const items = [], images = [];
    for (const e of parsed.catalog) {
      if (typeof e?.code !== 'string' || typeof e.note !== 'string' || !Array.isArray(e.aliases) || e.aliases.length > 8 || e.aliases.some(a => typeof a !== 'string')) throw new Error('备份中的料号或别名格式有误。');
      const qrText = parsed.format === LEGACY_BACKUP_ID ? null : e.qrText;
      let legacy = null;
      if (e.image != null) {
        if (qrText !== null) throw new Error(`料号 ${e.code} 同时包含二维码文本和原图。`);
        const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(typeof e.image === 'string' ? e.image : '');
        if (!m || m[1].length > Math.ceil(M.MAX_IMAGE / 3) * 4) throw new Error(`料号 ${e.code} 的图片在备份中无效。`);
        let bytes;
        try { bytes = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)); }
        catch { throw new Error(`料号 ${e.code} 的图片在备份中损坏。`); }
        legacy = await prepareImage(new Blob([bytes]));
      }
      const item = makeEntry(e.code, e.note, e.aliases, qrText, legacy ? {hasImage: true} : null);
      if (qrText && e.templateQr === true) item.templateQr = true;
      if (legacy) images.push({code: item.code, image: legacy.image, thumb: legacy.thumb || null});
      items.push(item);
    }
    M.index(items);
    return {items, batches, images};
  }
  function setCatalogBusy(value) {
    catalogBusy = value;
    $('pick-backup').disabled = $('export').disabled = value || !loaded;
    if (page === 'library') catalogDirty = true;
    renderBatchTools();
  }
  $('pick-backup').onclick = () => { if (!catalogBusy && loaded) $('backup-file').click(); };
  $('backup-file').onchange = async () => {
    const file = $('backup-file').files[0]; $('backup-file').value = '';
    if (!file || catalogBusy || !loaded) return;
    setCatalogBusy(true);
    try {
      const {items, batches: importedBatches, images} = await readBackup(file);
      const merged = new Map(catalog); let overlap = 0;
      for (const entry of items) { if (merged.has(entry.code)) overlap++; merged.set(entry.code, entry); }
      M.index(merged.values());
      if (!await ask(`导入 ${items.length} 个料号？`, `未出现在备份中的本机料号会保留。${overlap ? `备份将替换 ${overlap} 个同名料号的二维码、备注及别名。` : '没有同名料号。'} 发号记录会与本机合并，只向前推进。`, '合并导入')) return;
      const imageMap = new Map(images.map(img => [img.code, img]));
      if (await commitCatalog([...merged.values()], (s, store) => {
        for (const entry of items) {
          s.put(entry);
          if (entry.qrText) store.delete(entry.code);
          else if (imageMap.has(entry.code)) store.put(imageMap.get(entry.code));
        }
      })) {
        dropImageCache();
        const mergedBatches = M.mergeSerialBatches(serials.batches, importedBatches);
        if (!persistSerialBatches(mergedBatches)) throw new Error('料号已导入，但发号记录未能保存，请检查本机存储空间。');
        serials = {...serials, batches: mergedBatches};
        rowStamp++;
        tell(`已导入 ${items.length} 个料号。`);
      }
    } catch (e) { await ask('导入失败', e.message || '未能导入备份。', '知道了'); }
    finally { setCatalogBusy(false); }
  };
  $('export').onclick = async () => {
    if (!loaded || catalogBusy) return;
    setCatalogBusy(true);
    try {
      const items = []; let size = 64;
      for (const entry of catalog.values()) {
        const {code, note, aliases} = entry;
        let image = null;
        if (entry.hasImage) {
          const rec = await loadImage(code);
          if (rec?.image) image = await dataURL(rec.image);
        }
        const item = JSON.stringify({code, note, aliases, qrText: latestQrText(entry) ?? null, ...(entry.templateQr ? {templateQr: true} : {}), ...(image ? {image} : {})});
        size += new Blob([item]).size + 1;
        if (size > M.MAX_BACKUP) throw new Error('料号库备份超过 64 MB，可先把部分已存原图识别为文本码后再导出。');
        items.push(item);
      }
      const batches = exportSerialBatches();
      const serialPart = Object.keys(batches).length ? `,"serials":${JSON.stringify(batches)}` : '';
      const payload = [`{"format":"${BACKUP_ID}","catalog":[`, items.join(','), `]${serialPart}}`];
      const name = `partflow-${new Date().toISOString().slice(0, 10)}.json`;
      if (native) {
        if (!native.backupBegin()) throw new Error('无法创建临时备份，或已有备份等待保存。');
        try {
          for (const part of payload) {
            for (let i = 0; i < part.length;) {
              let end = Math.min(i + 131072, part.length);
              const tail = part.charCodeAt(end - 1);
              if (end < part.length && tail >= 0xD800 && tail <= 0xDBFF) end--;
              if (!native.backupAppend(part.slice(i, end))) throw new Error('无法写入临时备份。');
              i = end;
            }
          }
          if (!native.backupFinish(name)) throw new Error('无法打开保存窗口。');
        } catch (e) { native.backupAbort(); throw e; }
      } else {
        const url = URL.createObjectURL(new Blob(payload, {type: 'application/json'}));
        const a = make('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch (e) { await ask('导出失败', e.message || '未能导出料号库。', '知道了'); }
    finally { setCatalogBusy(false); }
  };

  // ---------- Boot ----------
  buildScanSkeleton();
  applyTheme();
  function acceptCatalog(entries) {
    catalogEntries = entries;
    lookup = M.index(entries);
    catalog = new Map(entries.map(e => [e.code, e]));
    loaded = true;
    updateCategoryCounts();
    invalidate('queue', 'library', 'scan');
  }
  const primeScrollHint = () => requestAnimationFrame(() => { if (page === 'library') { scrollTopHint = window.scrollY; if (catalogTopDirty) syncCatalogTop(); } });
  async function init() {
    setCatalogBusy(false);
    invalidate();
    nav.measure();
    if (location.protocol.startsWith('http') && location.hostname !== 'partflow.invalid' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    // Fast path: paint the catalog from the synchronous local snapshot before IndexedDB wakes up.
    const cached = readSnapshotCache();
    let cachedLength = -1;
    if (cached) {
      acceptCatalog(cached);
      cachedLength = cached.length;
      setCatalogBusy(false);
    }
    try {
      db = await openDb();
      const meta = await idbTx(['meta'], 'readonly', (t, o) => { o.req = t.objectStore('meta').get('catalog'); });
      let entries = null;
      const metaRecord = meta.req?.result;
      const raw = metaRecord?.entries;
      if (typeof raw === 'string') { try { entries = JSON.parse(raw); } catch { entries = null; } }
      if (Array.isArray(entries) && Number.isInteger(metaRecord?.count)) {
        const counted = await idbTx(['catalog'], 'readonly', (t, o) => { o.req = t.objectStore('catalog').count(); });
        if (counted.req?.result !== metaRecord.count) entries = null;
      } else entries = null;
      if (!Array.isArray(entries)) {
        const all = await idbTx(['catalog'], 'readonly', (t, o) => { o.req = t.objectStore('catalog').getAll(); });
        const rows = all.req?.result || [];
        const normalized = [];
        const moved = [];
        for (const e of rows) {
          const image = e.image, thumb = e.thumb;
          const rest = {...e};
          delete rest.image; delete rest.thumb;
          if (image) { rest.hasImage = true; moved.push({code: rest.code, image, thumb: thumb || null}); }
          normalized.push(rest);
        }
        const snapshot = JSON.stringify(normalized);
        await idbTx(['catalog', 'images', 'meta'], 'readwrite', t => {
          if (moved.length) {
            const cs = t.objectStore('catalog'), imgs = t.objectStore('images');
            for (const entry of normalized) cs.put(entry);
            for (const img of moved) imgs.put(img);
          }
          t.objectStore('meta').put({key: 'catalog', entries: snapshot, count: normalized.length, savedAt: Date.now()});
        });
        cacheSnapshot(snapshot);
        entries = normalized;
      } else if (cachedLength !== entries.length) {
        cacheSnapshot(raw);
      }
      if (cachedLength !== entries.length) acceptCatalog(entries);
      const warm = () => { if (!engineReady) { try { ensureEngine(); } catch {} } };
      if ('requestIdleCallback' in window) requestIdleCallback(warm, {timeout: 600}); else setTimeout(warm, 100);
    } catch {
      if (cachedLength < 0) tell('无法打开本机料号库。请尝试重新打开 App。');
    }
    finally { setCatalogBusy(false); }
  }
  init();
})();
