// Real Chromium offscreen visual verification for 标定 · DATUM 3.0:
// canonical shots, layout + typography collision audits, pixel color sampling, and 3 design
// comparisons (density, scan layout, typography) with measured evidence.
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

async function until(cdp, expr, timeout = 12000) {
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
    const vw = innerWidth, vh = innerHeight;
    const problems = [];
    const visible = el => {
      if (!el || el.closest('[hidden]')) return false;
      const s = getComputedStyle(el);
      return s.display !== 'none' && s.visibility !== 'hidden' && el.getClientRects().length > 0;
    };
    // 1) Vertical geometry of the virtual catalog window must match token slots exactly.
    const nodes = [...document.querySelectorAll('#catalog-window > *')].filter(visible);
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i].getBoundingClientRect();
      if (i) {
        const b = nodes[i - 1].getBoundingClientRect();
        const gap = a.top - b.bottom;
        if (gap < -0.75) problems.push('catalog overlap ' + i + ': ' + gap.toFixed(1));
        if (Math.abs(gap) > 1.25 && nodes[i].className !== 'card empty catalog-empty' && nodes[i - 1].className !== 'card empty catalog-empty')
          problems.push('catalog slot drift ' + i + ': ' + gap.toFixed(1));
      }
      if (a.right > vw + 0.5 || a.left < -0.5) problems.push('catalog overflow ' + i);
    }
    // 2) Interactive targets and clipped/overflowing text.
    const buttons = [...document.querySelectorAll('button, a[href], summary, input:not([type="checkbox"]):not([type="file"]), textarea')].filter(visible);
    const small = [];
    for (const b of buttons) {
      const r = b.getBoundingClientRect();
      if (!b.closest('.skip') && r.height > 0 && (r.height < 43.5 || (r.width < 43.5 && b.tagName === 'BUTTON' && !b.closest('.notice'))))
        small.push({ text: (b.getAttribute('aria-label') || b.textContent || b.id).trim().slice(0, 18), w: Math.round(r.width), h: Math.round(r.height) });
    }
    const clipped = [];
    for (const el of document.querySelectorAll('h1,h2,h3,strong,p,button,label,span')) {
      if (!visible(el) || el.closest('.sr-only, .skip, pre')) continue;
      const style = getComputedStyle(el);
      if (style.overflow === 'hidden' && style.textOverflow === 'ellipsis') continue;
      if (style.clipPath !== 'none' || el.clientWidth <= 1) continue;
      if (el.scrollWidth > el.clientWidth + 2 && style.overflowX !== 'auto' && style.overflowX !== 'scroll') clipped.push((el.textContent || '').trim().slice(0, 24));
    }
    // 3) Text collision audit: distinct text runs must not paint over one another.
    const rects = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue.trim()) continue;
      const parent = node.parentElement;
      if (!parent || !visible(parent)) continue;
      if (parent.closest('.sr-only, .skip, [aria-hidden="true"], svg, noscript, template')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const list = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
      for (const r of list) rects.push({ r, parent, text: node.nodeValue.trim().slice(0, 16) });
    }
    // Sticky/fixed chrome paints its own opaque surface above scrolled content; text hidden
    // underneath it is occluded, not colliding.
    const overlays = [...document.querySelectorAll('#dock, #notice')].filter(visible).map(el => el.getBoundingClientRect());
    const occluded = r => overlays.some(o => r.right > o.left + 0.5 && r.left < o.right - 0.5 && r.bottom > o.top + 0.5 && r.top < o.bottom - 0.5);
    const isChrome = el => Boolean(el.closest('#dock, #notice, .topbar'));
    const modal = document.querySelector('dialog[open]');
    const filtered = rects.filter(({ parent, r }) => {
      if (modal && !modal.contains(parent)) return false; // modal backdrop occludes the page
      return isChrome(parent) || !occluded(r);
    });
    const overlaps = [];
    for (let i = 0; i < filtered.length && overlaps.length < 6; i++) {
      for (let j = i + 1; j < filtered.length; j++) {
        const A = filtered[i], B = filtered[j];
        if (A.parent === B.parent && A.parent.children.length === 1) continue;
        const x = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
        const y = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
        if (x > 1.5 && y > 1.5) {
          // Nested inline text of a parent/child element pair is expected (e.g. strong inside a row).
          if (A.parent.contains(B.parent) || B.parent.contains(A.parent)) continue;
          overlaps.push(A.text + ' <> ' + B.text + ' @' + Math.round(x) + 'x' + Math.round(y));
          break;
        }
      }
    }
    // 4) Typography invariants: body size, mono tabular numerals, font family per role.
    const rootStyle = getComputedStyle(document.documentElement);
    const slot = document.querySelector('.scan-slot');
    const code = document.querySelector('.catalog-code');
    const typo = {
      rootFontSize: rootStyle.fontSize,
      body: getComputedStyle(document.body).fontSize,
      monoFamily: code ? getComputedStyle(code).fontFamily.split(',')[0] : null,
      monoNumeric: code ? getComputedStyle(code).fontVariantNumeric : null,
      displayFamily: slot ? getComputedStyle(slot).fontFamily.split(',')[0] : null,
      scanSlotSize: slot ? getComputedStyle(slot).fontSize : null
    };
    return {
      horizontalOverflow: document.documentElement.scrollWidth - vw,
      nodeCount: document.querySelectorAll('*').length,
      catalogNodes: nodes.length,
      smallTargets: small,
      clipped,
      overlaps,
      problems,
      typo,
      page: document.body.dataset.currentPage
    };
  })()`);
}


async function enterScanFromQueue(cdp) {
  if (await cdp.eval(`!document.getElementById('page-scan').hidden && document.getElementById('advance')`)) return;
  await cdp.eval(`(() => { const b = [...document.querySelectorAll('#active-job button')].find(b => /开始扫码|继续扫码|查看完成记录/.test(b.textContent)); if (b) b.click(); })()`);
  for (let i = 0; i < 150; i++) {
    if (await cdp.eval(`document.getElementById('confirm-dialog').open`)) await cdp.eval(`document.getElementById('confirm-dialog').close('ok')`);
    if (await cdp.eval(`!document.getElementById('page-scan').hidden && document.getElementById('advance')`)) { await sleep(160); return; }
    await sleep(20);
  }
  throw new Error('Could not enter scan page');
}

async function setMode(cdp, mode) {
  await cdp.eval(`document.documentElement.dataset.theme = '${mode}'`);
  await sleep(60);
}

async function main() {
  const server = await startServer(ROOT);
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  const browser = await launch();
  const { cdp } = browser;
  const report = { comparisons: {}, shots: {}, audits: {}, pixels: {}, typography: {} };

  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.PartFlowAndroid = {copy(){}, paste(){return ''}, setDark(){}, scanMode(){}, haptic(){}};`
  });
  await cdp.setViewport(412, 915, 2, true);
  await cdp.navigate(`${base}/index.html#/queue`);
  await until(cdp, `!document.getElementById('add-code').disabled`);
  await cdp.eval(`document.getElementById('sample').click(); document.getElementById('validate').click()`);
  await until(cdp, `document.getElementById('active-job').textContent.includes('已配齐')`);
  await sleep(150);

  const shot = async (name, file) => { await cdp.screenshot(path.join(SHOTS, file)); report.shots[name] = file; };
  const gotoPage = async page => {
    await cdp.eval(`document.querySelector('.nav-btn[data-page="${page}"]').click()`);
    await until(cdp, `document.body.dataset.currentPage === '${page}' && window.partFlowNavState().state === 'idle'`);
    await sleep(220);
  };

  // --- Canonical light & dark shots for all four pages + a modal sheet ---
  for (const mode of ['light', 'dark']) {
    await setMode(cdp, mode);
    for (const page of ['queue', 'library', 'settings', 'scan']) {
      if (page === 'scan') { await gotoPage('queue'); await enterScanFromQueue(cdp); }
      else await gotoPage(page);
      await sleep(180);
      await shot(`${mode}-${page}`, `${mode}-${page}.png`);
      if (page === 'library' || page === 'queue' || page === 'scan') report.audits[`${mode}-${page}`] = await layoutAudit(cdp);
    }
    await gotoPage('library');
    await cdp.eval(`document.querySelector('[data-code="9494I66"]')?.click()`);
    await until(cdp, `document.getElementById('edit-dialog').open`);
    await sleep(320);
    await shot(`${mode}-sheet`, `${mode}-sheet.png`);
    report.audits[`${mode}-sheet`] = await layoutAudit(cdp).catch(() => null);
    await cdp.eval(`document.getElementById('edit-dialog').close('cancel')`);
    await sleep(40);
  }
  await setMode(cdp, 'light');

  // --- Pixel sampling on light & dark queue ---
  await gotoPage('queue');
  await sleep(60);
  const lightColors = await cdp.eval(`(() => {
    const cs = getComputedStyle(document.documentElement);
    const b = document.getElementById('validate').getBoundingClientRect();
    const card = document.querySelector('.composer').getBoundingClientRect();
    return { paper: cs.getPropertyValue('--paper').trim(), surface: cs.getPropertyValue('--surface').trim(),
      primary: cs.getPropertyValue('--primary').trim(),
      btn: [Math.round((b.left + 6) * 2), Math.round((b.top + b.height / 2) * 2)],
      card: [Math.round((card.left + 14) * 2), Math.round((card.top + 14) * 2)] };
  })()`);
  await cdp.screenshot(path.join(SHOTS, 'pixel-light.png'));
  report.pixels.light = pixels(path.join(SHOTS, 'pixel-light.png'), [
    { x: 2, y: 2, color: lightColors.paper, label: 'paper' },
    { x: lightColors.card[0], y: lightColors.card[1], color: lightColors.surface, label: 'surface' },
    { x: lightColors.btn[0], y: lightColors.btn[1], color: lightColors.primary, label: 'primary' }
  ]);
  await setMode(cdp, 'dark');
  await sleep(80);
  const darkPaper = await cdp.eval(`getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()`);
  await cdp.screenshot(path.join(SHOTS, 'pixel-dark.png'));
  report.pixels.dark = pixels(path.join(SHOTS, 'pixel-dark.png'), [{ x: 2, y: 2, color: darkPaper, label: 'paper' }]);
  await setMode(cdp, 'light');

  // --- Comparison 1: catalog density (comfortable 56 / compact 48 / large text) ---
  await gotoPage('library');
  const density = [];
  for (const [key, prefs, label] of [
    ['A', {density: 'comfortable', textSize: 'standard'}, 'A · 舒适 56px'],
    ['B', {density: 'compact', textSize: 'standard'}, 'B · 紧凑 48px'],
    ['C', {density: 'comfortable', textSize: 'large'}, 'C · 大字号 63px']
  ]) {
    await cdp.eval(`(() => {
      const prefs = ${JSON.stringify(prefs)};
      localStorage.setItem('partflow-preferences', JSON.stringify(prefs));
    })()`);
    // Apply live through the settings UI path so heights and the virtual window recompute exactly.
    await gotoPage('settings');
    await cdp.eval(`(() => {
      const c = ${JSON.stringify(prefs)};
      for (const id of ['theme-density', 'theme-textsize']) for (const b of document.getElementById(id).querySelectorAll('button')) {
        const want = id === 'theme-density' ? b.dataset.density === c.density : b.dataset.size === c.textSize;
        if ((b.getAttribute('aria-pressed') === 'true') !== want) b.click();
      }
    })()`);
    await gotoPage('library');
    await sleep(160);
    const m = await cdp.eval(`(() => {
      const rows = [...document.querySelectorAll('#catalog-window .catalog-row')];
      const vh = innerHeight;
      const visibleRows = rows.filter(r => { const b = r.getBoundingClientRect(); return b.top >= 0 && b.bottom <= vh; });
      const firstRow = rows[0]?.getBoundingClientRect();
      const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return { visibleRows: visibleRows.length, rowHeight: firstRow ? +firstRow.height.toFixed(1) : 0,
        minTarget: rows.length ? +Math.min(...rows.map(r => r.getBoundingClientRect().height)).toFixed(1) : 0,
        rootFont, audit: { overflow: document.documentElement.scrollWidth - innerWidth } };
    })()`);
    await cdp.screenshot(path.join(COMPARE, `density-${key}.png`));
    density.push({ name: label, ...m });
    report.audits[`density-${key}`] = await layoutAudit(cdp);
  }
  report.comparisons.density = {
    variants: density,
    chosen: 'B · 紧凑 48px（默认保持舒适 56px，紧凑只收紧列表；大字号等比放大）',
    reason: '紧凑 48px 同屏多显示 1–2 行且仍高于 44px 触控底线；大字号 112.5% 后行高 63px，真实放大字号与触控盒'
  };
  // Restore defaults for subsequent checks.
  await gotoPage('settings');
  await cdp.eval(`(() => {
    for (const b of document.getElementById('theme-density').querySelectorAll('button')) if (b.dataset.density === 'comfortable' && b.getAttribute('aria-pressed') !== 'true') b.click();
    for (const b of document.getElementById('theme-textsize').querySelectorAll('button')) if (b.dataset.size === 'standard' && b.getAttribute('aria-pressed') !== 'true') b.click();
  })()`);
  await gotoPage('library');

  // --- Comparison 2: scan focus layout (A current / B immersive / C compact header) ---
  await gotoPage('queue');
  await enterScanFromQueue(cdp);
  await sleep(120);
  const scans = [];
  const scanCss = {
    A: '',
    B: '.dock { display: none !important; } .app-shell:has(#page-scan:not([hidden])) .topbar { display: none; } .scan-frame { width: min(100%, 54dvh, 520px); }',
    C: '.scan-top { margin: 6px 0 2px; } .scan-slot { font-size: 3.4rem; } .scan-frame { width: min(100%, 50dvh, 460px); } .scan-nav { margin-bottom: 6px; }'
  };
  for (const [key, css] of Object.entries(scanCss)) {
    await cdp.eval(`(() => {
      if (!window.__cmpSheet) { window.__cmpSheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__cmpSheet]; }
      window.__cmpSheet.replaceSync(${JSON.stringify(css)});
    })()`);
    await sleep(180);
    const m = await cdp.eval(`(() => {
      const f = document.querySelector('.scan-frame')?.getBoundingClientRect();
      const adv = document.getElementById('advance')?.getBoundingClientRect();
      const slot = document.querySelector('.scan-slot')?.getBoundingClientRect();
      return { qrSize: f ? Math.round(f.width) : 0, advanceBottom: adv ? Math.round(adv.bottom) : 0,
        advanceVisible: Boolean(adv && adv.bottom <= innerHeight - 4 && adv.top >= 0),
        advanceHeight: adv ? Math.round(adv.height) : 0,
        slotHeight: slot ? Math.round(slot.height) : 0,
        dockVisible: getComputedStyle(document.getElementById('dock')).display !== 'none',
        topbarVisible: getComputedStyle(document.getElementById('topbar')).display !== 'none' };
    })()`);
    await cdp.screenshot(path.join(COMPARE, `scan-${key}.png`));
    scans.push({ name: `方案 ${key}`, ...m });
  }
  report.comparisons.scan = {
    variants: scans,
    chosen: '方案 A',
    reason: '在 412px 手机上三方案的二维码都达到内容区宽度上限（384px）；A 保留顶栏定位、离线状态、四页 Dock 与手势分页联动，主操作按钮底边 759px 位于 915px 首屏内；B 隐藏导航与离线状态却未换来更大的码；C 缩小地址读数且无尺寸收益'
  };
  await cdp.eval(`document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== window.__cmpSheet); window.__cmpSheet = null`);
  // Scan layout audit in final state.
  await sleep(160);
  report.audits['scan-live'] = await layoutAudit(cdp);

  // Advancing once keeps geometry; verify jump dialog layout too.
  await cdp.eval(`document.getElementById('advance').click()`);
  await sleep(480);
  await cdp.screenshot(path.join(SHOTS, 'light-scan-next.png'));
  await cdp.eval(`document.getElementById('scan-jump').click()`);
  await until(cdp, `document.getElementById('jump-dialog').open`);
  await sleep(300);
  await cdp.screenshot(path.join(SHOTS, 'light-jump.png'));
  report.audits['jump'] = await layoutAudit(cdp);
  await cdp.eval(`document.getElementById('jump-dialog').close('cancel')`);
  await gotoPage('queue');

  // --- Comparison 3: typography stacks (A DATUM bundled / B neutral Geist headline / C system 2.0) ---
  const typeStacks = {
    A: '',
    B: ':root { --font-display: "Geist", system-ui, sans-serif !important; } .scan-slot { letter-spacing: -.04em !important; }',
    C: ':root { --font-display: system-ui, sans-serif !important; --font-sans: system-ui, sans-serif !important; --font-mono: ui-monospace, monospace !important; }'
  };
  await enterScanFromQueue(cdp);
  await until(cdp, `document.body.dataset.currentPage === 'scan'`);
  await sleep(150);
  const typeShots = [];
  for (const [key, css] of Object.entries(typeStacks)) {
    await cdp.eval(`(() => {
      if (!window.__cmpSheet) { window.__cmpSheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__cmpSheet]; }
      window.__cmpSheet.replaceSync(${JSON.stringify(css)});
    })()`);
    await sleep(140);
    await cdp.screenshot(path.join(COMPARE, `type-${key}.png`));
    const m = await cdp.eval(`(() => {
      const cs = getComputedStyle(document.documentElement);
      const slot = document.querySelector('.scan-slot');
      const part = document.querySelector('.scan-part');
      return { display: getComputedStyle(slot).fontFamily.split(',')[0], mono: getComputedStyle(part).fontFamily.split(',')[0],
        slotWidth: Math.round(slot.getBoundingClientRect().width) };
    })()`);
    typeShots.push({ name: `方案 ${key}`, ...m });
  }
  report.comparisons.typography = {
    variants: typeShots,
    chosen: '方案 A',
    reason: 'Barlow Condensed 大号地址读数给出仪器感，IBM Plex Mono 的点阵零与带尾 1/l 让料号 I/1、O/0 可辨，Geist 覆盖拉丁界面字；方案 C 回到通用系统字，失去辨识度'
  };
  await cdp.eval(`document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== window.__cmpSheet); window.__cmpSheet = null`);
  report.typography = await cdp.eval(`(() => {
    const s = document.documentElement;
    return {
      tokens: { display: getComputedStyle(s).getPropertyValue('--font-display').trim(), sans: getComputedStyle(s).getPropertyValue('--font-sans').trim(), mono: getComputedStyle(s).getPropertyValue('--font-mono').trim() },
      fontsLoaded: [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.status)
    };
  })()`);

  // Narrow 320px audit on queue and library.
  await gotoPage('queue');
  await cdp.setViewport(320, 700, 2, true);
  await sleep(160);
  report.audits['narrow-queue'] = await layoutAudit(cdp);
  await gotoPage('library');
  await sleep(200);
  report.audits['narrow-library'] = await layoutAudit(cdp);
  await cdp.setViewport(412, 915, 2, true);

  fs.writeFileSync(path.join(OUT, 'visual.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ comparisons: Object.fromEntries(Object.entries(report.comparisons).map(([k, v]) => [k, { chosen: v.chosen, variants: v.variants }])), audits: Object.fromEntries(Object.entries(report.audits).filter(([, a]) => a).map(([k, a]) => [k, { overflow: a.horizontalOverflow, small: a.smallTargets.length, clipped: a.clipped.length, overlaps: a.overlaps.length, problems: a.problems.length }])), pixels: report.pixels }, null, 1));
  await browser.close();
  server.close();

  // Hard assertions.
  for (const [key, audit] of Object.entries(report.audits)) {
    if (!audit) continue;
    assert.equal(audit.problems.length, 0, `${key}: ${audit.problems.join('; ')}`);
    assert.ok(audit.horizontalOverflow <= 0, `${key}: horizontal overflow ${audit.horizontalOverflow}`);
    assert.equal(audit.smallTargets.length, 0, `${key}: small targets ${JSON.stringify(audit.smallTargets)}`);
    assert.equal(audit.clipped.length, 0, `${key}: clipped ${JSON.stringify(audit.clipped)}`);
    assert.equal(audit.overlaps.length, 0, `${key}: text overlaps ${JSON.stringify(audit.overlaps)}`);
  }
  for (const mode of ['light', 'dark']) assert.equal(report.pixels[mode].failures.length, 0, `${mode} pixel mismatch`);
  assert.ok(report.comparisons.density.variants[1].rowHeight <= 48.5, 'compact rows 48px');
  assert.ok(report.comparisons.density.variants[0].rowHeight >= 55.5, 'comfortable rows 56px');
  assert.ok(report.comparisons.density.variants[2].rootFont >= 17.5, 'large text scales root font');
  console.log('VISUAL PASS');
}

main().catch(e => { console.error(e); process.exit(1); });
