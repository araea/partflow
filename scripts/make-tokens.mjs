#!/usr/bin/env node
// Single source for design tokens. Reads tokens/spec.json, derives OKLCH palettes with
// guaranteed contrast, and writes src/assets/tokens.css + src/assets/tokens.js.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens/spec.json'), 'utf8'));

const rad = d => d * Math.PI / 180;
function oklchToSrgb(L, C, H) {
  const a = C * Math.cos(rad(H)), b = C * Math.sin(rad(H));
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  let r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  let g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  let bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  const inGamut = () => [r, g, bl].every(v => v >= -0.0005 && v <= 1.0005);
  let chroma = C;
  while (!inGamut() && chroma > 0) {
    chroma = Math.max(0, chroma - 0.002);
    const a2 = chroma * Math.cos(rad(H)), b2 = chroma * Math.sin(rad(H));
    const l2 = (L + 0.3963377774 * a2 + 0.2158037573 * b2) ** 3;
    const m2 = (L - 0.1055613458 * a2 - 0.0638541728 * b2) ** 3;
    const s2 = (L - 0.0894841775 * a2 - 1.2914855480 * b2) ** 3;
    r = +4.0767416621 * l2 - 3.3077115913 * m2 + 0.2309699292 * s2;
    g = -1.2684380046 * l2 + 2.6097574011 * m2 - 0.3413193965 * s2;
    bl = -0.0041960863 * l2 - 0.7034186147 * m2 + 1.7076147010 * s2;
  }
  const enc = v => {
    const x = Math.min(1, Math.max(0, v));
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  };
  return [enc(r), enc(g), enc(bl)];
}
const hex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const luminance = ([r, g, b]) => {
  const lin = v => { const x = Math.min(1, Math.max(0, v)); return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a, b) => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const color = (L, C, H) => oklchToSrgb(Math.min(0.99, Math.max(0.04, L)), C, H);

// Tune a foreground L until the required contrast against bg is met.
function fit(fg, bg, min, mode, step = 0.005) {
  let L = fg.L, C = fg.C, H = fg.H;
  const gc = bg.hue !== undefined ? null : bg;
  const bgRgb = Array.isArray(bg) ? bg : oklchToSrgb(bg.L, bg.C, bg.H);
  let best = oklchToSrgb(L, C, H);
  for (let i = 0; i < 190; i++) {
    if (contrast(best, bgRgb) >= min) return { ...fg, L, hex: hex(best) };
    L += mode === 'light' ? -step : step;
    if (L < 0.04 || L > 0.99) break;
    best = oklchToSrgb(L, C, H);
  }
  return { ...fg, L, hex: hex(best) };
}

function buildPalette(name, anchor, mode) {
  const H = anchor.hue, C = anchor.chroma, light = mode === 'light';
  const st = spec.status;
  const raw = light ? {
    paper: { L: 0.971, C: C * 0.11, H },
    surface: { L: 0.994, C: C * 0.04, H },
    layer: { L: 0.938, C: C * 0.24, H },
    'layer-2': { L: 0.896, C: C * 0.32, H },
    ink: { L: 0.205, C: C * 0.18, H },
    muted: { L: 0.435, C: C * 0.20, H },
    border: { L: 0.835, C: C * 0.26, H },
    line: { L: 0.555, C: C * 0.32, H },
    primary: { L: 0.425, C: C, H },
    'on-primary': { L: 0.985, C: C * 0.04, H },
    tonal: { L: 0.895, C: C * 0.46, H },
    'on-tonal': { L: 0.265, C: C * 0.28, H },
    hero: { L: 0.855, C: C * 0.60, H },
    'on-hero': { L: 0.225, C: C * 0.28, H },
    focus: { L: 0.365, C: C * 1.05, H },
    warm: { L: 0.905, C: st.warn.chroma, H: st.warn.hue },
    'warm-ink': { L: 0.285, C: st.warn.chroma * 0.85, H: st.warn.hue },
    error: { L: 0.435, C: st.danger.chroma, H: st.danger.hue },
    success: { L: 0.400, C: st.success.chroma, H: st.success.hue }
  } : {
    paper: { L: 0.155, C: C * 0.14, H },
    surface: { L: 0.205, C: C * 0.16, H },
    layer: { L: 0.255, C: C * 0.19, H },
    'layer-2': { L: 0.305, C: C * 0.21, H },
    ink: { L: 0.955, C: C * 0.05, H },
    muted: { L: 0.755, C: C * 0.11, H },
    border: { L: 0.345, C: C * 0.19, H },
    line: { L: 0.560, C: C * 0.22, H },
    primary: { L: 0.790, C: C * 0.88, H },
    'on-primary': { L: 0.190, C: C * 0.22, H },
    tonal: { L: 0.315, C: C * 0.48, H },
    'on-tonal': { L: 0.905, C: C * 0.18, H },
    hero: { L: 0.800, C: C * 0.60, H },
    'on-hero': { L: 0.195, C: C * 0.22, H },
    focus: { L: 0.820, C: C * 0.92, H },
    warm: { L: 0.335, C: st.warn.chroma * 0.85, H: st.warn.hue },
    'warm-ink': { L: 0.915, C: st.warn.chroma * 0.75, H: st.warn.hue },
    error: { L: 0.765, C: st.danger.chroma * 0.85, H: st.danger.hue },
    success: { L: 0.755, C: st.success.chroma * 0.85, H: st.success.hue }
  };
  const rgb = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, oklchToSrgb(v.L, v.C, v.H)]));
  const fitTo = (fg, bg, min) => {
    const result = fit(raw[fg], rgb[bg], min, mode);
    raw[fg] = result;
    rgb[fg] = oklchToSrgb(result.L, result.C, result.H);
  };
  // Text pairs: >= 4.5:1. Non-text (focus, interactive border): >= 3:1.
  for (const bg of ['paper', 'surface', 'layer', 'layer-2']) fitTo('ink', bg, 7);
  for (const bg of ['paper', 'surface', 'layer']) fitTo('muted', bg, 4.5);
  fitTo('on-primary', 'primary', 4.5);
  fitTo('on-tonal', 'tonal', 4.5);
  fitTo('on-hero', 'hero', 4.5);
  fitTo('warm-ink', 'warm', 4.5);
  for (const bg of ['paper', 'surface', 'layer']) fitTo('error', bg, 4.5);
  for (const bg of ['paper', 'surface', 'layer']) fitTo('focus', bg, 3);
  for (const bg of ['paper', 'surface', 'layer']) fitTo('line', bg, 3);
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.hex || hex(oklchToSrgb(v.L, v.C, v.H))]));
}

const sets = {};
for (const [name, anchor] of Object.entries(spec.palettes)) {
  sets[name] = { light: buildPalette(name, anchor, 'light'), dark: buildPalette(name, anchor, 'dark') };
}

const lines = [
  '/* Generated by scripts/make-tokens.mjs from tokens/spec.json. Do not edit by hand. */',
  ':root {',
  '  color-scheme: light;',
  ...Object.entries(sets.olive.light).map(([k, v]) => `  --${k}: ${v};`),
  ...spec.space.map((v, i) => `  --space-${i}: ${v}px;`),
  ...Object.entries(spec.radius).map(([k, v]) => `  --radius-${k}: ${v}px;`),
  ...Object.entries(spec.type).map(([k, [size, lh, weight, tracking]]) => `  --type-${k}-size: ${size};\n  --type-${k}-lh: ${lh};\n  --type-${k}-weight: ${weight};\n  --type-${k}-tracking: ${tracking}em;`),
  ...Object.entries(spec.motion).filter(([, v]) => v.duration).map(([k, v]) => `  --motion-${k}: ${v.duration}ms;`),
  `  --ease-productive: cubic-bezier(${spec.motion.state.curve.join(',')});`,
  `  --touch-min: ${spec.touch.min}px;`,
  `  --touch-preferred: ${spec.touch.preferred}px;`,
  `  --touch-gap: ${spec.touch.gap}px;`,
  `  --z-pager: ${spec.z.pager};`,
  `  --z-dock: ${spec.z.dock};`,
  `  --z-notice: ${spec.z.notice};`,
  `  --z-backdrop: ${spec.z.backdrop};`,
  `  --z-dialog: ${spec.z.dialog};`,
  '  --font-sans: system-ui, -apple-system, "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif;',
  '  --font-mono: ui-monospace, "SF Mono", "Roboto Mono", Consolas, monospace;',
  '  --shadow-sheet: 0 16px 48px rgb(0 0 0 / 18%);',
  '  --hairline: 1px;',
  '}'
];
for (const mode of ['light', 'dark']) {
  for (const name of Object.keys(spec.palettes)) {
    lines.push(`:root[data-theme="${mode}"][data-palette="${name}"] {`);
    lines.push(`  color-scheme: ${mode};`);
    for (const [k, v] of Object.entries(sets[name][mode])) lines.push(`  --${k}: ${v};`);
    lines.push('}');
  }
}
lines.push(':root { --group-gap: 12px; --card-pad: 16px; --row-pad: 8px; }');
lines.push(':root[data-density="compact"] { --group-gap: 8px; --card-pad: 12px; --row-pad: 6px; }');
lines.push('@media (prefers-reduced-motion: reduce) { :root { --motion-press: 0ms; --motion-state: 0ms; --motion-geometry: 0ms; --motion-sheet: 0ms; } }');
const css = lines.join('\n') + '\n';

const js = `/* Generated by scripts/make-tokens.mjs. Runtime physics + palette mirror. */
window.PartFlowTokens = ${JSON.stringify({ motion: spec.motion, gesture: spec.gesture, touch: spec.touch, z: spec.z, palettes: sets }, null, 2)};
`;

const cssFile = path.join(ROOT, 'src/assets/tokens.css');
const jsFile = path.join(ROOT, 'src/assets/tokens.js');
if (process.argv.includes('--check')) {
  const ok = fs.readFileSync(cssFile, 'utf8') === css && fs.readFileSync(jsFile, 'utf8') === js;
  console.log(ok ? 'tokens up to date' : 'tokens out of date');
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(cssFile, css);
fs.writeFileSync(jsFile, js);
console.log('wrote tokens.css and tokens.js');
