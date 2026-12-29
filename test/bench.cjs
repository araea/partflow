// Reproducible Chromium performance benchmark. --baseline writes docs/evidence/baseline.json,
// --optimized writes docs/evidence/bench.json. Same fixed 3000-entry workload for both.
const path = require('node:path');
const fs = require('node:fs');
const { launch, startServer } = require('./chromium.cjs');

const ROOT = path.join(__dirname, '..', 'src', 'assets');
const OUT = path.join(__dirname, '..', 'docs', 'evidence');

async function until(cdp, expr, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await cdp.eval(expr)) return true;
    await new Promise(r => setTimeout(r, 50));
  }
  throw new Error('Timeout waiting for ' + expr);
}

async function measure(cdp, action, repeat = 25) {
  return cdp.eval(`(() => {
    const fn = (${action});
    const t0 = performance.now();
    for (let i = 0; i < ${repeat}; i++) fn();
    return (performance.now() - t0) / ${repeat};
  })()`);
}
const click = sel => `() => document.querySelector(${JSON.stringify(sel)}).click()`;

async function seedLargeCatalog(cdp) {
  const added = await cdp.eval(`(async () => {
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('partflow-local');
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
    const existing = await new Promise((resolve, reject) => {
      const req = db.transaction('catalog').objectStore('catalog').getAllKeys();
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
    const keys = new Set(existing);
    const t = db.transaction('catalog', 'readwrite');
    const store = t.objectStore('catalog');
    const notes = ['雾灯', '物产', '乔路铭'];
    let count = 0;
    for (let i = 0; existing.length + count < 3000; i++) {
      const code = 'B' + String(100000 + i).padStart(6, '0');
      if (keys.has(code)) continue;
      keys.add(code); count++;
      store.add({code, note: notes[i % 3], aliases: [], qrText: '660850' + code + '#T261128000042#V576075#'});
    }
    await new Promise((resolve, reject) => { t.oncomplete = resolve; t.onerror = () => reject(t.error); });
    db.close();
    return count;
  })()`);
  return added;
}

async function run(mode, root = ROOT) {
  const server = await startServer(root);
  const port = server.address().port;
  const browser = await launch();
  const { cdp } = browser;
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.navigate(`http://127.0.0.1:${port}/index.html`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await until(cdp, `document.getElementById('catalog-count')?.textContent.includes('条已配码')`);
  const seeded = await seedLargeCatalog(cdp);
  await cdp.navigate(`http://127.0.0.1:${port}/index.html`);
  await until(cdp, `!document.getElementById('add-code').disabled`);

  // Sample 7 runs each, report median + p95.
  const sample = async fn => {
    const values = [];
    for (let i = 0; i < 7; i++) values.push(await fn());
    values.sort((a, b) => a - b);
    return { median: +values[3].toFixed(2), p95: +values[6].toFixed(2), min: +values[0].toFixed(2), runs: values.map(v => +v.toFixed(2)) };
  };

  // Full render cycle: queue -> library -> queue, measuring both page renders.
  const fullRender = await sample(() => measure(cdp, `() => {
    document.querySelector('.nav-btn[data-page="queue"]').click();
    document.querySelector('.nav-btn[data-page="library"]').click();
  }`));

  // Catalog filter: 3000-entry NFKC normalization + full DOM rebuild.
  const searchFilter = await sample(async () => {
    await cdp.eval(click('.nav-btn[data-page="queue"]'));
    await cdp.eval(click('.nav-btn[data-page="library"]'));
    return measure(cdp, `() => {
      const input = document.getElementById('search');
      input.value = '300';
      input.dispatchEvent(new Event('input', {bubbles: true}));
    }`, 200);
  });

  // Catalog re-render via filter chip toggle (identical data, no query).
  const chipToggle = await sample(() => measure(cdp, `() => document.getElementById('catalog-filters').querySelector('[data-scope="雾灯"]').click()`, 200));
  await cdp.eval(click('.nav-btn[data-page="queue"]'));
  await cdp.eval(click('.nav-btn[data-page="library"]'));

  // Scan workflow latency.
  await cdp.eval(click('#sample'));
  const validateScan = await measure(cdp, click('#validate'));
  const scanStart = await measure(cdp, `() => {
    const btn = [...document.querySelectorAll('#active-job button')].find(b => /开始扫码/.test(b.textContent));
    btn?.click();
  }`);

  const domNodes = await cdp.eval(`document.querySelectorAll('*').length`);
  const catalogRows = await cdp.eval(`document.querySelectorAll('.catalog-row').length`);
  const catalogImages = await cdp.eval(`document.querySelectorAll('.catalog-thumb img').length`);

  const result = {
    mode, date: new Date().toISOString(), catalogEntries: 3000, seeded,
    viewport: { width: 412, height: 915, dpr: 2 },
    metrics: { fullRender, searchFilter, chipToggle, validateScan, scanStart },
    dom: { nodes: domNodes, catalogRows, catalogImages }
  };
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, mode === 'baseline' ? 'baseline.json' : 'bench.json');
  fs.writeFileSync(file, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
  server.close();
}

const rootArg = process.argv.indexOf('--root');
const root = rootArg >= 0 ? path.resolve(process.argv[rootArg + 1]) : ROOT;
run(process.argv.includes('--baseline') ? 'baseline' : 'optimized', root).catch(e => { console.error(e); process.exit(1); });
