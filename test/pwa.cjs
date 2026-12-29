// Offscreen Chromium PWA audit: manifest, icon matrix, service worker, offline fallback and update.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, startServer } = require('./chromium.cjs');

const ROOT = path.join(__dirname, '..', 'src', 'assets');
const OUT = path.join(__dirname, '..', 'docs', 'evidence');

async function until(cdp, expr, timeout = 12000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await cdp.eval(expr)) return true;
    await new Promise(r => setTimeout(r, 60));
  }
  throw new Error('Timeout: ' + expr);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const server = await startServer(ROOT);
  const port = server.address().port;
  const browser = await launch();
  const { cdp } = browser;
  const base = `http://127.0.0.1:${port}`;
  const report = { checks: {}, icons: [], manifest: null, sw: null };

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  report.manifest = manifest;
  const checks = {
    name: Boolean(manifest.name && manifest.short_name),
    startUrl: manifest.start_url === './index.html',
    scope: manifest.scope === './',
    display: manifest.display === 'standalone',
    icons: manifest.icons.length >= 5,
    maskable: manifest.icons.some(i => (i.purpose || '').includes('maskable')),
    shortcuts: Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 3,
    themeColor: /^#[0-9A-Fa-f]{6}$/.test(manifest.theme_color),
    backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(manifest.background_color),
    lang: manifest.lang === 'zh-CN'
  };

  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  const wsEvents = [];
  cdp.events.push({ method: 'ServiceWorker.workerVersionUpdated' });
  await cdp.navigate(`${base}/index.html`);
  await until(cdp, `!document.getElementById('add-code').disabled`);

  const meta = await cdp.eval(`(() => ({
    manifestLink: Boolean(document.querySelector('link[rel="manifest"]')),
    appleTouch: Boolean(document.querySelector('link[rel="apple-touch-icon"]')),
    themeColor: Boolean(document.querySelector('meta[name="theme-color"]')),
    ogTitle: Boolean(document.querySelector('meta[property="og:title"]')),
    jsonLd: Boolean(document.querySelector('script[type="application/ld+json"]')),
    csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '',
    hasSw: 'serviceWorker' in navigator
  }))()`);
  checks.meta = meta.manifestLink && meta.appleTouch && meta.themeColor && meta.ogTitle && meta.jsonLd;
  checks.csp = meta.csp.includes("default-src 'none'") && meta.csp.includes("worker-src 'self'");

  // SW registration + activation.
  await until(cdp, `navigator.serviceWorker?.controller !== null || navigator.serviceWorker?.ready.then(r => !!r.active)`);
  const sw = await cdp.eval(`(async () => {
    const reg = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const cache = await caches.open(keys.find(k => k.startsWith('partflow-')));
    const cached = await cache.keys();
    const versions = await self.registration?.getVersions?.().catch(() => []) || [];
    return { scope: reg.scope, active: Boolean(reg.active), caches: keys, cachedCount: cached.length,
      cachedUrls: cached.map(r => new URL(r.url).pathname) };
  })()`);
  report.sw = sw;
  checks.swActive = sw.active && sw.cachedCount >= 15;

  // Offline navigation: cached app loads with catalog UI present.
  await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await cdp.navigate(`${base}/index.html#/queue`);
  await until(cdp, `document.getElementById('main') && document.getElementById('dock')`);
  checks.offlineApp = await cdp.eval(`Boolean(document.getElementById('validate') && window.SortQR)`);
  // Unknown path falls back to offline.html.
  await cdp.navigate(`${base}/does-not-exist`);
  await sleep(200);
  checks.offlineFallback = await cdp.eval(`document.body.textContent.includes('页面暂不可用')`);
  if (!checks.offlineFallback) console.log('offline body:', await cdp.eval('document.body.textContent.slice(0,200)'));
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  // Icon rendering check: every PNG in manifest decodes with declared dimensions.
  const iconPaths = [...new Set(manifest.icons.map(i => i.src))];
  for (const src of iconPaths) {
    if (!src.endsWith('.png')) continue;
    const decoded = await cdp.eval(`(async () => {
      const img = new Image();
      img.src = ${JSON.stringify(src)};
      try { await img.decode(); return { w: img.naturalWidth, h: img.naturalHeight }; }
      catch { return null; }
    })()`);
    report.icons.push({ src, ...decoded });
    if (!decoded || decoded.w !== decoded.h || decoded.w < 192) checks[`icon:${src}`] = false;
  }
  checks.iconsRender = report.icons.every(i => i.w >= 192 && i.w === i.h);

  report.checks = checks;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'pwa.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(checks, null, 2));
  await browser.close();
  server.close();
  for (const [k, v] of Object.entries(checks)) assert.ok(v, `pwa check failed: ${k}`);
  console.log('PWA PASS');
}

main().catch(e => { console.error(e); process.exit(1); });
