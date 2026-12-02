// Optional DOM smoke test: install jsdom and fake-indexeddb, then run with NODE_PATH set.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const {IDBFactory} = require('fake-indexeddb');
const model = require('../src/assets/model.js');

async function until(fn) {
  for (let i = 0; i < 100; i++) {
    const v = fn(); if (v) return v;
    await new Promise(resolve => setTimeout(resolve, 15));
  }
  throw new Error('Timed out waiting for UI state');
}

test('initial catalog, sample, correction, alias editing and scan progress', async () => {
  const files = {'/index.html': 'text/html', '/model.js': 'text/javascript', '/app.js': 'text/javascript', '/style.css': 'text/css', '/mark.svg': 'image/svg+xml'};
  const server = createServer(async (req, res) => {
    if (!Object.hasOwn(files, req.url)) { res.writeHead(404).end(); return; }
    const buf = await readFile(join(__dirname, '../src/assets', req.url));
    res.writeHead(200, {'Content-Type': `${files[req.url]}; charset=utf-8`}).end(buf);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const idb = new IDBFactory();
  const errors = [];
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(e));
  let clipboard = '';
  const dom = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
    resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.assign(w, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
      w.PartFlowAndroid = {copy: text => { clipboard = text; }, paste: () => clipboard, setDark() {}, scanMode() {}};
      const dialog = w.HTMLDialogElement.prototype;
      dialog.showModal ||= function () { this.setAttribute('open', ''); };
      dialog.close ||= function (v) { if (v !== undefined) this.returnValue = v; this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
      w.URL.createObjectURL = () => 'blob:test-fixture'; w.URL.revokeObjectURL = () => {};
    }
  });
  const {window: w} = dom;
  const d = w.document;
  const byId = id => d.getElementById(id);
  const nav = id => d.querySelector(`[data-page="${id}"]`).click();
  const clickText = (node, text) => [...node.querySelectorAll('button')].find(btn => btn.textContent === text).click();
  try {
    await until(() => typeof w.partFlowBack === 'function' && w.SortQR);
    nav('library'); await until(() => d.querySelectorAll('.catalog-row').length === 20);
    byId('search').value = '6608509494I66'; byId('search').dispatchEvent(new w.Event('input'));
    assert.equal(d.querySelectorAll('.catalog-row').length, 1);
    d.querySelector('.catalog-row').click(); assert.equal(byId('edit-code').value, '9494I66');
    byId('edit-aliases').value += ', 9493I66'; byId('save-code').click();
    await until(() => byId('edit-error').textContent.includes('已用于'));
    byId('edit-close').click();
    nav('queue'); byId('sample').click(); byId('validate').click();
    assert.equal(byId('draft').value, model.SAMPLE);
    assert.equal(d.querySelectorAll('.pending-line').length, 8);
    assert.match(d.querySelector('.pending-line').textContent, /9493G79/);
    d.querySelector('.pending-line').click(); assert.equal(byId('edit-code').value, '9493G79'); byId('edit-close').click();
    byId('draft').value = 'SORTQR/1\nRANGE 1-3\nX | 3 | 1,1,2'; byId('validate').click();
    assert.match(byId('job-errors').textContent, /重复/);
    assert.equal(d.querySelectorAll('.pending-line').length, 8, 'invalid replacement retains previous job');
    byId('draft').value = 'SORTQR/1\nRANGE 1-1\nNEW9494C49 | 1 | 1'; byId('validate').click();
    const unresolved = byId('active-job').querySelector('[data-pending-code="NEW9494C49"]');
    assert.match(unresolved.textContent, /查看尾号建议/);
    unresolved.click();
    assert.equal(byId('match-source').textContent, 'NEW9494C49');
    const candidate = d.querySelector('[data-match-code="9494C49"]');
    candidate.click();
    assert.equal(byId('confirm-dialog').open, true);
    assert.match(byId('confirm-message').textContent, /NEW9494C49 → 9494C49/);
    byId('confirm-dialog').close('cancel');
    await until(() => !candidate.disabled);
    assert.ok(byId('active-job').contains(unresolved), 'cancel does not change the job or save the alias');
    candidate.click(); byId('confirm-dialog').close('ok');
    await until(() => !byId('match-dialog').open);
    assert.match(byId('active-job').querySelector('[data-pending-code="9494C49"]').textContent, /添加图片/);
    assert.match(byId('active-job').textContent, /缺图 1 个/);
    byId('active-job').querySelector('[data-pending-code="9494C49"]').click();
    assert.equal(byId('edit-aliases').value, 'NEW9494C49'); byId('edit-close').click();
    nav('settings'); byId('copy-prompt').click(); assert.equal(clipboard, model.PROMPT);
    const db = await new Promise((resolve, reject) => {
      const req = idb.open('partflow-local'); req.onsuccess = () => resolve(req.result); req.onerror = reject;
    });
    await new Promise((resolve, reject) => {
      const t = db.transaction('catalog', 'readwrite');
      const persistedAlias = t.objectStore('catalog').get('9494C49');
      persistedAlias.onsuccess = () => assert.deepEqual(persistedAlias.result.aliases, ['NEW9494C49']);
      t.objectStore('catalog').put({code: 'DEMO', aliases: ['DEMO-FULL'], note: '', image: new Blob(['fixture']), thumb: null});
      t.oncomplete = resolve; t.onerror = reject;
    });
    db.close();
    // The first window uses its cached catalog; reload into a new DOM sharing the same IndexedDB.
    const fresh = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
      resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(v) {
        Object.assign(v, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
        v.PartFlowAndroid = {setDark() {}, scanMode() {}};
        v.URL.createObjectURL = () => 'blob:test-fixture'; v.URL.revokeObjectURL = () => {};
        v.localStorage.setItem('partflow-first-scan', 'true');
      }
    });
    try {
      const get = id => fresh.window.document.getElementById(id);
      await until(() => typeof fresh.window.partFlowBack === 'function');
      get('draft').value = 'SORTQR/1\nRANGE 1-2\nDEMO-FULL | 2 | 2,1'; get('validate').click();
      await until(() => get('active-job').textContent.includes('已配齐'));
      clickText(get('active-job'), '开始扫码');
      assert.equal(get('page-scan').hidden, false);
      assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '1');
      assert.equal(get('advance').disabled, true);
      get('scan-content').querySelector('img').dispatchEvent(new fresh.window.Event('load'));
      get('advance').click();
      assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '2');
      assert.equal(JSON.parse(fresh.window.localStorage.getItem('partflow-job')).cursor, 1);
      assert.equal(fresh.window.partFlowBack(), true);
      assert.equal(get('page-queue').hidden, false);
      assert.ok(get('active-job').textContent.includes('1/2'));
    } finally { fresh.window.close(); }
    assert.deepEqual(errors, []);
  } finally { w.close(); await new Promise(resolve => server.close(resolve)); }
});
