// Offscreen Chromium verification of the minimal direct-follow swipe and navigation locator.
const fs = require('node:fs');
const path = require('node:path');
const { launch, startServer } = require('./chromium.cjs');

const ROOT = path.join(__dirname, '..', 'src', 'assets');
const OUT = path.join(__dirname, '..', 'docs', 'evidence');

async function until(cdp, expr, timeout = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await cdp.eval(expr)) return true;
    await new Promise(r => setTimeout(r, 30));
  }
  throw new Error('Timeout: ' + expr);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function swipe(cdp, x0, y0, x1, y1, steps = 10, pause = 5) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, id: 1 }]
    });
    if (pause) await sleep(pause);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

async function main() {
  const server = await startServer(ROOT);
  const port = server.address().port;
  const browser = await launch();
  const { cdp } = browser;
  const results = [];
  const check = (name, ok, detail = '') => {
    results.push({ name, pass: Boolean(ok), detail });
    if (!ok) console.error('FAIL', name, detail);
    else console.log('PASS', name, detail);
  };
  const visible = () => cdp.eval(`(() => {
    const pages = [...document.querySelectorAll('#pager-track .page:not([hidden])')];
    return { page: document.body.dataset.currentPage, count: pages.length,
      empty: pages.some(p => !p.textContent.trim() || p.getBoundingClientRect().height < 100),
      transforms: pages.map(p => p.style.transform) };
  })()`);

  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/library`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await sleep(120);

  check('deep link initial page', await cdp.eval(`document.body.dataset.currentPage`) === 'library');
  check('deep link renders catalog rows', await cdp.eval(`document.querySelectorAll('#catalog-window .catalog-row').length`) > 0);
  check('breadcrumb sync', await cdp.eval(`document.getElementById('breadcrumb-current').textContent`) === '料号库');
  check('dock aria-current', await cdp.eval(`document.querySelector('.nav-btn[aria-current="page"]').dataset.page`) === 'library');

  // Short drag below 12% rolls back.
  await swipe(cdp, 340, 450, 315, 450, 6, 5);
  await sleep(80);
  const short = await visible();
  check('sub-threshold drag rolls back', short.page === 'library' && short.count === 1 && !short.empty, JSON.stringify(short));

  // Short-but-intentional swipe (~60px, above 12% but below 25%) must switch, not bounce back.
  await swipe(cdp, 300, 450, 240, 450, 6, 5);
  await sleep(80);
  const shortCommit = await visible();
  check('60px swipe switches page', shortCommit.page === 'settings' && shortCommit.count === 1, JSON.stringify(shortCommit));
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(60);

  // Slight vertical jitter during a horizontal swipe must not lock to scroll.
  await swipe(cdp, 330, 450, 150, 464, 10, 5);
  await sleep(80);
  const jitter = await visible();
  check('diagonal jitter still switches page', jitter.page === 'settings' && jitter.count === 1, JSON.stringify(jitter));
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(60);

  // Long drag from library to settings.
  await swipe(cdp, 360, 450, 60, 450, 12, 5);
  await sleep(80);
  const moved = await visible();
  check('long drag advances one page', moved.page === 'settings' && moved.count === 1 && !moved.empty, JSON.stringify(moved));

  // Browser-issued touchCancel after a sufficient horizontal drag still commits.
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 340, y: 450, id: 2 }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 340 - 160 * i / 8, y: 450, id: 2 }] });
    await sleep(5);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await sleep(80);
  const cancelled = await visible();
  check('pointercancel after threshold still commits', cancelled.page === 'settings' && cancelled.count === 1, JSON.stringify(cancelled));

  // Reported regression: right then left repeatedly must never leave a blank page.
  let blank = null;
  for (const [dir, expected] of [['right', 'library'], ['left', 'settings'], ['right', 'library'], ['left', 'settings']]) {
    await swipe(cdp, ...(dir === 'right' ? [60, 450, 360, 450] : [360, 450, 60, 450]), 10, 4);
    await sleep(60);
    const v = await visible();
    if (v.page !== expected || v.count !== 1 || v.empty || v.transforms.some(t => t)) {
      blank = { dir, expected, ...v };
      break;
    }
  }
  check('right-then-left repeated never blanks', blank === null, blank ? JSON.stringify(blank) : '4 alternating swipes clean');

  // Boundary page left swipe stays on settings.
  await swipe(cdp, 360, 450, 60, 450, 12, 5);
  await sleep(80);
  const boundary = await visible();
  check('boundary page does not overflow', boundary.page === 'settings' && boundary.count === 1, JSON.stringify(boundary));

  // Vertical drag inside catalog stays on page.
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(80);
  await swipe(cdp, 200, 600, 200, 300, 12, 5);
  await sleep(80);
  check('vertical drag locked to scroll', await cdp.eval(`document.body.dataset.currentPage`) === 'library');

  // Dialog blocks pager.
  await cdp.eval(`document.getElementById('add-code').click()`);
  await sleep(80);
  await swipe(cdp, 360, 450, 60, 450, 10, 5);
  await sleep(80);
  check('dialog blocks pager', await cdp.eval(`document.body.dataset.currentPage`) === 'library' && await cdp.eval(`document.getElementById('edit-dialog').open`));
  await cdp.eval(`document.getElementById('edit-dialog').close('cancel')`);
  await sleep(80);

  // Focused input does not block swipes that start outside it.
  await cdp.eval(`document.getElementById('search').focus()`);
  const field = await cdp.eval(`(() => { const r = document.getElementById('search').getBoundingClientRect(); return [Math.round(r.left + r.width/2), Math.round(r.top + r.height/2)]; })()`);
  await swipe(cdp, field[0] + 80, field[1], field[0] - 80, field[1], 8, 5);
  await sleep(80);
  check('swipe inside input keeps focus', await cdp.eval(`document.body.dataset.currentPage`) === 'library');
  await swipe(cdp, 360, 450, 60, 450, 10, 5);
  await sleep(80);
  check('focused input no longer blocks outside swipe', await cdp.eval(`document.body.dataset.currentPage`) === 'settings');
  await cdp.eval(`document.activeElement?.blur(); document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(60);

  // Keyboard equivalent.
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, modifiers: 1 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, modifiers: 1 });
  await until(cdp, `document.body.dataset.currentPage === 'settings'`);
  check('Alt+ArrowRight keyboard equivalent', true);

  // Wheel and history.
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 200, y: 400, deltaX: -120, deltaY: 0 });
  await until(cdp, `document.body.dataset.currentPage === 'library'`);
  check('horizontal wheel switches page', true);
  await cdp.eval(`history.back()`);
  await until(cdp, `document.body.dataset.currentPage === 'settings'`);
  check('history back restores page', true);

  // Deep link with query and scope.
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/library?q=9494&scope=${encodeURIComponent('雾灯')}`);
  await until(cdp, `document.body.dataset.currentPage === 'library' && document.getElementById('search').value === '9494'`);
  check('deep link restores query and scope',
    await cdp.eval(`document.getElementById('catalog-filters').querySelector('[data-scope="雾灯"]').getAttribute('aria-pressed')`) === 'true');

  // Queue -> scan requires a validated job.
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/queue`);
  await until(cdp, `document.body.dataset.currentPage === 'queue' && !document.getElementById('add-code').disabled`);
  await cdp.eval(`document.getElementById('sample').click(); document.getElementById('validate').click()`);
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);
  await swipe(cdp, 360, 450, 60, 450, 12, 5);
  await sleep(80);
  const scan = await visible();
  check('swipe queue to scan', scan.page === 'scan' && scan.count === 1 && !scan.empty, JSON.stringify(scan));
  await cdp.eval(`document.querySelector('.nav-btn[data-page="queue"]').click()`);
  await sleep(80);
  check('dock returns to queue', await cdp.eval(`document.body.dataset.currentPage`) === 'queue');

  const frames = await cdp.eval(`(() => {
    const times = [];
    for (let i = 0; i < 60; i++) {
      const t0 = performance.now();
      const el = document.getElementById('page-queue');
      el.style.transform = 'translate3d(' + (-i * 3) + 'px,0,0)';
      times.push(performance.now() - t0);
    }
    document.getElementById('page-queue').style.transform = '';
    return { max: Math.max(...times), avg: times.reduce((a,b)=>a+b,0)/times.length };
  })()`);
  check('transform frame budget < 8ms', frames.max < 8, `max ${frames.max.toFixed(3)}ms avg ${frames.avg.toFixed(3)}ms`);

  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cdp.eval(`document.querySelector('.nav-btn[data-page="settings"]').click()`);
  const rm = await cdp.eval(`window.partFlowNavState()`);
  check('reduced motion switches instantly', rm.active === 3 && rm.state === 'idle', JSON.stringify(rm));

  const failed = results.filter(r => !r.pass);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'nav-tests.json'), JSON.stringify({ results, frames }, null, 2));
  await browser.close();
  server.close();
  if (failed.length) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
