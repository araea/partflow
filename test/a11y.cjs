// Offscreen Chromium accessibility audit for 标定 · DATUM 3.0:
// AX tree, focus rings, 44px targets, labels, keyboard equivalence, large text, compact density,
// forced colors, prefers-contrast, reduced motion and computed contrast.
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
    await new Promise(r => setTimeout(r, 30));
  }
  throw new Error('Timeout: ' + expr);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const AX_AUDIT = `(() => {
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
    h1, landmarks, focusable, buttons: buttons.length, smallTargets: small, unlabeled,
    ariaCurrent: document.querySelector('.nav-btn[aria-current="page"]')?.dataset.page,
    reducedMotionRule: [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.conditionText?.includes('prefers-reduced-motion')); } catch { return false; } }),
    horizontalOverflow: document.documentElement.scrollWidth - innerWidth
  };
})()`;

function luminanceCss(rgb) {
  const m = rgb.match(/[\d.]+/g).map(Number);
  const lin = v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]);
}
const contrast = (a, b) => { const x = luminanceCss(a), y = luminanceCss(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

async function main() {
  const server = await startServer(ROOT);
  const port = server.address().port;
  const browser = await launch();
  const { cdp } = browser;
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}, haptic(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/queue`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await cdp.eval(`document.getElementById('sample').click(); document.getElementById('validate').click()`);
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);
  await sleep(120);

  const dom = await cdp.eval(AX_AUDIT);

  // Focus ring on a keyboard Tab visit.
  const focusRing = await cdp.eval(`(() => {
    const b = document.getElementById('validate');
    b.focus();
    const s = getComputedStyle(b);
    return { outlineWidth: s.outlineWidth, outlineStyle: s.outlineStyle, outlineColor: s.outlineColor };
  })()`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  const focusVisible = await cdp.eval(`(() => {
    const el = document.activeElement;
    const s = getComputedStyle(el);
    return { tag: el.tagName, id: el.id, outlineWidth: s.outlineWidth, matches: el.matches(':focus-visible') };
  })()`);

  // Keyboard page switching (Alt+ArrowRight) and back.
  await cdp.eval(`document.activeElement?.blur()`);
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, modifiers: 1 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, modifiers: 1 });
  const kb = await cdp.eval(`document.body.dataset.currentPage`);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="queue"]').click()`);
  await sleep(120);

  // AX tree snapshot for key controls (queue + scan semantics).
  await cdp.send('Accessibility.enable');
  const ax = await cdp.send('Accessibility.getFullAXTree');
  const axNodes = ax.nodes.filter(n => n.role?.value && n.name?.value).map(n => ({ role: n.role.value, name: n.name.value.slice(0, 60) }));
  const hasButton = name => axNodes.some(n => n.role === 'button' && n.name.includes(name));
  const hasNav = axNodes.some(n => n.role === 'navigation');

  // Computed contrast of primary text roles on their rendered surfaces.
  const colors = await cdp.eval(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const bodyS = getComputedStyle(document.body);
    const hint = document.querySelector('.hint');
    const card = document.querySelector('.card');
    return {
      paper: cs.getPropertyValue('--paper').trim(), surface: cs.getPropertyValue('--surface').trim(),
      ink: cs.getPropertyValue('--ink').trim(), muted: cs.getPropertyValue('--muted').trim(),
      primary: cs.getPropertyValue('--primary').trim(), onPrimary: cs.getPropertyValue('--on-primary').trim(),
      bodyColor: bodyS.color, bodyBg: bodyS.backgroundColor,
      hintColor: hint ? getComputedStyle(hint).color : null,
      cardBg: card ? getComputedStyle(card).backgroundColor : null
    };
  })()`);
  const hexToRgb = h => { const x = h.replace('#', ''); return `rgb(${parseInt(x.slice(0, 2), 16)}, ${parseInt(x.slice(2, 4), 16)}, ${parseInt(x.slice(4, 6), 16)})`; };
  const contrastReport = {
    bodyOnPaper: +contrast(colors.bodyColor, hexToRgb(colors.paper)).toFixed(2),
    hintOnSurface: +contrast(colors.hintColor, hexToRgb(colors.surface)).toFixed(2),
    onPrimaryOnPrimary: +contrast(hexToRgb(colors.onPrimary), hexToRgb(colors.primary)).toFixed(2)
  };

  // Large text (112.5% root) keeps targets and stays inside the viewport (applied via settings UI).
  await cdp.eval(`document.querySelector('.nav-btn[data-page="settings"]').click()`);
  await sleep(120);
  await cdp.eval(`document.querySelector('#theme-textsize [data-size="large"]').click()`);
  await sleep(120);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await until(cdp, `document.querySelectorAll('#catalog-window .catalog-row').length > 0`);
  await sleep(240);
  const large = await cdp.eval(`(() => {
    const root = getComputedStyle(document.documentElement);
    const rows = [...document.querySelectorAll('#catalog-window .catalog-row')].map(r => r.getBoundingClientRect());
    return { rootFont: root.fontSize, rowHeight: rows[0] ? +rows[0].height.toFixed(1) : 0,
      minRow: rows.length ? +Math.min(...rows.map(r => r.height)).toFixed(1) : 0,
      overflow: document.documentElement.scrollWidth - innerWidth };
  })()`);
  const domLarge = await cdp.eval(AX_AUDIT);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="settings"]').click()`);
  await sleep(120);
  await cdp.eval(`document.querySelector('#theme-textsize [data-size="standard"]').click()`);
  await sleep(100);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="queue"]').click()`);
  await sleep(160);

  // Scan page semantics + live announcement.
  await cdp.eval(`(() => { const b = [...document.querySelectorAll('#active-job button')].find(b => /开始扫码/.test(b.textContent)); b.click(); })()`);
  await until(cdp, `document.getElementById('confirm-dialog').open`);
  await cdp.eval(`document.getElementById('confirm-dialog').close('ok')`);
  await until(cdp, `!document.getElementById('page-scan').hidden && !document.getElementById('advance').disabled`);
  const scanA11y = await cdp.eval(`(() => {
    const progress = document.querySelector('.scan-progress');
    const canvas = document.querySelector('#scan-content canvas[data-qr-text]');
    const adv = document.getElementById('advance');
    const ann = document.getElementById('scan-announcement');
    return { progressLabel: progress?.getAttribute('aria-label') || '', progressMax: progress?.max,
      canvasRole: canvas?.getAttribute('role'), canvasLabel: canvas?.getAttribute('aria-label') || '',
      advanceName: adv?.textContent.trim(), announcement: ann?.textContent || '', live: ann?.getAttribute('aria-live') };
  })()`);
  await cdp.eval(`document.querySelector('.nav-btn[data-page="queue"]').click()`);
  await sleep(120);

  // Forced colors & prefers-contrast.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
  await sleep(80);
  const forced = await cdp.eval(`(() => {
    const btn = document.getElementById('validate');
    const card = document.querySelector('.composer');
    const s = getComputedStyle(btn), cs = getComputedStyle(card);
    return { btnBorderStyle: s.borderTopStyle, btnBorderWidth: s.borderTopWidth, cardBorderStyle: cs.borderTopStyle,
      pseudoContent: getComputedStyle(document.querySelector('.composer'), '::before').display };
  })()`);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'none' }, { name: 'prefers-contrast', value: 'more' }] });
  await sleep(80);
  const highContrast = await cdp.eval(`(() => {
    const cs = getComputedStyle(document.documentElement);
    return { border: cs.getPropertyValue('--border').trim(), line: cs.getPropertyValue('--line').trim() };
  })()`);
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });

  // Reduced motion: tokens and transitions collapse to zero.
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const reduced = await cdp.eval(`(() => {
    const s = getComputedStyle(document.documentElement);
    const b = getComputedStyle(document.getElementById('validate'));
    return {
      tokens: ['--motion-press','--motion-state','--motion-enter','--motion-geometry','--motion-sheet','--motion-odometer','--motion-spring','--motion-spring-soft'].map(k => s.getPropertyValue(k).trim()),
      buttonTransition: b.transitionDuration
    };
  })()`);

  const report = {
    dom, focusRing, focusVisible, keyboard: kb, colors, contrast: contrastReport,
    ax: { nodes: axNodes.length, hasValidate: hasButton('校验'), hasNav, sample: axNodes.slice(0, 24) },
    large, domLarge, scanA11y, forced, highContrast, reducedMotionTokens: reduced.tokens, reducedButtonTransition: reduced.buttonTransition,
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
    noOverflow: dom.horizontalOverflow <= 0,
    focusRing3px: parseFloat(focusRing.outlineWidth) >= 3,
    focusVisible: focusVisible.matches && parseFloat(focusVisible.outlineWidth) >= 3,
    keyboardNav: kb === 'scan',
    axTree: report.ax.hasValidate && report.ax.hasNav,
    contrastBody: contrastReport.bodyOnPaper >= 7,
    contrastHint: contrastReport.hintOnSurface >= 4.5,
    contrastPrimary: contrastReport.onPrimaryOnPrimary >= 4.5,
    largeTextScale: parseFloat(large.rootFont) >= 17.5 && large.rowHeight >= 60,
    largeTextNoOverflow: large.overflow <= 0 && domLarge.smallTargets.length === 0 && domLarge.horizontalOverflow <= 0,
    scanSemantics: Boolean(scanA11y.progressLabel && scanA11y.canvasRole === 'img' && scanA11y.canvasLabel && scanA11y.advanceName && scanA11y.live === 'polite' && scanA11y.announcement),
    forcedColors: forced.btnBorderStyle === 'solid' && forced.cardBorderStyle === 'solid' && forced.pseudoContent === 'none',
    prefersContrast: highContrast.border === highContrast.line,
    reducedMotion: reduced.tokens.every(v => v === '0ms') && parseFloat(reduced.buttonTransition) === 0,
    reducedMotionRule: dom.reducedMotionRule
  };
  report.checks = checks;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'a11y.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(checks, null, 2));
  await browser.close();
  server.close();
  for (const [k, v] of Object.entries(checks)) assert.ok(v, `a11y check failed: ${k}`);
  console.log('A11Y PASS');
}

main().catch(e => { console.error(e); process.exit(1); });
