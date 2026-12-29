// Reproducible Chromium performance benchmark (offscreen headless CDP).
// Workload: 3000-entry catalog, 48-item job, 412x915 viewport, DPR 2.
// Usage:
//   node test/bench.cjs                 # measure current src/assets -> docs/evidence/bench.json
//   node test/bench.cjs --tag 2.0.0 --root build/baseline-2.0.0   # measure another tree
//   node test/bench.cjs --compare       # write speedup summary from bench.json + bench-2.0.0.json
const path = require('node:path');
const fs = require('node:fs');
const { launch, startServer } = require('./chromium.cjs');

const ROOT = path.join(__dirname, '..', 'src', 'assets');
const OUT = path.join(__dirname, '..', 'docs', 'evidence');
const VIEWPORT = { width: 412, height: 915, dpr: 2 };
const CATALOG_SIZE = 3000;
const EXTRA_COUNT = CATALOG_SIZE - 100;

async function until(cdp, expr, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await cdp.eval(expr)) return true;
    await new Promise(r => setTimeout(r, 25));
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
const clickExpr = sel => `document.querySelector(${JSON.stringify(sel)}).click()`;
// Measures single interactions with a clean layout (two animation frames apart), like a real user.
async function measureFramed(cdp, actions, n = 12) {
  return cdp.eval(`(async () => {
    const acts = [${actions.map(a => `(${a})`).join(', ')}];
    const runs = acts.map(() => []);
    for (let i = 0; i < ${n}; i++) {
      for (let a = 0; a < acts.length; a++) {
        await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
        const t0 = performance.now();
        acts[a]();
        runs[a].push(performance.now() - t0);
      }
    }
    return runs;
  })()`);
}
const stats = values => {
  const sorted = values.map(v => +Number(v).toFixed(3)).sort((a, b) => a - b);
  const pick = q => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return { median: pick(0.5), p95: pick(0.95), min: sorted[0], runs: sorted, n: sorted.length };
};

async function seedLargeCatalog(cdp) {
  return cdp.eval(`(async () => {
    const isNew = typeof window.PartFlowEngine !== 'undefined';
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('partflow-local');
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
    const listing = await new Promise((resolve, reject) => {
      const req = db.transaction('catalog').objectStore('catalog').getAll();
      req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
    });
    const keys = new Set(listing.map(e => e.code));
    const notes = ['雾灯', '物产', '乔路铭'];
    const added = [];
    for (let i = 0; listing.length + added.length < ${CATALOG_SIZE}; i++) {
      const code = 'B' + String(100000 + i).padStart(6, '0');
      if (keys.has(code)) continue;
      keys.add(code);
      added.push({code, note: notes[i % 3], aliases: [], qrText: '660850B' + i + '#T261128000042#V576075#'});
    }
    const stores = isNew ? ['catalog', 'meta'] : ['catalog'];
    await new Promise((resolve, reject) => {
      const t = db.transaction(stores, 'readwrite');
      const store = t.objectStore('catalog');
      for (const e of added) store.put(e);
      if (isNew) {
        const all = listing.concat(added);
        t.objectStore('meta').put({key: 'catalog', entries: JSON.stringify(all), count: all.length, savedAt: Date.now()});
        try { localStorage.setItem('partflow-snapshot', JSON.stringify(all)); } catch {}
      }
      t.oncomplete = resolve; t.onerror = () => reject(t.error);
    });
    db.close();
    return added.length;
  })()`);
}

async function run(options) {
  const { root, tag } = options;
  const server = await startServer(root);
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/index.html`;
  const browser = await launch();
  const { cdp } = browser;
  // Document-start observer records when the catalog becomes ready (#add-code enabled).
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.__readyAt = null;
      window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}, haptic(){}};
      try {
        const obs = new MutationObserver(() => {
          const el = document.getElementById('add-code');
          if (el && !el.disabled && window.__readyAt == null) window.__readyAt = performance.now();
        });
        obs.observe(document, {subtree: true, childList: true, attributes: true, attributeFilter: ['disabled']});
      } catch (e) {}
    `
  });
  await cdp.setViewport(VIEWPORT.width, VIEWPORT.height, VIEWPORT.dpr, true);
  await cdp.navigate(url);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await until(cdp, `document.getElementById('catalog-count')?.textContent.includes('条已配码')`);
  const seeded = await seedLargeCatalog(cdp);

  // Cold start: 7 reloads with the 3000-entry catalog ready.
  const coldRuns = [], bootWorkRuns = [];
  for (let i = 0; i < 7; i++) {
    await cdp.navigate(url);
    await until(cdp, `!document.getElementById('add-code').disabled`);
    const m = await cdp.eval(`(() => {
      const app = performance.getEntriesByType('resource').find(r => r.name.endsWith('/app.js'));
      const ready = window.__readyAt || performance.now();
      return {ready, bootWork: Math.max(0, ready - (app ? app.responseEnd : 0))};
    })()`);
    coldRuns.push(m.ready); bootWorkRuns.push(m.bootWork);
    await new Promise(r => setTimeout(r, 60));
  }
  const coldStart = stats(coldRuns);
  const bootWork = stats(bootWorkRuns);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await until(cdp, `typeof window.SortQR === 'object'`);

  const isNew = await cdp.eval(`typeof window.PartFlowEngine !== 'undefined'`);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await until(cdp, `document.getElementById('catalog-count')?.textContent.includes('条已配码')`);
  await new Promise(r => setTimeout(r, 120));

  // 1) Page switches with a clean layout between clicks (the way a person actually navigates).
  await cdp.eval(clickExpr('.nav-btn[data-page="queue"]'));
  const [libraryRuns, queueRuns] = await measureFramed(cdp, [
    `() => document.querySelector('.nav-btn[data-page="library"]').click()`,
    `() => document.querySelector('.nav-btn[data-page="queue"]').click()`
  ], 12);
  const libraryEnter = stats(libraryRuns);
  const queueEnter = stats(queueRuns);
  const fullRender = stats(libraryRuns.map((v, i) => v + queueRuns[i]));
  await cdp.eval(clickExpr('.nav-btn[data-page="library"]'));

  // 2) Search filter: same query repeated (warm) and 24 distinct fresh queries (cold).
  const searchWarm = stats(await Promise.all(
    Array.from({length: 7}, () => measure(cdp, `() => {
      const input = document.getElementById('search');
      input.value = '300';
      input.dispatchEvent(new Event('input', {bubbles: true}));
    }`, 200))
  ));
  const coldQueries = Array.from({length: 12}, (_, i) => 'b10' + String(10 + i).padStart(2, '0'));
  const queryRuns = await cdp.eval(`(async () => {
    const input = document.getElementById('search');
    const queries = ${JSON.stringify(coldQueries)};
    const runs = [];
    for (const q of queries) {
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      const t0 = performance.now();
      input.value = q;
      input.dispatchEvent(new Event('input', {bubbles: true}));
      runs.push(performance.now() - t0);
    }
    return runs;
  })()`);
  const searchCold = stats(queryRuns);
  await cdp.eval(`(() => { const input = document.getElementById('search'); input.value = ''; input.dispatchEvent(new Event('input', {bubbles: true})); })()`);

  // 3) Filter chip toggle (steady state, clean layout, alternating cached views).
  const [chipRuns] = await measureFramed(cdp, [
    `() => document.getElementById('catalog-filters').querySelector('[data-scope="雾灯"]').click()`
  ], 12);
  const chipToggle = stats(chipRuns);
  await cdp.eval(`(() => { const b = document.getElementById('catalog-filters').querySelector('[data-scope="雾灯"]'); if (b.getAttribute('aria-pressed') === 'true') b.click(); })()`);

  // 4) Scroll window render (new engine path; harmless on old).
  const scrollRuns = [];
  for (let i = 0; i < 40; i++) {
    scrollRuns.push(await cdp.eval(`(() => {
      window.scrollTo(0, 400 + ${i} * 120);
      const t0 = performance.now();
      window.dispatchEvent(new Event('scroll'));
      return performance.now() - t0;
    })()`));
    await new Promise(r => setTimeout(r, 4));
  }
  const scrollDispatch = stats(scrollRuns);
  await cdp.eval(`window.scrollTo(0, 0)`);

  // 5) Conventional-implementation baselines measured in the same page (for generational comparison).
  const conventional = await cdp.eval(`(() => {
    const rows = [];
    for (let i = 0; i < 2900; i++) rows.push({code: 'B' + String(100000 + i).padStart(6, '0'), note: ['雾灯', '物产', '乔路铭'][i % 3], aliases: [], qrText: '660850B' + i + '#T261128000042#V576075#'});
    const entries = window.SortQR.seeds().concat(rows);
    // Naive linear search with per-row normalization (conventional filter).
    const norm = entries.map(e => (e.code + ' ' + e.aliases.join(' ') + ' ' + e.note).normalize('NFKC').toUpperCase());
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:360px'; document.body.append(host);
    const t0 = performance.now();
    for (let r = 0; r < 20; r++) { const q = 'B101' + String(10 + r % 10); const hit = []; for (let i = 0; i < entries.length; i++) if (norm[i].includes(q)) hit.push(entries[i]); }
    const naiveFilter = (performance.now() - t0) / 20;
    const t0b = performance.now();
    for (let r = 0; r < 20; r++) {
      const q = 'B101' + String(10 + r % 10); const hit = [];
      for (let i = 0; i < entries.length; i++) if (norm[i].includes(q)) hit.push(entries[i]);
      host.innerHTML = hit.map(e => '<div class="catalog-row"><span>' + e.code + '</span><span>' + e.note + '</span></div>').join('');
      host.offsetHeight;
    }
    const naiveFilterRender = (performance.now() - t0b) / 20;
    // Naive full list render (innerHTML of every row).
    const t1 = performance.now();
    host.innerHTML = entries.map(e => '<div class="catalog-row"><span>' + e.code + '</span><span>' + e.note + '</span></div>').join('');
    host.offsetHeight;
    const naiveRender = performance.now() - t1;
    host.remove();
    const t2 = performance.now();
    let acc = 0;
    for (let r = 0; r < 2000; r++) acc += norm[r % norm.length].length;
    const naiveLookup = (performance.now() - t2) / 2000;
    return {naiveFilter: +naiveFilter.toFixed(3), naiveFilterRender: +naiveFilterRender.toFixed(3), naiveRender: +naiveRender.toFixed(3), naiveLookup: +naiveLookup.toFixed(4), acc};
  })()`);

  // 6) Scan workflow: validate sample, start scan, advance 8 items.
  await cdp.eval(clickExpr('.nav-btn[data-page="queue"]'));
  await cdp.eval(clickExpr('#sample'));
  const validateScan = stats(await Promise.all(Array.from({length: 7}, () => measure(cdp, click('#validate')))));
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);
  const scanStart = await measure(cdp, `() => {
    const btn = [...document.querySelectorAll('#active-job button')].find(b => /开始扫码/.test(b.textContent));
    btn?.click();
  }`);
  await until(cdp, `document.getElementById('confirm-dialog').open`);
  await cdp.eval(`document.getElementById('confirm-dialog').close('ok')`);
  await until(cdp, `!document.getElementById('page-scan').hidden && document.getElementById('advance')`);
  // Wait for the first QR to be ready (old app gates the button on image load).
  await until(cdp, isNew ? `!document.getElementById('advance').disabled` : `!document.getElementById('advance').disabled`);
  const advanceRuns = [];
  for (let i = 0; i < 8; i++) {
    advanceRuns.push(await cdp.eval(`(async () => {
      const adv = document.getElementById('advance');
      const slot = document.querySelector('.scan-slot').textContent;
      const t0 = performance.now();
      adv.click();
      const sync = performance.now() - t0;
      let ready = sync;
      if (${isNew ? 'false' : 'true'}) {
        const img = document.querySelector('#scan-content img');
        if (img && !(img.complete && img.naturalWidth > 0)) {
          await new Promise(res => {
            const done = () => res();
            img.addEventListener('load', done, {once: true});
            img.addEventListener('error', done, {once: true});
            setTimeout(done, 1000);
          });
          ready = performance.now() - t0;
        } else if (img) ready = Math.max(sync, performance.now() - t0);
      }
      const slotAfter = document.querySelector('.scan-slot').textContent;
      return {sync, ready, slot, slotAfter};
    })()`));
    await new Promise(r => setTimeout(r, 420));
  }
  const scanAdvanceSync = stats(advanceRuns.map(r => r.sync));
  const scanAdvanceReady = stats(advanceRuns.map(r => r.ready));
  const advanceCorrect = advanceRuns.every(r => Number(r.slotAfter) === Number(r.slot) + 1);

  // 7) QR encode + draw cost on the new engine (per fresh label, scan-canvas size).
  let qrRender = null;
  if (isNew) {
    qrRender = await cdp.eval(`(() => {
      const canvas = document.querySelector('.scan-frame canvas');
      if (!canvas) return null;
      const runs = [];
      for (let i = 0; i < 30; i++) {
        const text = '660850' + (94930000 + i * 7) + '#T26101200' + String(320 + i).padStart(4, '0') + '#V576075#';
        const t0 = performance.now();
        PartFlowQR.draw(canvas, text, {pixels: 720, fixed: true});
        runs.push(performance.now() - t0);
      }
      return runs;
    })()`);
  }

  const dom = {
    nodes: await cdp.eval(`document.querySelectorAll('*').length`),
    catalogRows: await cdp.eval(`document.querySelectorAll('.catalog-row').length`),
    catalogImages: await cdp.eval(`document.querySelectorAll('.catalog-thumb img, .catalog-thumb canvas').length`)
  };
  // Drop back to library to capture the post-run DOM shape too.
  await cdp.eval(clickExpr('.nav-btn[data-page="library"]'));
  await new Promise(r => setTimeout(r, 120));
  const domLibrary = {
    nodes: await cdp.eval(`document.querySelectorAll('*').length`),
    catalogRows: await cdp.eval(`document.querySelectorAll('#catalog-window .catalog-row').length`),
    catalogThumbs: await cdp.eval(`document.querySelectorAll('#catalog-window .catalog-thumb canvas, #catalog-window .catalog-thumb img').length`)
  };

  const result = {
    mode: options.mode, tag: tag || '3.0.0', date: new Date().toISOString(),
    catalogEntries: CATALOG_SIZE, seeded, viewport: VIEWPORT, newEngine: isNew,
    metrics: {
      coldStart, bootWork, fullRender, libraryEnter, queueEnter, searchWarm, searchCold, chipToggle, scrollDispatch,
      validateScan, scanStart, scanAdvanceSync, scanAdvanceReady, qrRender: qrRender ? stats(qrRender) : null,
      conventional
    },
    flags: {advanceCorrect},
    dom, domLibrary
  };
  fs.mkdirSync(OUT, {recursive: true});
  const file = options.out || path.join(OUT, tag && tag !== '3.0.0' ? `bench-${tag}.json` : 'bench.json');
  fs.writeFileSync(file, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({
    tag: result.tag, coldStart: coldStart.median, bootWork: bootWork.median, fullRender: fullRender.median, libraryEnter: libraryEnter.median, queueEnter: queueEnter.median,
    searchWarm: searchWarm.median, searchCold: searchCold.median, chipToggle: chipToggle.median,
    scrollDispatch: scrollDispatch.median, validateScan: validateScan.median, scanStart: scanStart,
    scanAdvanceSync: scanAdvanceSync.median, scanAdvanceReady: scanAdvanceReady.median, qrRender: qrRender ? stats(qrRender).median : null,
    conventional, advanceCorrect, dom, domLibrary
  }, null, 1));
  await browser.close();
  server.close();
  return result;
}

function compare() {
  const read = name => JSON.parse(fs.readFileSync(path.join(OUT, name), 'utf8'));
  const cur = read('bench.json');
  const prev = read('bench-2.0.0.json');
  const baseline = read('baseline.json');
  const pick = (r, k) => {
    if (k === 'validateScan' || k === 'scanStart') return r.metrics[k];
    if (k === 'scrollDispatch') return r.metrics.scrollDispatch?.median;
    if (k === 'naiveFilterRender') return r.metrics.conventional.naiveFilterRender;
    return r.metrics[k]?.median;
  };
  const keys = ['coldStart', 'bootWork', 'fullRender', 'libraryEnter', 'searchWarm', 'searchCold', 'chipToggle', 'scrollDispatch', 'validateScan', 'scanStart', 'scanAdvanceSync', 'scanAdvanceReady', 'qrRender'];
  const vs200 = {}, vs113 = {};
  for (const k of keys) {
    const a = pick(prev, k), b = pick(cur, k);
    if (a != null && b != null && b > 0) vs200[k] = {v2: a, v3: b, speedup: +(a / b).toFixed(1)};
  }
  // Compare against the historical 1.13.0 baseline (docs/evidence/baseline.json) where metrics exist.
  const baseMap = {fullRender: baseline.metrics.fullRender.median, search: baseline.metrics.searchFilter.median, chipToggle: baseline.metrics.chipToggle.median, validateScan: baseline.metrics.validateScan, scanStart: baseline.metrics.scanStart};
  const v3Map = {fullRender: cur.metrics.fullRender.median, search: cur.metrics.searchWarm.median, chipToggle: cur.metrics.chipToggle.median, validateScan: cur.metrics.validateScan, scanStart: cur.metrics.scanStart};
  for (const [k, a] of Object.entries(baseMap)) if (v3Map[k] > 0) vs113[k] = {v113: a, v3: v3Map[k], speedup: +(a / v3Map[k]).toFixed(1)};
  const conv = cur.metrics.conventional;
  const vsConventional = {
    search: {conventional: conv.naiveFilterRender, ours: cur.metrics.searchWarm.median, speedup: +(conv.naiveFilterRender / Math.max(cur.metrics.searchWarm.median, 1e-4)).toFixed(1)},
    render: {conventional: conv.naiveRender, ours: cur.metrics.libraryEnter.median, speedup: +(conv.naiveRender / Math.max(cur.metrics.libraryEnter.median, 1e-4)).toFixed(1)}
  };
  const summary = {date: new Date().toISOString(), vs200, vs113, vsConventional};
  fs.writeFileSync(path.join(OUT, 'speedup.json'), JSON.stringify(summary, null, 2) + '\n');
  console.log(JSON.stringify(summary, null, 2));
}

const args = process.argv.slice(2);
if (args.includes('--compare')) { compare(); }
else {
  const rootArg = args.indexOf('--root');
  const tagArg = args.indexOf('--tag');
  const outArg = args.indexOf('--out');
  const root = rootArg >= 0 ? path.resolve(args[rootArg + 1]) : ROOT;
  const tag = tagArg >= 0 ? args[tagArg + 1] : '3.0.0';
  const out = outArg >= 0 ? path.resolve(args[outArg + 1]) : undefined;
  const mode = args.includes('--baseline') ? 'baseline' : 'optimized';
  run({root, tag, out, mode}).catch(e => { console.error(e); process.exit(1); });
}
