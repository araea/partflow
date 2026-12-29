// Real Chromium offscreen visual verification: 2-3 scheme comparisons, light/dark/boundary/dense
// samples, pixel color sampling, computed style and layout collision audits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { launch, startServer } = require('./chromium.cjs');

const ROOT = path.join(__dirname, '..', 'src', 'assets');
const OUT = path.join(__dirname, '..', 'docs', 'evidence');
const SHOTS = path.join(OUT, 'shots');
const COMPARE = path.join(OUT, 'compare');
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(COMPARE, { recursive: true });

async function until(cdp, expr, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await cdp.eval(expr)) return true;
    await new Promise(r => setTimeout(r, 30));
  }
  throw new Error('Timeout: ' + expr);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function pixels(shot, samples) {
  const file = path.join(OUT, 'pixel-spec.json');
  fs.writeFileSync(file, JSON.stringify(samples));
  const out = execFileSync('python3', [path.join(__dirname, '../scripts/audit-pixels.py'), shot, file], { encoding: 'utf8' });
  return JSON.parse(out.trim().split('\n').pop());
}

async function layoutAudit(cdp) {
  return cdp.eval(`(() => {
    const vw = innerWidth;
    const problems = [];
    const rows = [...document.querySelectorAll('#catalog-window > *')];
    for (let i = 0; i < rows.length; i++) {
      const a = rows[i].getBoundingClientRect();
      if (i) {
        const b = rows[i - 1].getBoundingClientRect();
        if (a.top < b.bottom - 0.5) problems.push('row overlap ' + i + ': ' + a.top + ' < ' + b.bottom);
      }
      if (a.right > vw + 0.5) problems.push('row overflow ' + i);
    }
    const buttons = [...document.querySelectorAll('button:not([hidden])')].filter(b => b.offsetParent);
    const small = [];
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      if (r.height > 0 && r.height < 44) small.push({ text: b.textContent.trim().slice(0, 16), h: Math.round(r.height) });
    }
    const clipped = [];
    for (const el of document.querySelectorAll('h1,h2,h3,strong,p,button')) {
      if (!el.offsetParent || el.closest('.sr-only')) continue;
      const style = getComputedStyle(el);
      if (style.overflow === 'hidden' && style.textOverflow === 'ellipsis') continue;
      if (style.clipPath !== 'none' || el.clientWidth <= 1) continue;
      if (el.scrollWidth > el.clientWidth + 2 && style.overflowX !== 'auto') clipped.push(el.textContent.trim().slice(0, 24));
    }
    return {
      horizontalOverflow: document.documentElement.scrollWidth - vw,
      rowCount: rows.length,
      smallTargets: small,
      clipped,
      problems
    };
  })()`);
}

async function main() {
  const server = await startServer(ROOT);
  const port = server.address().port;
  const browser = await launch();
  const { cdp } = browser;
  const report = { comparisons: {}, shots: {}, audits: {}, pixels: {} };

  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.navigate(`http://127.0.0.1:${port}/index.html#/queue`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await cdp.eval(`document.getElementById('sample').click(); document.getElementById('validate').click()`);
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);

  const shot = async (name, file) => { await cdp.screenshot(path.join(SHOTS, file)); report.shots[name] = file; };

  // --- Canonical light & dark shots for all four pages + a modal sheet ---
  for (const mode of ['light', 'dark']) {
    await cdp.eval(`document.documentElement.dataset.theme = '${mode}'`);
    await sleep(80);
    for (const page of ['queue', 'library', 'settings', 'scan']) {
      await cdp.eval(`document.querySelector('.nav-btn[data-page="${page}"]').click()`);
      await until(cdp, `document.body.dataset.currentPage === '${page}' && window.partFlowNavState().state === 'idle'`);
      await sleep(120);
      await shot(`${mode}-${page}`, `${mode}-${page}.png`);
      if (page === 'library' || page === 'queue') report.audits[`${mode}-${page}`] = await layoutAudit(cdp);
    }
    await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
    await until(cdp, `document.body.dataset.currentPage === 'library' && window.partFlowNavState().state === 'idle'`);
    await cdp.eval(`document.querySelector('[data-code="9494I66"]')?.click()`);
    await until(cdp, `document.getElementById('edit-dialog').open`);
    await sleep(360);
    await shot(`${mode}-sheet`, `${mode}-sheet.png`);
    await cdp.eval(`document.getElementById('edit-dialog').close('cancel')`);
  }
  await cdp.eval(`document.documentElement.dataset.theme = 'light'`);

  // Pixel sampling on light queue (paper, surface, primary button) and dark queue.
  await cdp.eval(`document.querySelector('.nav-btn[data-page="queue"]').click()`);
  await until(cdp, `document.body.dataset.currentPage === 'queue' && window.partFlowNavState().state === 'idle'`);
  await sleep(50);
  const lightColors = await cdp.eval(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const b = document.getElementById('validate').getBoundingClientRect();
    const card = document.querySelector('.composer').getBoundingClientRect();
    return { paper: cs.getPropertyValue('--paper').trim(), surface: cs.getPropertyValue('--surface').trim(),
      primary: cs.getPropertyValue('--primary').trim(), btn: [Math.round((b.left + 6) * 2), Math.round((b.top + b.height/2) * 2)],
      card: [Math.round((card.left + 8) * 2), Math.round((card.top + 8) * 2)] };
  })()`);
  await cdp.screenshot(path.join(SHOTS, 'pixel-light.png'));
  report.pixels.light = pixels(path.join(SHOTS, 'pixel-light.png'), [
    { x: 2, y: 2, color: lightColors.paper, label: 'paper' },
    { x: lightColors.card[0], y: lightColors.card[1], color: lightColors.surface, label: 'surface' },
    { x: lightColors.btn[0], y: lightColors.btn[1], color: lightColors.primary, label: 'primary' }
  ]);
  await cdp.eval(`document.documentElement.dataset.theme = 'dark'`);
  await sleep(100);
  const darkPaper = await cdp.eval(`getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()`);
  await cdp.screenshot(path.join(SHOTS, 'pixel-dark.png'));
  report.pixels.dark = pixels(path.join(SHOTS, 'pixel-dark.png'), [{ x: 2, y: 2, color: darkPaper, label: 'paper' }]);
  await cdp.eval(`document.documentElement.dataset.theme = 'light'`);

  // --- Scheme comparison 1: catalog row density (56 / 48 / 44 px) ---
  await cdp.eval(`document.querySelector('.nav-btn[data-page="library"]').click()`);
  await until(cdp, `document.body.dataset.currentPage === 'library' && window.partFlowNavState().state === 'idle'`);
  const density = [];
  for (const [name, height] of [['A·舒适 56px', 56], ['B·紧凑 48px', 48], ['C·极限 44px', 44]]) {
    await cdp.eval(`(() => {
      if (!window.__cmpSheet) { window.__cmpSheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__cmpSheet]; }
      window.__cmpSheet.replaceSync('.catalog-row { height: ${height}px !important; }');
    })()`);
    await sleep(80);
    const m = await cdp.eval(`(() => {
      const rows = [...document.querySelectorAll('#catalog-window .catalog-row')];
      const vh = innerHeight;
      return { visibleRows: rows.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= vh; }).length,
        rowHeight: rows[0]?.getBoundingClientRect().height,
        minTarget: Math.min(...rows.map(r => r.getBoundingClientRect().height)),
        audit: document.documentElement.scrollWidth - innerWidth };
    })()`);
    await cdp.screenshot(path.join(COMPARE, `density-${height}.png`));
    density.push({ name, height, ...m });
  }
  report.comparisons.density = { variants: density, chosen: 'B·紧凑 48px',
    reason: '48px 满足 M3 48dp 与 WCAG 44px 底线，比 56px 同屏多 2–3 行；44px 无安全余量' };
  await cdp.eval(`document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== window.__cmpSheet); window.__cmpSheet = null`);

  // --- Scheme comparison 2: navigation locator header (inline / hero / step) ---
  const headers = [];
  const headerCss = {
    A: `.topbar { min-height: 60px; } .breadcrumb { display: flex; } .queue-header h1 { font-size: var(--type-display-size); }`,
    B: `.topbar { min-height: 48px; } .breadcrumb { display: none; } .queue-header h1 { font-size: 2.9rem; }`,
    C: `.topbar { min-height: 52px; } .breadcrumb { display: flex; } .queue-header h1 { font-size: 1.8rem; } .queue-header::before { content: '01 / 清单工作台'; font-size: 12px; color: var(--muted); }`
  };
  await cdp.eval(`document.querySelector('.nav-btn[data-page="queue"]').click()`);
  await until(cdp, `document.body.dataset.currentPage === 'queue' && window.partFlowNavState().state === 'idle'`);
  for (const [key, css] of Object.entries(headerCss)) {
    await cdp.eval(`(() => {
      if (!window.__cmpSheet) { window.__cmpSheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__cmpSheet]; }
      window.__cmpSheet.replaceSync(${JSON.stringify(css)});
    })()`);
    await sleep(80);
    const m = await cdp.eval(`(() => {
      const top = document.getElementById('topbar').getBoundingClientRect();
      const comp = document.querySelector('.composer').getBoundingClientRect();
      return { topbarHeight: Math.round(top.height), composerTop: Math.round(comp.top),
        breadcrumbVisible: getComputedStyle(document.querySelector('.breadcrumb')).display !== 'none',
        overlap: document.documentElement.scrollWidth > innerWidth };
    })()`);
    await cdp.screenshot(path.join(COMPARE, `header-${key}.png`));
    headers.push({ name: `方案 ${key}`, ...m });
  }
  report.comparisons.header = { variants: headers, chosen: '方案 A',
    reason: '面包屑常驻且页标题不挤占首屏，清单输入框起始位置与方案 C 接近但层级更清楚' };
  await cdp.eval(`document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== window.__cmpSheet); window.__cmpSheet = null`);

  // --- Scheme comparison 3: scan focus layout (dock visible / dock hidden / large QR) ---
  await cdp.eval(`document.querySelector('.nav-btn[data-page="scan"]').click()`);
  await until(cdp, `document.body.dataset.currentPage === 'scan' && window.partFlowNavState().state === 'idle'`);
  const scans = [];
  const scanCss = {
    A: `.scan-frame { width: min(100%, 46dvh, 420px); } .dock { display: grid; }`,
    B: `.scan-frame { width: min(100%, 56dvh, 460px); } .dock { display: none; }`,
    C: `.scan-frame { width: min(100%, 54dvh, 460px); } .dock { display: grid; } .scan-top { margin-top: 4px; }`
  };
  for (const [key, css] of Object.entries(scanCss)) {
    await cdp.eval(`(() => {
      if (!window.__cmpSheet) { window.__cmpSheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__cmpSheet]; }
      window.__cmpSheet.replaceSync(${JSON.stringify(css)});
    })()`);
    await sleep(80);
    const m = await cdp.eval(`(() => {
      const f = document.querySelector('.scan-frame')?.getBoundingClientRect();
      const next = document.getElementById('advance')?.getBoundingClientRect();
      return { qrSize: f ? Math.round(f.width) : 0,
        advanceVisible: Boolean(next && next.bottom <= innerHeight),
        advanceBottom: next ? Math.round(next.bottom) : 0,
        dockVisible: getComputedStyle(document.getElementById('dock')).display !== 'none' };
    })()`);
    await cdp.screenshot(path.join(COMPARE, `scan-${key}.png`));
    scans.push({ name: `方案 ${key}`, ...m });
  }
  report.comparisons.scan = { variants: scans, chosen: '方案 A',
    reason: '三方案二维码均为 388px（受容器宽度限制）；A 保留四页 Dock 与手势定位联动，确认按钮底边 711px 完全在首屏内' };
  await cdp.eval(`document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== window.__cmpSheet); window.__cmpSheet = null`);

  fs.writeFileSync(path.join(OUT, 'visual.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
  server.close();

  // Hard assertions: zero overlap, zero horizontal overflow, target floor, pixel accuracy.
  for (const [key, audit] of Object.entries(report.audits)) {
    assert.equal(audit.problems.length, 0, `${key}: ${audit.problems.join('; ')}`);
    assert.ok(audit.horizontalOverflow <= 0, `${key}: horizontal overflow ${audit.horizontalOverflow}`);
    assert.equal(audit.smallTargets.length, 0, `${key}: small targets ${JSON.stringify(audit.smallTargets)}`);
    assert.equal(audit.clipped.length, 0, `${key}: clipped text ${JSON.stringify(audit.clipped)}`);
  }
  assert.equal(report.pixels.light.failures.length, 0, 'light pixel mismatch');
  assert.equal(report.pixels.dark.failures.length, 0, 'dark pixel mismatch');
  console.log('VISUAL PASS');
}

main().catch(e => { console.error(e); process.exit(1); });
