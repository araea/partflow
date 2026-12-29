// Pure-logic tests for the catalog engine and the QR encoder.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const model = require('../src/assets/model.js');
globalThis.SortQR = model;
const {CatalogEngine, LRU, TOKEN} = require('../src/assets/engine.js');
const QR = require('../src/assets/qr.js');

const HEIGHTS = {section: 48, variant: 28, row: 56, pair: 140, empty: 200};

// Reference implementation of 2.x catalog filtering (kept here as the oracle).
function oldView(queryRaw, scopes, entries) {
  const lookup = model.index(entries);
  const searchKey = new Map(entries.map(entry => {
    const details = model.vendorDetails(entry.code);
    return [entry.code, model.codeOf([entry.code, ...entry.aliases, entry.note, details?.label, details?.variant].join(' '))];
  }));
  const byCat = new Map();
  for (const entry of entries) {
    const c = model.catalogCategory(entry.note);
    if (!byCat.has(c)) byCat.set(c, []);
    byCat.get(c).push(entry);
  }
  const grouped = new Map([...byCat].map(([c, es]) => [c, model.groupCatalog(es)]));
  const query = model.codeOf(queryRaw);
  const words = query.split(/\s+/);
  const match = model.codePattern.test(query) ? model.resolvePart(query, lookup) : null;
  const selected = model.categories.filter(c => scopes.has(c));
  const out = [];
  for (const category of [...model.categories, undefined]) {
    if (selected.length && !selected.includes(category)) continue;
    const groups = (grouped.get(category) || []).filter(({rows}) =>
      rows.some(({entry}) => entry === match || words.every(w => searchKey.get(entry.code).includes(w))));
    for (const g of groups) for (const r of g.rows) out.push(r.entry.code);
  }
  return out;
}

function engineFor(entries) {
  const lookup = model.index(entries);
  return new CatalogEngine().setCatalog(entries, lookup, code => model.resolvePart(code, lookup));
}

test('catalog engine matches the 2.x search, scope and grouping semantics', () => {
  const entries = model.seeds();
  const extra = [
    {code: 'A9494C49', note: '自定义', aliases: ['CUSTOM ALIAS', 'X-3006'], qrText: 'x'},
    {code: 'CUSTOM-1', note: '其他备注 3005', aliases: [], qrText: null},
    {code: 'NOQR', note: '物产', aliases: ['6608763005BD7'], qrText: ''}
  ];
  entries.push(...extra);
  const engine = engineFor(entries);
  const queries = ['', '6608762823E69', '右前 非P 红', '300', 'BD7', '不存在', '9494C49', '6608509494I66',
    'A', 'P', '雾灯 9494', '  ', '6608509493g79', '左', 'custom alias', 'CUSTOM-1', '其他备注', '９４９４', '（非P）'];
  const scopes = [new Set(), new Set(['雾灯']), new Set(['物产', '乔路铭']), new Set(['雾灯', '物产', '乔路铭'])];
  for (const q of queries) for (const sc of scopes) {
    const view = engine.view(q, sc, HEIGHTS);
    const expected = oldView(q, sc, entries);
    assert.deepEqual(Array.from(view.visibleCodes), expected, `codes for ${JSON.stringify(q)} ${[...sc]}`);
    assert.equal(view.total, expected.length);
    assert.equal(view.ready, expected.filter(code => { const e = entries.find(x => x.code === code); return e.qrText || e.image; }).length);
  }
  // Exact match by suffix resolution must surface the right group even without an alias.
  const resolved = engine.view('6608509494I66', new Set(), HEIGHTS);
  assert.deepEqual(Array.from(resolved.visibleCodes), ['9494I66', '9493I66']);
});

test('token stream mirrors sections, variants, pairs and offsets', () => {
  const entries = model.seeds();
  const engine = engineFor(entries);
  const base = engine.base(HEIGHTS);
  let rows = 0, pairs = 0, sections = 0, variants = 0;
  for (const token of base.tokens) {
    if (token.type === TOKEN.ROW) rows++;
    else if (token.type === TOKEN.PAIR) { pairs++; rows += 2; }
    else if (token.type === TOKEN.SECTION) sections++;
    else if (token.type === TOKEN.VARIANT) variants++;
  }
  assert.equal(rows, 100);
  assert.equal(pairs, 8, '8 fog-lamp pairs');
  assert.equal(sections, 3);
  assert.ok(variants >= 4);
  assert.equal(base.offsets[0], 0);
  assert.equal(base.offsets.at(-1), base.tokens.reduce((sum, t) => sum + t.height, 0));
  // Pair rows are ordered 左 then 右 after reversal.
  const pair = base.tokens.find(t => t.type === TOKEN.PAIR);
  assert.equal(pair.rows[0].side, '左');
  assert.equal(pair.rows[1].side, '右');
  // Empty view carries one EMPTY token and resets only when narrowed.
  const empty = engine.view('不存在', new Set(), HEIGHTS);
  assert.equal(empty.tokens.length, 1);
  assert.equal(empty.tokens[0].type, TOKEN.EMPTY);
  assert.equal(empty.tokens[0].reset, true);
  assert.equal(engine.view('', new Set(), HEIGHTS).narrowed, false);
});

test('view and query caches return identical immutable views', () => {
  const engine = engineFor(model.seeds());
  const a = engine.view('BD7', new Set(['物产']), HEIGHTS);
  const b = engine.view('ｂｄ７', new Set(['物产']), HEIGHTS);
  assert.equal(a, b, 'NFKC-folded query hits the same cached view');
  assert.equal(engine.base(HEIGHTS), engine.base(HEIGHTS));
});

test('large catalog query correctness across scopes', () => {
  const entries = model.seeds();
  for (let i = 0; i < 2900; i++) entries.push({code: 'B' + String(100000 + i).padStart(6, '0'), note: ['雾灯', '物产', '乔路铭'][i % 3], aliases: [], qrText: '660850B' + i + '#T261128000042#V576075#'});
  const engine = engineFor(entries);
  for (const q of ['300', 'b1012', 'BD7', '6608509494I66', 'zzz']) {
    const got = Array.from(engine.view(q, new Set(), HEIGHTS).visibleCodes);
    const want = oldView(q, new Set(), entries);
    assert.deepEqual(got, want, q);
  }
});

test('LRU evicts the oldest entry and refreshes on get', () => {
  const lru = new LRU(2);
  lru.set('a', 1); lru.set('b', 2); assert.equal(lru.get('a'), 1);
  lru.set('c', 3);
  assert.equal(lru.get('b'), undefined);
  assert.equal(lru.get('a'), 1);
  assert.equal(lru.get('c'), 3);
});

test('QR encoder: byte mode versions, cache identity and SVG structure', () => {
  const label = '66087632614#T261012000080#V576075#';
  const m = QR.encode(label);
  assert.equal(m.version, 3);
  assert.equal(m.size, 29);
  assert.equal(m.modules.length, 29 * 29);
  assert.equal(QR.encode(label), m, 'cached matrix identity');
  // Finder patterns at three corners.
  for (const [r0, c0] of [[0, 0], [0, m.size - 7], [m.size - 7, 0]]) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const dark = r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      assert.equal(Boolean(m.modules[(r0 + r) * m.size + c0 + c]), dark);
    }
  }
  const svg = QR.svg(label);
  assert.match(svg, /^<svg xmlns='http:\/\/www\.w3\.org\/2000\/svg' shape-rendering='crispEdges' viewBox='0 0 37 37'>/);
  assert.ok(svg.length < 4000);
  const rows = QR.matrixRows('料号');
  assert.equal(rows.rows.length, rows.size);
  assert.ok(rows.rows.every(line => line.length === rows.size && /^[#.]+$/.test(line)));
});

test('QR encoder: version boundaries and capacity', () => {
  // Byte-mode capacity of version 1-M is 14 bytes, version 2-M is 26, version 40-M is 2331.
  assert.equal(QR.encode('a'.repeat(14)).version, 1);
  assert.equal(QR.encode('a'.repeat(15)).version, 2);
  assert.equal(QR.encode('a'.repeat(26)).version, 2);
  assert.equal(QR.encode('a'.repeat(27)).version, 3);
  assert.equal(QR.encode('a'.repeat(2330)).version, 40);
  assert.throws(() => QR.encode('a'.repeat(2331)), /too long/);
  assert.throws(() => QR.encode(''), /non-empty/);
  // UTF-8 multi-byte length counts bytes, not characters.
  assert.equal(QR.encode('料'.repeat(4)).version, 1); // 12 bytes
  assert.equal(QR.encode('料'.repeat(5)).version, 2); // 15 bytes
  assert.equal(QR.encode('料'.repeat(776)).version, 40); // 2328 bytes
  assert.throws(() => QR.encode('料'.repeat(777)), /too long/);
});

test('QR encoder: masks differ by payload and are deterministic', () => {
  const a = QR.encode('A'), b = QR.encode('B');
  assert.notDeepEqual(Array.from(a.modules), Array.from(b.modules));
  assert.deepEqual(Array.from(QR.encode('A').modules), Array.from(a.modules));
  const masks = new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map(t => QR.encode(t).mask));
  assert.ok(masks.size >= 3, 'penalty selection is not stuck on one mask');
});
