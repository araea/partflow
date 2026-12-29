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

function mockDialog(w) {
  const dialog = w.HTMLDialogElement.prototype;
  dialog.showModal ||= function () { this.setAttribute('open', ''); };
  dialog.close ||= function (v) { if (v !== undefined) this.returnValue = v; this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
}

test('catalog upgrade and filters, suffix matching, QR conversion and scan progress', async () => {
  const idb = new IDBFactory();
  const existing = {code: '3005BD7', note: '物产', aliases: ['EXISTING-3005BD7'], qrText: 'test-supplier-qr'};
  await new Promise((resolve, reject) => {
    const req = idb.open('partflow-local', 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore('catalog', {keyPath: 'code'});
      for (const row of model.seeds().filter(e => e.note === '雾灯')) store.add(row);
      store.add(existing);
      store.add({code: 'A9494C49', note: '自定义', aliases: ['3006BD7'], qrText: null});
    };
    req.onsuccess = () => { req.result.close(); resolve(); };
    req.onerror = reject;
  });
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/qr.svg') { res.writeHead(200, {'Content-Type': 'image/svg+xml'}).end('<svg xmlns="http://www.w3.org/2000/svg"/>'); return; }
    const ext = path.slice(path.lastIndexOf('.'));
    const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'}[ext];
    if (!mime) { res.writeHead(404).end(); return; }
    try {
      const buf = await readFile(join(__dirname, '../src/assets', path));
      res.writeHead(200, {'Content-Type': `${mime}; charset=utf-8`}).end(buf);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const errors = [];
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(e));
  let clipboard = '';
  const dom = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
    resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.assign(w, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
      w.PartFlowAndroid = {copy: text => { clipboard = text; }, paste: () => clipboard, setDark() {}, scanMode() {}};
      mockDialog(w);
      w.URL.createObjectURL = () => 'blob:test-fixture'; w.URL.revokeObjectURL = () => {};
    }
  });
  const {window: w} = dom;
  const d = w.document;
  const byId = id => d.getElementById(id);
  const nav = id => d.querySelector(`.nav-btn[data-page="${id}"]`).click();
  const clickText = (node, text) => [...node.querySelectorAll('button')].find(btn => btn.textContent === text).click();
  try {
    await until(() => typeof w.partFlowBack === 'function' && w.SortQR);
    const rows = () => [...d.querySelectorAll('.catalog-row')].map(row => row.dataset.code);
    const filter = scope => byId('catalog-filters').querySelector(`[data-scope="${scope}"]`);
    const search = value => { byId('search').value = value; byId('search').dispatchEvent(new w.Event('input')); };
    nav('library'); await until(() => rows().length === 100);
    assert.equal(byId('catalog-count').textContent, '显示 100 条 · 99 条已配码');
    assert.ok(!rows().includes('3006BD7'), 'upgrade must not shadow an existing alias');
    filter('物产').click(); filter('乔路铭').click();
    assert.equal(rows().length, 79);
    assert.equal(filter('雾灯').getAttribute('aria-pressed'), 'false');
    assert.equal(filter('物产').getAttribute('aria-pressed'), 'true');
    assert.equal(filter('乔路铭').getAttribute('aria-pressed'), 'true');
    search('6608762823E69');
    assert.deepEqual(rows(), ['2823E69']);
    search('右前 非P 红');
    assert.deepEqual(rows(), ['3005E69', '2831E69']);
    search('不存在');
    clickText(byId('catalog'), '重置搜索和筛选');
    assert.equal(rows().length, 100);
    assert.equal(filter('').getAttribute('aria-pressed'), 'true');
    filter('雾灯').click();
    assert.equal(rows().length, 20);
    search('6608509494I66');
    assert.deepEqual([...d.querySelectorAll('.catalog-pair .catalog-row')].map(b => [b.dataset.code, b.querySelector('.catalog-side').textContent]),
      [['9494I66', '左'], ['9493I66', '右']]);
    d.querySelector('[data-code="9494I66"]').click(); assert.equal(byId('edit-code').value, '9494I66');
    byId('edit-aliases').value += ', 9493I66'; byId('save-code').click();
    await until(() => byId('edit-error').textContent.includes('已用于'));
    byId('edit-close').click();
    nav('queue');
    assert.equal(byId('clear-draft').disabled, true);
    assert.equal(byId('paste-label').textContent, '粘贴清单');
    byId('draft').value = '初始草稿';
    byId('draft').dispatchEvent(new w.Event('input'));
    assert.equal(byId('paste-label').textContent, '粘贴替换');
    byId('clear-draft').click();
    assert.equal(byId('draft').value, '');
    assert.equal(d.activeElement, byId('undo-draft'));
    byId('undo-draft').click();
    assert.equal(byId('draft').value, '初始草稿');
    clipboard = '来自剪贴板'; byId('paste').click();
    await until(() => byId('draft').value === clipboard);
    byId('undo-draft').click();
    assert.equal(byId('draft').value, '初始草稿');
    clipboard = ' '; byId('paste').click();
    await until(() => byId('notice').textContent.includes('没有可用文本'));
    assert.equal(byId('draft').value, '初始草稿');
    byId('draft').value = 'SORTQR/1\nRANGE 1-4\n6608763005BD7 | 1 | 1\n6608762823E69 | 1 | 2\n6608509493C49 | 1 | 3\n6608763264 | 1 | 4'; byId('validate').click();
    await until(() => byId('active-job').textContent.includes('已配齐'));
    const sequence = byId('active-job').querySelector('details');
    sequence.open = true; sequence.dispatchEvent(new w.Event('toggle'));
    assert.match(sequence.textContent, /2823E69.*6608762823E69.*已配码/);
    assert.match(sequence.textContent, /9493C49.*尾号匹配.*6608509493C49.*已配码/);
    byId('draft').value = 'SORTQR/1\nRANGE 1-1\n6608763005BD7 | 1 | 1'; byId('validate').click();
    clickText(byId('active-job'), '开始扫码'); byId('confirm-dialog').close('ok');
    await until(() => !byId('page-scan').hidden);
    assert.equal(new URL(byId('scan-content').querySelector('img').src).searchParams.get('text'), existing.qrText);
    assert.equal(w.partFlowBack(), true);
    byId('sample').click(); byId('validate').click();
    assert.equal(byId('draft').value, model.SAMPLE);
    assert.equal(d.querySelectorAll('.pending-line').length, 0);
    assert.match(byId('active-job').textContent, /已配齐/);
    byId('draft').value = 'SORTQR/1\nRANGE 1-3\nX | 3 | 1,1,2'; byId('validate').click();
    assert.match(byId('job-errors').textContent, /重复/);
    assert.match(byId('active-job').textContent, /已配齐/, 'invalid replacement retains previous job');
    const ambiguousFog = 'NEWA9494C49';
    byId('draft').value = `SORTQR/1\nRANGE 1-1\n${ambiguousFog} | 1 | 1`; byId('validate').click();
    const unresolved = byId('active-job').querySelector(`[data-pending-code="${ambiguousFog}"]`);
    assert.match(unresolved.textContent, /2 个候选短号.*查看尾号建议/);
    unresolved.click();
    assert.equal(byId('match-source').textContent, ambiguousFog);
    const candidate = d.querySelector('[data-match-code="9494C49"]');
    candidate.click();
    assert.equal(byId('confirm-dialog').open, true);
    assert.ok(byId('confirm-message').textContent.includes(`${ambiguousFog} → 9494C49`));
    byId('confirm-dialog').close('cancel');
    await until(() => !candidate.disabled);
    assert.ok(byId('active-job').contains(unresolved), 'cancel does not change the job or save the alias');
    candidate.click(); byId('confirm-dialog').close('ok');
    await until(() => !byId('match-dialog').open);
    assert.match(byId('active-job').textContent, /已配齐/);
    nav('library'); search('9494C49'); d.querySelector('[data-code="9494C49"]').click();
    assert.equal(byId('edit-aliases').value, ambiguousFog); byId('edit-close').click();
    nav('settings'); byId('copy-prompt').click(); assert.equal(clipboard, byId('prompt-text').textContent);
    assert.match(clipboard, /完整的零件号/);
    assert.doesNotMatch(clipboard, /白名单/);
    const db = await new Promise((resolve, reject) => {
      const req = idb.open('partflow-local'); req.onsuccess = () => resolve(req.result); req.onerror = reject;
    });
    await new Promise((resolve, reject) => {
      const t = db.transaction('catalog', 'readwrite');
      const persistedAlias = t.objectStore('catalog').get('9494C49');
      persistedAlias.onsuccess = () => assert.deepEqual(persistedAlias.result.aliases, [ambiguousFog]);
      const preservedVendor = t.objectStore('catalog').get(existing.code);
      preservedVendor.onsuccess = () => assert.deepEqual(preservedVendor.result, existing);
      t.objectStore('catalog').put({code: 'DEMO', aliases: ['DEMO-FULL'], note: '', image: new Blob(['fixture']), thumb: null});
      t.oncomplete = resolve; t.onerror = reject;
    });
    db.close();
    // Open the same IndexedDB with a fixture stored in the old app's photo-only format.
    let qrResult = null, exportText = '', displayState;
    const example = '10000000000#T260101000001#V576075#';
    const fresh = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
      resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(v) {
        Object.assign(v, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
        mockDialog(v);
        v.TextEncoder = TextEncoder;
        v.Math.random = () => 0; // Always swap an eligible pair.
        v.FileReader = class {
          readAsDataURL(blob) {
            blob.arrayBuffer().then(bytes => {
              this.result = `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`;
              this.onload();
            }, error => { this.error = error; this.onerror(); });
          }
        };
        v.PartFlowAndroid = {
          setDark() {}, scanMode(active, boost) { displayState = [active, boost]; }, paste: () => clipboard,
          pickQrImage() { v.partFlowQrResult(null, null); },
          recognizeSavedQr(base64) {
            assert.equal(Buffer.from(base64, 'base64').toString(), 'fixture');
            v.partFlowQrResult(qrResult, qrResult ? null : '没有识别到二维码');
          },
          backupBegin() { exportText = ''; return true; },
          backupAppend(part) { exportText += part; return true; },
          backupFinish() { return true; }
        };
        v.URL.createObjectURL = () => 'blob:test-fixture'; v.URL.revokeObjectURL = () => {};
        v.localStorage.setItem('partflow-first-scan', 'true');
      }
    });
    try {
      const current = fresh.window, doc = current.document;
      const get = id => doc.getElementById(id);
      const go = page => doc.querySelector(`.nav-btn[data-page="${page}"]`).click();
      const openLegacy = () => doc.querySelector('[data-code="DEMO"]').click();
      await until(() => typeof current.partFlowBack === 'function');
      go('library'); await until(() => doc.querySelector('[data-code="DEMO"]'));
      const qrInput = get('manual-qr-text');
      const typeQr = value => { qrInput.value = value; qrInput.dispatchEvent(new current.Event('input')); };
      get('add-code').click(); get('edit-code').value = 'MANUAL-DEMO'; get('manual-qr').click();
      assert.equal(qrInput.value, '');
      get('manual-qr-apply').click();
      assert.match(get('manual-qr-error').textContent, /请输入/);
      typeQr('料'.repeat(777)); get('manual-qr-apply').click();
      assert.match(get('manual-qr-error').textContent, /过长/);
      assert.equal(qrInput.getAttribute('aria-invalid'), 'true');
      const raw = '  a#料号+% &\r\n第二行  ';
      clipboard = raw; get('manual-qr-paste').click(); await until(() => qrInput.value.includes('第二行'));
      get('manual-qr-apply').click();
      assert.equal(get('manual-qr-dialog').open, false);
      assert.equal(get('edit-qr-text').textContent, raw);
      const preview = get('edit-preview').querySelector('img');
      assert.equal(new URL(preview.src).searchParams.get('text'), raw);
      assert.equal(get('save-code').disabled, true);
      preview.dispatchEvent(new current.Event('load'));
      get('save-code').click(); await until(() => doc.querySelector('[data-code="MANUAL-DEMO"]'));
      openLegacy();
      assert.equal(get('edit-preview').querySelector('img').src, 'blob:test-fixture');
      get('pick-image').click(); // Cancelled system picker.
      assert.equal(get('edit-preview').querySelector('img').src, 'blob:test-fixture');
      get('reuse-image').click(); // Decode fails.
      await until(() => !get('save-code').disabled);
      assert.match(get('edit-error').textContent, /没有识别/);
      assert.equal(get('edit-preview').querySelector('img').src, 'blob:test-fixture');
      qrResult = example;
      get('reuse-image').click();
      await until(() => get('edit-qr-text').textContent === example);
      assert.equal(get('save-code').disabled, true);
      get('edit-preview').querySelector('img').dispatchEvent(new current.Event('error'));
      assert.equal(get('save-code').disabled, true, 'an unrenderable preview must not replace a legacy image');
      get('edit-close').click(); // Previewing a new QR does not alter the legacy record.
      openLegacy();
      assert.equal(get('edit-preview').querySelector('img').src, 'blob:test-fixture');
      get('edit-close').click();
      go('settings'); get('export').click();
      await until(() => exportText.endsWith(']}'));
      assert.match(JSON.parse(exportText).catalog.find(i => i.code === 'DEMO').image, /^data:image\/png;base64,/);
      go('library'); openLegacy(); get('reuse-image').click();
      await until(() => get('edit-qr-text').textContent === example);
      get('edit-preview').querySelector('img').dispatchEvent(new current.Event('load'));
      get('save-code').click(); await until(() => !get('edit-dialog').open);
      go('settings'); get('export').click(); await until(() => exportText.endsWith(']}'));
      const backup = JSON.parse(exportText);
      assert.equal(backup.format, 'partflow.catalog/3');
      assert.deepEqual(backup.catalog.find(i => i.code === 'DEMO'), {code: 'DEMO', note: '', aliases: ['DEMO-FULL'], qrText: example});
      assert.equal(backup.catalog.find(i => i.code === 'MANUAL-DEMO').qrText, raw, 'pasted text is stored verbatim');
      assert.equal(exportText.includes('base64'), false);
      go('queue');
      const list = 'SORTQR/1\nRANGE 1-2\nDEMO-FULL | 2 | 2,1';
      const newDraft = 'SORTQR/1\nRANGE 2-2\nDEMO-FULL | 1 | 2';
      const writeDraft = text => { get('draft').value = text; get('draft').dispatchEvent(new current.Event('input')); };
      const savedJob = () => JSON.parse(current.localStorage.getItem('partflow-job'));
      const savedProgress = () => { const {text, cursor} = savedJob(); return {text, cursor}; };
      const scanQr = () => get('scan-content').querySelector('img');
      const scanText = () => new URL(scanQr().src).searchParams.get('text');
      const serial = s => example.replace('000001#V', `${s}#V`);
      writeDraft(list); get('validate').click();
      await until(() => get('active-job').textContent.includes('已配齐'));
      assert.equal(get('boost').checked, true);
      assert.equal(get('auto-serial').checked, true);
      clickText(get('active-job'), '开始扫码');
      assert.match(get('confirm-title').textContent, /允许自动编号/);
      get('confirm-dialog').close('ok');
      await until(() => !get('page-scan').hidden);
      assert.deepEqual(displayState, [true, true]);
      assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '1');
      assert.equal(get('advance').disabled, true);
      const qr = get('scan-content').querySelector('img');
      assert.equal(new URL(qr.src).searchParams.get('text'), example);
      qr.dispatchEvent(new fresh.window.Event('load'));
      get('advance').click();
      assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '2');
      assert.equal(scanText(), serial('000003'));
      assert.equal(savedJob().cursor, 1);
      assert.deepEqual(displayState, [true, true]);
      assert.equal(current.partFlowBack(), true);
      assert.equal(get('page-queue').hidden, false);
      assert.deepEqual(displayState, [false, true]);
      assert.equal(get('queue-resume').hidden, false);
      go('library'); openLegacy();
      assert.equal(get('edit-qr-text').textContent, example, 'a displayed but unconfirmed number is not saved as the latest QR');
      get('edit-close').click(); go('queue');
      get('clear-draft').click();
      assert.deepEqual(savedProgress(), {text: list, cursor: 1}, 'clearing draft retains an unfinished job');
      get('undo-draft').click(); get('validate').click();
      assert.equal(savedJob().cursor, 1, 'validating the same sequence preserves unfinished progress');
      writeDraft(newDraft); get('validate').click();
      assert.equal(get('confirm-dialog').open, true);
      get('confirm-dialog').close('cancel');
      assert.deepEqual(savedProgress(), {text: list, cursor: 1}, 'cancel retains unfinished progress');
      get('queue-resume').click();
      assert.equal(scanText(), serial('000003'), 'reopening the same slot preserves its assigned QR');
      scanQr().dispatchEvent(new current.Event('load'));
      await new Promise(resolve => setTimeout(resolve, 400));
      get('advance').click();
      assert.deepEqual(savedProgress(), {text: list, cursor: 2});
      assert.deepEqual(displayState, [false, true], 'finishing releases brightness before exiting scan');
      clickText(get('scan-content'), '录入下一单');
      assert.equal(get('draft').value, newDraft, 'next-list shortcut keeps a new draft prepared earlier');
      assert.equal(doc.activeElement, get('paste'));
      assert.equal(get('validate-label').textContent, '校验新清单');
      writeDraft(list);
      clickText(get('active-job'), '录入下一单');
      assert.equal(get('draft').value, '', 'next list clears the completed list text only');
      assert.equal(savedJob().cursor, 2, 'completed record remains until validating');
      get('undo-draft').click(); get('validate').click();
      assert.deepEqual(savedProgress(), {text: list, cursor: 0}, 'identical list after completion starts a new scan');
      assert.equal(get('confirm-dialog').open, false);
      go('library'); openLegacy();
      assert.equal(get('edit-qr-text').textContent, serial('000003'), 'the catalog uses the last confirmed QR');
      get('edit-close').click();
      go('settings'); get('boost').click(); get('export').click();
      const scannedBackup = JSON.parse(exportText);
      assert.equal(scannedBackup.catalog.find(i => i.code === 'DEMO').qrText, serial('000003'));
      assert.ok(Object.keys(scannedBackup.serials || {}).length, 'the backup carries local serial counters');
      assert.ok(Object.keys(JSON.parse(current.localStorage.getItem('partflow-serials')).batches).length,
        'serial counters persist independently of the active list');
      go('queue'); clickText(get('active-job'), '开始扫码');
      assert.equal(scanText(), serial('000002'), 'a new list continues the previous batch without skipping the swapped number');
      assert.deepEqual(displayState, [true, false], 'opting out still enters scan mode');
      scanQr().dispatchEvent(new current.Event('error'));
      assert.deepEqual(displayState, [false, false], 'an unreadable code releases the display override');
      current.partFlowBack(); clickText(get('active-job'), '开始扫码');
      scanQr().dispatchEvent(new current.Event('load'));
      await new Promise(resolve => setTimeout(resolve, 400)); get('advance').click();
      assert.equal(savedJob().cursor, 1);
      current.partFlowBack(); go('library'); openLegacy();
      assert.equal(get('edit-qr-text').textContent, serial('000002'), 'latest QR means the last one confirmed, not the highest number');
      const newDateQr = serial('000002').replace('260101', '260102');
      get('manual-qr').click(); assert.equal(qrInput.value, serial('000002'));
      typeQr('unapplied draft'); assert.equal(current.partFlowBack(), true);
      assert.equal(get('edit-dialog').open, true);
      assert.equal(get('edit-qr-text').textContent, serial('000002'));
      get('manual-qr').click(); assert.equal(qrInput.value, serial('000002'));
      typeQr(newDateQr); get('manual-qr-apply').click();
      assert.equal(get('edit-qr-text').textContent, newDateQr);
      get('edit-preview').querySelector('img').dispatchEvent(new current.Event('load'));
      get('save-code').click(); await until(() => !get('edit-dialog').open);
      assert.equal(savedJob().cursor, 1, 'a new date for the same part and vendor retains progress');
      go('queue'); get('queue-resume').click();
      assert.equal(scanText(), newDateQr, 'the pending slot starts at the new date and source serial');
      get('undo').click(); get('confirm-dialog').close('ok');
      await until(() => scanText() === serial('000002'));
      scanQr().dispatchEvent(new current.Event('load'));
      await new Promise(resolve => setTimeout(resolve, 400)); get('advance').click();
      assert.equal(scanText(), newDateQr);
      scanQr().dispatchEvent(new current.Event('load'));
      await new Promise(resolve => setTimeout(resolve, 400)); get('advance').click();
      clickText(get('scan-content'), '录入下一单');
      writeDraft(list); get('validate').click();
      go('settings'); get('auto-serial').click();
      go('queue'); clickText(get('active-job'), '开始扫码');
      assert.equal(scanText(), newDateQr, 'disabled numbering uses the saved QR without allocating');
      assert.deepEqual(savedJob().serials.assigned, {});
      current.partFlowBack(); go('library'); get('batch-toggle').click();
      assert.equal(get('batch-tools').hidden, false);
      const fog = get('catalog-filters').querySelector('[data-scope="雾灯"]');
      fog.click(); get('batch-select-visible').click();
      assert.match(get('batch-count').textContent, /已选 20 条/);
      fog.click(); get('batch-delete').click(); assert.match(get('confirm-title').textContent, /删除选中的 20/);
      get('confirm-dialog').close('cancel'); await until(() => !get('batch-delete').disabled);
      get('batch-delete').click(); get('confirm-dialog').close('ok');
      await until(() => !doc.querySelector('[data-code="3261"]'));
      get('batch-add').click(); get('batch-text').value = 'BATCH-NEW | 新料 | batch-label';
      get('batch-apply').click(); await until(() => get('confirm-dialog').open);
      get('confirm-dialog').close('ok'); await until(() => doc.querySelector('[data-code="BATCH-NEW"]'));
      get('batch-clear').click(); assert.match(get('confirm-title').textContent, /清空整个料号库/);
      get('confirm-dialog').close('ok'); await until(() => doc.querySelectorAll('.catalog-row').length === 0);
      const emptyDb = await new Promise((resolve, reject) => {
        const req = idb.open('partflow-local', 4); req.onsuccess = () => resolve(req.result); req.onerror = reject;
      });
      await new Promise((resolve, reject) => {
        const req = emptyDb.transaction('catalog', 'readonly').objectStore('catalog').count();
        req.onsuccess = () => { assert.equal(req.result, 0); resolve(); }; req.onerror = reject;
      });
      emptyDb.close();
      get('batch-restore').click(); get('confirm-dialog').close('ok');
      await until(() => get('catalog-count').textContent === '显示 100 条 · 100 条已配码');
      assert.equal(current.partFlowBack(), true);
      assert.equal(get('batch-tools').hidden, true);
      assert.equal(doc.querySelectorAll('.badge-template').length, 82);
    } finally { fresh.window.close(); }
    assert.deepEqual(errors, []);
  } finally { w.close(); await new Promise(resolve => server.close(resolve)); }
});

test('batch and manual production-date updates keep every other label field', async () => {
  const idb = new IDBFactory();
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/qr.svg') { res.writeHead(200, {'Content-Type': 'image/svg+xml'}).end('<svg xmlns="http://www.w3.org/2000/svg"/>'); return; }
    const ext = path.slice(path.lastIndexOf('.'));
    const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'}[ext];
    if (!mime) { res.writeHead(404).end(); return; }
    try {
      const buf = await readFile(join(__dirname, '../src/assets', path));
      res.writeHead(200, {'Content-Type': `${mime}; charset=utf-8`}).end(buf);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const errors = [];
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(e));
  const dom = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
    resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.assign(w, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
      w.PartFlowAndroid = {copy() {}, paste: () => '', setDark() {}, scanMode() {}};
      mockDialog(w);
      w.URL.createObjectURL = () => 'blob:test-fixture'; w.URL.revokeObjectURL = () => {};
    }
  });
  const {window: w} = dom;
  const d = w.document, byId = id => d.getElementById(id);
  const nav = id => d.querySelector(`.nav-btn[data-page="${id}"]`).click();
  const rows = () => [...d.querySelectorAll('.catalog-row')];
  const dbEntry = code => new Promise((resolve, reject) => {
    const req = idb.open('partflow-local', 4);
    req.onsuccess = () => {
      const get = req.result.transaction('catalog', 'readonly').objectStore('catalog').get(code);
      get.onsuccess = () => { req.result.close(); resolve(get.result); };
      get.onerror = () => { req.result.close(); reject(get.error); };
    };
    req.onerror = () => reject(req.error);
  });
  try {
    await until(() => typeof w.partFlowBack === 'function' && w.SortQR);
    nav('library'); await until(() => rows().length === 100);
    const before = await dbEntry('3261');

    byId('date-all').click();
    assert.equal(byId('date-dialog').open, true);
    assert.match(byId('date-help').textContent, /100 条料号/);
    byId('date-threshold').querySelector('[data-threshold="all"]').click();
    assert.match(byId('date-count').textContent, /将更新 100 条/);
    const previews = [...byId('date-preview').querySelectorAll('.date-new')].map(node => node.textContent);
    assert.equal(previews.length, 100);
    assert.ok(new Set(previews).size > 20, 'batch dates must be spread, not collapsed into one day');
    byId('date-reroll').click();
    byId('date-apply').click();
    await until(() => !byId('date-dialog').open);
    const after = await dbEntry('3261');
    assert.notEqual(after.qrText, before.qrText);
    assert.equal(after.qrText.split('#T')[0], before.qrText.split('#T')[0]);
    assert.equal(after.qrText.split('#V')[1], before.qrText.split('#V')[1]);
    assert.equal(w.SortQR.qrDate(after.qrText).part, w.SortQR.qrDate(before.qrText).part);
    assert.equal(after.qrText.slice(-12), before.qrText.slice(-12), 'the six-digit serial is untouched');
    assert.ok(rows().find(row => row.dataset.code === '3261').textContent.includes('生产 '));

    byId('batch-toggle').click();
    rows().find(row => row.dataset.code === '3262').querySelector('.batch-check').click();
    byId('batch-dates').click();
    assert.equal(byId('date-dialog').open, true);
    assert.match(byId('date-help').textContent, /选中的 1 条/);
    byId('date-threshold').querySelector('[data-threshold="all"]').click();
    byId('date-window').querySelector('[data-window="7"]').click();
    assert.match(byId('date-count').textContent, /将更新 1 条/);
    byId('date-apply').click();
    await until(() => !byId('date-dialog').open);
    assert.notEqual((await dbEntry('3262')).qrText, (await dbEntry('3261')).qrText);

    byId('batch-toggle').click();
    rows().find(row => row.dataset.code === '9493G79').click();
    assert.equal(byId('edit-dialog').open, true);
    const oldText = byId('edit-qr-text').textContent;
    byId('edit-date').click();
    assert.equal(byId('date-dialog').open, true);
    const iso = w.SortQR.shiftIso(w.SortQR.todayIso(), -5);
    byId('date-value').value = iso;
    byId('date-value').dispatchEvent(new w.Event('input'));
    assert.match(byId('date-manual-preview').textContent, new RegExp(iso));
    byId('date-apply').click();
    await until(() => !byId('date-dialog').open);
    assert.equal(byId('edit-qr-text').textContent, w.SortQR.withQrDate(oldText, iso));
    byId('edit-preview').querySelector('img')?.dispatchEvent(new w.Event('load'));
    byId('save-code').click();
    await until(() => !byId('edit-dialog').open);
    assert.equal((await dbEntry('9493G79')).qrText, w.SortQR.withQrDate(oldText, iso));
    assert.deepEqual(errors, []);
  } finally {
    dom.window.close(); server.close();
  }
});

test('scan locator sheet jumps forward with consent, backward without, and validates numbers', async () => {
  const idb = new IDBFactory();
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/qr.svg') { res.writeHead(200, {'Content-Type': 'image/svg+xml'}).end('<svg xmlns="http://www.w3.org/2000/svg"/>'); return; }
    const ext = path.slice(path.lastIndexOf('.'));
    const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'}[ext];
    if (!mime) { res.writeHead(404).end(); return; }
    try {
      const buf = await readFile(join(__dirname, '../src/assets', path));
      res.writeHead(200, {'Content-Type': `${mime}; charset=utf-8`}).end(buf);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const errors = [];
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(e));
  let dom;
  try {
    dom = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
      resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(w) {
        Object.assign(w, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
        w.PartFlowAndroid = {copy() {}, paste: () => '', setDark() {}, scanMode() {}};
        mockDialog(w);
        w.URL.createObjectURL = () => 'blob:test-fixture'; w.URL.revokeObjectURL = () => {};
      }
    });
    const w = dom.window, doc = w.document;
    const get = id => doc.getElementById(id);
    const clickText = (node, text) => [...node.querySelectorAll('button')].find(btn => btn.textContent === text).click();
    const savedJob = () => JSON.parse(w.localStorage.getItem('partflow-job'));
    await until(() => typeof w.partFlowBack === 'function' && w.SortQR);
    const list = `SORTQR/1\nRANGE 1-12\n6608763005BD7 | 12 | ${Array.from({length: 12}, (_, i) => i + 1).join(',')}`;
    get('draft').value = list; get('draft').dispatchEvent(new w.Event('input')); get('validate').click();
    await until(() => get('active-job').textContent.includes('已配齐'));
    clickText(get('active-job'), '开始扫码');
    get('confirm-dialog').close('ok');
    await until(() => !get('page-scan').hidden);
    const scanQr = () => get('scan-content').querySelector('img');
    assert.equal(get('scan-content').querySelector('.scan-progress').max, 12);
    assert.ok(get('scan-content').querySelector('.jump-open'), 'scan page exposes the locator');
    scanQr().dispatchEvent(new w.Event('load'));
    get('advance').click();
    assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '2');

    get('scan-content').querySelector('.jump-open').click();
    assert.equal(get('jump-dialog').open, true);
    assert.match(get('jump-help').textContent, /整单 12 件，当前第 2 件/);
    const cells = () => [...get('jump-grid').querySelectorAll('.jump-cell')];
    assert.equal(cells().length, 12);
    assert.equal(cells()[0].className, 'jump-cell is-done');
    assert.equal(cells()[1].className, 'jump-cell is-current');
    assert.equal(cells()[2].className, 'jump-cell is-next');
    assert.equal(cells()[1].getAttribute('aria-current'), 'step');
    assert.match(cells()[8].getAttribute('aria-label'), /第 9 件，地址 9，料号 3005BD7，未扫/);
    assert.equal(cells()[1].tabIndex, 0);
    assert.equal(cells()[2].tabIndex, -1);

    cells()[8].click();
    assert.equal(get('confirm-dialog').open, true);
    assert.match(get('confirm-message').textContent, /第 2 至 8 件会记为已确认/);
    get('confirm-dialog').close('cancel');
    assert.equal(get('jump-dialog').open, true, 'cancelling the skip keeps the locator open');
    await until(() => cells()[8].tabIndex === -1);
    assert.equal(savedJob().cursor, 1, 'cancelled skip keeps the position');

    cells()[8].click();
    get('confirm-dialog').close('ok');
    await until(() => !get('jump-dialog').open);
    assert.equal(savedJob().cursor, 8);
    assert.equal(savedJob().serials.confirmedThrough, 8);
    assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '9');
    assert.equal(get('scan-content').querySelector('.scan-progress').value, 8);

    get('scan-content').querySelector('.jump-open').click();
    get('jump-input').value = '3';
    get('jump-form').dispatchEvent(new w.Event('submit', {cancelable: true}));
    await until(() => !get('jump-dialog').open);
    assert.equal(get('confirm-dialog').open, false, 'jumping backward asks nothing');
    assert.equal(savedJob().cursor, 2);
    assert.equal(get('scan-content').querySelector('.scan-slot').textContent, '3');

    get('scan-content').querySelector('.jump-open').click();
    get('jump-input').value = '99';
    get('jump-form').dispatchEvent(new w.Event('submit', {cancelable: true}));
    assert.equal(get('jump-input').getAttribute('aria-invalid'), 'true');
    assert.equal(get('jump-input-hint').hidden, false);
    assert.match(get('jump-input-hint').textContent, /请输入 1–12 之间的序号/);
    assert.equal(get('jump-dialog').open, true);
    get('jump-input').value = '10'; get('jump-input').dispatchEvent(new w.Event('input'));
    assert.equal(get('jump-input-hint').hidden, true);
    get('jump-form').dispatchEvent(new w.Event('submit', {cancelable: true}));
    get('confirm-dialog').close('ok');
    await until(() => get('scan-content').querySelector('.scan-slot').textContent === '10');
    assert.equal(savedJob().cursor, 9);

    get('scan-content').querySelector('.jump-open').click();
    const items = cells();
    items[0].focus();
    items[0].dispatchEvent(new w.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true, cancelable: true}));
    assert.equal(doc.activeElement, items[1], 'arrow keys rove between day cells');
    assert.equal(items[1].tabIndex, 0);
    items[1].dispatchEvent(new w.KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true, cancelable: true}));
    assert.equal(doc.activeElement, items[0]);
    assert.equal(w.partFlowBack(), true);
    assert.equal(get('jump-dialog').open, false, 'back closes the locator first');
    assert.equal(w.partFlowBack(), true);
    assert.equal(get('page-queue').hidden, false);
    assert.deepEqual(errors, []);
  } finally {
    dom?.window.close(); await new Promise(resolve => server.close(resolve));
  }
});

test('appearance settings apply instantly, persist, and survive a restart', async () => {
  const idb = new IDBFactory();
  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/qr.svg') { res.writeHead(200, {'Content-Type': 'image/svg+xml'}).end('<svg xmlns="http://www.w3.org/2000/svg"/>'); return; }
    const ext = path.slice(path.lastIndexOf('.'));
    const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'}[ext];
    if (!mime) { res.writeHead(404).end(); return; }
    try {
      const buf = await readFile(join(__dirname, '../src/assets', path));
      res.writeHead(200, {'Content-Type': `${mime}; charset=utf-8`}).end(buf);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const errors = [];
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(e));
  let dom;
  const open = async stored => {
    const screen = [];
    const page = await JSDOM.fromURL(`http://127.0.0.1:${server.address().port}/index.html`, {
      resources: 'usable', runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(w) {
        Object.assign(w, {indexedDB: idb, scrollTo() {}, matchMedia: () => ({matches: false, addEventListener() {}})});
        if (stored) w.localStorage.setItem('partflow-preferences', JSON.stringify(stored));
        w.PartFlowAndroid = {copy() {}, paste: () => '', setDark(...args) { screen.push(args); }, scanMode() {}};
        mockDialog(w);
        w.URL.createObjectURL = () => 'blob:test-fixture'; w.URL.revokeObjectURL = () => {};
      }
    });
    await until(() => typeof page.window.partFlowBack === 'function' && page.window.SortQR);
    return {page, screen};
  };
  try {
    const {page, screen} = await open({boost: false, themeMode: 'system'});
    const w = page.window, doc = w.document, root = doc.documentElement;
    const get = id => doc.getElementById(id);
    const clickText = (node, text) => [...node.querySelectorAll('button')].find(btn => btn.textContent === text).click();
    const pressed = id => [...get(id).querySelectorAll('button')].map(b => b.getAttribute('aria-pressed')).join();
    assert.equal(root.dataset.theme, 'light');
    assert.equal(root.dataset.palette, 'olive');
    assert.equal(root.dataset.textsize, 'standard');
    assert.equal(pressed('theme-mode'), 'true,false,false');
    assert.equal(pressed('theme-textsize'), 'true,false');
    assert.deepEqual(screen.at(-1), [false, w.PartFlowTokens.palettes.olive.light.paper]);

    doc.querySelector('.nav-btn[data-page="settings"]').click();
    assert.equal(get('page-settings').hidden, false);
    clickText(get('theme-mode'), '深色');
    assert.equal(root.dataset.theme, 'dark');
    assert.equal(pressed('theme-mode'), 'false,false,true');
    assert.deepEqual(JSON.parse(w.localStorage.getItem('partflow-preferences')), {boost: false, themeMode: 'dark'});
    assert.deepEqual(screen.at(-1), [true, w.PartFlowTokens.palettes.olive.dark.paper]);

    const mist = get('theme-palette').querySelector('input[value="mist"]');
    mist.checked = true; mist.dispatchEvent(new w.Event('change', {bubbles: true}));
    assert.equal(root.dataset.palette, 'mist');
    assert.equal(JSON.parse(w.localStorage.getItem('partflow-preferences')).theme, 'mist');
    assert.deepEqual(screen.at(-1), [true, w.PartFlowTokens.palettes.mist.dark.paper], 'the native window follows the themed paper color');
    assert.equal(get('theme-palette').querySelectorAll('input:checked').length, 1);
    assert.equal(get('theme-palette').querySelector('input:checked').value, 'mist');

    clickText(get('theme-textsize'), '大');
    assert.equal(root.dataset.textsize, 'large');
    assert.equal(pressed('theme-textsize'), 'false,true');
    assert.equal(JSON.parse(w.localStorage.getItem('partflow-preferences')).textSize, 'large');
    assert.deepEqual(errors, []);
    w.close();

    const restarted = await open({boost: false, themeMode: 'dark', theme: 'mist', textSize: 'large'});
    const root2 = restarted.page.window.document.documentElement;
    assert.equal(root2.dataset.theme, 'dark');
    assert.equal(root2.dataset.palette, 'mist');
    assert.equal(root2.dataset.textsize, 'large');
    assert.equal(restarted.page.window.document.querySelector('#theme-palette input:checked').value, 'mist');
    assert.equal(restarted.page.window.document.querySelector('#theme-mode [data-mode="dark"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(restarted.screen.at(-1), [true, restarted.page.window.PartFlowTokens.palettes.mist.dark.paper]);
    assert.deepEqual(errors, []);
    restarted.page.window.close();

    const bogus = await open({themeMode: 'bogus', theme: 'neon', textSize: 'huge'});
    assert.equal(bogus.page.window.document.documentElement.dataset.theme, 'light');
    assert.equal(bogus.page.window.document.documentElement.dataset.palette, 'olive');
    assert.equal(bogus.page.window.document.documentElement.dataset.textsize, 'standard');
    assert.equal(bogus.page.window.document.querySelector('#theme-mode [data-mode="system"]').getAttribute('aria-pressed'), 'true');
    bogus.page.window.close();
    assert.deepEqual(errors, []);
  } finally {
    dom?.window.close(); await new Promise(resolve => server.close(resolve));
  }
});
