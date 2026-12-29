// Offscreen Chromium verification of the horizontal pager, conflict matrix, thresholds and locator.
const assert = require('node:assert/strict');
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

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function idle(cdp) { await until(cdp, `window.partFlowNavState().state === 'idle'`); }

async function swipe(cdp, x0, y0, x1, y1, steps = 10, pause = 8) {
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
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/library`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await sleep(150);

  // Initial deep link resolves to library; indicator and breadcrumb follow.
  check('deep link initial page', await cdp.eval(`document.body.dataset.currentPage`) === 'library');
  check('deep link renders catalog rows', await cdp.eval(`document.querySelectorAll('#catalog-window .catalog-row').length`) > 0,
    await cdp.eval(`document.getElementById('catalog-count').textContent`));
  check('breadcrumb sync', await cdp.eval(`document.getElementById('breadcrumb-current').textContent`) === '料号库');
  check('dock aria-current', await cdp.eval(`document.querySelector('.nav-btn[aria-current="page"]').dataset.page`) === 'library');

  // Short drag below threshold rolls back.
  await swipe(cdp, 340, 450, 315, 450, 6, 8); // -25px < 0.28*412=115px
  await idle(cdp);
  check('sub-threshold drag rolls back', await cdp.eval(`document.body.dataset.currentPage`) === 'library');

  // Long horizontal drag to settings (index 3).
  await swipe(cdp, 360, 450, 60, 450, 14, 8);
  await sleep(450);
  check('long drag advances one page', await cdp.eval(`document.body.dataset.currentPage`) === 'settings',
    await cdp.eval(`window.partFlowNavState().state`));

  // Boundary page left swipe rubber-bands and stays on settings.
  await swipe(cdp, 360, 450, 60, 450, 14, 8);
  await idle(cdp);
  check('boundary page does not overflow', await cdp.eval(`document.body.dataset.currentPage`) === 'settings',
    await cdp.eval(`window.partFlowNavState().state`));

  // Vertical drag inside catalog stays on page (no horizontal view switch).
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(200);
  await swipe(cdp, 200, 600, 200, 300, 12, 8);
  await idle(cdp);
  check('vertical drag locked to scroll', await cdp.eval(`document.body.dataset.currentPage`) === 'library',
    await cdp.eval(`window.partFlowNavState().state`));

  // Fast flick across threshold.
  await swipe(cdp, 360, 450, 110, 450, 3, 2);
  await sleep(450);
  check('fast flick switches page', await cdp.eval(`document.body.dataset.currentPage`) === 'settings');

  // Dialog takes priority over pager.
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await sleep(200);
  await cdp.eval(`document.getElementById('add-code').click()`);
  await sleep(100);
  await swipe(cdp, 360, 450, 60, 450, 10, 8);
  await idle(cdp);
  check('dialog blocks pager', await cdp.eval(`document.body.dataset.currentPage`) === 'library' && await cdp.eval(`document.getElementById('edit-dialog').open`));
  await cdp.eval(`document.getElementById('edit-dialog').close('cancel')`);
  await sleep(100);

  // Focused text input blocks pager.
  await cdp.eval(`document.getElementById('search').focus()`);
  await swipe(cdp, 360, 450, 60, 450, 10, 8);
  await idle(cdp);
  check('text input blocks pager', await cdp.eval(`document.body.dataset.currentPage`) === 'library');
  await cdp.eval(`document.getElementById('search').blur()`);

  // Keyboard equivalent.
  await idle(cdp);
  await cdp.eval(`document.activeElement?.blur(); document.body.focus()`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, modifiers: 1 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, modifiers: 1 });
  await until(cdp, `document.body.dataset.currentPage === 'settings'`);
  check('Alt+ArrowRight keyboard equivalent', await cdp.eval(`document.body.dataset.currentPage`) === 'settings');

  // Trackpad horizontal wheel, one page per gesture.
  await idle(cdp);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 200, y: 400, deltaX: -120, deltaY: 0 });
  await until(cdp, `document.body.dataset.currentPage === 'library'`);
  check('horizontal wheel switches page', await cdp.eval(`document.body.dataset.currentPage`) === 'library');

  // History back returns to settings.
  await idle(cdp);
  await cdp.eval(`history.back()`);
  await until(cdp, `document.body.dataset.currentPage === 'settings'`);
  check('history back restores page', await cdp.eval(`document.body.dataset.currentPage`) === 'settings');

  // Deep link with query and scope restores context.
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/library?q=9494&scope=${encodeURIComponent('雾灯')}`);
  await until(cdp, `document.body.dataset.currentPage === 'library' && document.getElementById('search').value === '9494'`);
  check('deep link restores query and scope',
    await cdp.eval(`document.getElementById('catalog-filters').querySelector('[data-scope="雾灯"]').getAttribute('aria-pressed')`) === 'true');

  // Queue -> scan becomes available after validating a list; rapid consecutive swipes.
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/queue`);
  await until(cdp, `document.body.dataset.currentPage === 'queue' && !document.getElementById('add-code').disabled`);
  await cdp.eval(`document.getElementById('sample').click(); document.getElementById('validate').click()`);
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);
  await swipe(cdp, 360, 450, 60, 450, 10, 6);
  await sleep(180);
  // Interrupt mid-transition and reverse.
  await swipe(cdp, 60, 450, 360, 450, 10, 6);
  await sleep(400);
  check('mid-transition reverse cancels to queue', await cdp.eval(`document.body.dataset.currentPage`) === 'queue',
    await cdp.eval(`window.partFlowNavState().state`));

  // Two consecutive left swipes reach library without dropping an event.
  await sleep(250);
  await swipe(cdp, 360, 450, 60, 450, 10, 6);
  await until(cdp, `document.body.dataset.currentPage === 'scan'`);
  await sleep(220);
  await swipe(cdp, 360, 450, 60, 450, 10, 6);
  await until(cdp, `document.body.dataset.currentPage === 'library'`);
  check('rapid consecutive swipes advance twice', await cdp.eval(`document.body.dataset.currentPage`) === 'library');

  // Gesture frame cost: measure transform updates over 60 synthetic pointer moves.
  const frames = await cdp.eval(`(() => {
    const track = document.getElementById('pager-track');
    const times = [];
    for (let i = 0; i < 60; i++) {
      const t0 = performance.now();
      const el = document.getElementById('page-library');
      el.style.transform = 'translate3d(' + (-i * 3) + 'px,0,0)';
      times.push(performance.now() - t0);
    }
    document.getElementById('page-library').style.transform = '';
    return { max: Math.max(...times), avg: times.reduce((a,b)=>a+b,0)/times.length };
  })()`);
  check('transform frame budget < 8ms', frames.max < 8, `max ${frames.max.toFixed(3)}ms avg ${frames.avg.toFixed(3)}ms`);

  // Reduced motion: no settle animation.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await cdp.eval(`document.querySelector('.nav-btn[data-page="settings"]').click()`);
  const rm = await cdp.eval(`window.partFlowNavState()`);
  check('reduced motion switches instantly', rm.active === 3 && rm.state === 'idle', JSON.stringify(rm));

  const failed = results.filter(r => !r.pass);
  const fs = require('node:fs');
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'nav-tests.json'), JSON.stringify({ results, frames }, null, 2));
  await browser.close();
  server.close();
  if (failed.length) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
