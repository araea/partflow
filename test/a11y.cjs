// Offscreen Chromium accessibility audit: AX tree, focus, targets, contrast, landmarks and reduced motion.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, startServer } = require('./chromium.cjs');

const ROOT = path.join(__dirname, '..', 'src', 'assets');
const OUT = path.join(__dirname, '..', 'docs', 'evidence');

async function until(cdp, expr, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await cdp.eval(expr)) return true;
    await new Promise(r => setTimeout(r, 30));
  }
  throw new Error('Timeout: ' + expr);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const server = await startServer(ROOT);
  const port = server.address().port;
  const browser = await launch();
  const { cdp } = browser;
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/queue`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await cdp.eval(`document.getElementById('sample').click(); document.getElementById('validate').click()`);
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);

  const dom = await cdp.eval(`(() => {
    const vw = innerWidth, vh = innerHeight;
    const visible = el => el.offsetParent && getComputedStyle(el).visibility !== 'hidden';
    const buttons = [...document.querySelectorAll('button')].filter(visible);
    const small = buttons.filter(b => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; })
      .map(b => ({ text: b.textContent.trim().slice(0, 20), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height) }));
    const unlabeled = [...document.querySelectorAll('input,textarea,select')].filter(el => visible(el) && el.type !== 'hidden')
      .filter(el => !(el.getAttribute('aria-label') || el.labels?.length || el.getAttribute('aria-labelledby')))
      .map(el => el.id || el.outerHTML.slice(0, 60));
    const h1 = [...document.querySelectorAll('h1')].filter(visible).length;
    const landmarks = {
      header: document.querySelectorAll('header').length,
      main: document.querySelectorAll('main').length,
      nav: document.querySelectorAll('nav').length,
      live: document.querySelectorAll('[aria-live]').length
    };
    const focusable = [...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')].filter(visible).length;
    return {
      lang: document.documentElement.lang,
      title: document.title,
      skipLink: Boolean(document.querySelector('a.skip[href="#main"]')),
      h1,
      landmarks,
      focusable,
      buttons: buttons.length,
      smallTargets: small,
      unlabeled,
      ariaCurrent: document.querySelector('.nav-btn[aria-current="page"]')?.dataset.page,
      reducedMotionRule: [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.conditionText?.includes('prefers-reduced-motion')); } catch { return false; } })
    };
  })()`);

  const focusRing = await cdp.eval(`(() => {
    const b = document.getElementById('validate');
    b.focus();
    const s = getComputedStyle(b);
    return { outlineWidth: s.outlineWidth, outlineStyle: s.outlineStyle, outlineColor: s.outlineColor };
  })()`);

  // Focus ring on keyboard modality (:focus-visible) via Tab navigation.
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  const focusVisible = await cdp.eval(`(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    return { tag: el.tagName, id: el.id, outlineWidth: s.outlineWidth, matches: el.matches(':focus-visible') };
  })()`);

  // Accessibility tree snapshot for key controls.
  await cdp.send('Accessibility.enable');
  const ax = await cdp.send('Accessibility.getFullAXTree');
  const axNodes = ax.nodes.filter(n => n.role?.value && n.name?.value).map(n => ({ role: n.role.value, name: n.name.value.slice(0, 60) }));
  const hasButton = name => axNodes.some(n => n.role === 'button' && n.name.includes(name));
  const hasNav = axNodes.some(n => n.role === 'navigation');

  // Reduced motion: all motion tokens become 0ms.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const reduced = await cdp.eval(`(() => {
    const s = getComputedStyle(document.documentElement);
    return ['--motion-press','--motion-state','--motion-geometry','--motion-sheet'].map(k => s.getPropertyValue(k).trim());
  })()`);

  const report = {
    dom, focusRing, focusVisible,
    ax: { nodes: axNodes.length, hasValidate: hasButton('校验'), hasNav, sample: axNodes.slice(0, 24) },
    reducedMotionTokens: reduced,
    checks: {}
  };
  const checks = {
    lang: dom.lang === 'zh-CN',
    title: dom.title.includes('顺码'),
    skipLink: dom.skipLink,
    singleH1: dom.h1 === 1,
    landmarks: dom.landmarks.header >= 1 && dom.landmarks.main === 1 && dom.landmarks.nav >= 1 && dom.landmarks.live >= 2,
    targets44: dom.smallTargets.length === 0,
    labeledInputs: dom.unlabeled.length === 0,
    ariaCurrent: dom.ariaCurrent === 'queue',
    focusRing3px: parseFloat(focusRing.outlineWidth) >= 3,
    focusVisible: focusVisible.matches && parseFloat(focusVisible.outlineWidth) >= 3,
    axTree: report.ax.hasValidate && report.ax.hasNav,
    reducedMotion: reduced.every(v => v === '0ms'),
    reducedMotionRule: dom.reducedMotionRule
  };
  report.checks = checks;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'a11y.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(checks, null, 2));
  await browser.close();
  server.close();
  for (const [k, v] of Object.entries(checks)) assert.ok(v, `a11y check failed: ${k}`);
  console.log('A11Y PASS');
}

main().catch(e => { console.error(e); process.exit(1); });
