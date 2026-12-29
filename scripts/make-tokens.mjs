#!/usr/bin/env node
// Single source for design tokens (标定 · DATUM 3.0). Reads tokens/spec.json, derives OKLCH
// palettes with guaranteed contrast, samples spring physics into CSS linear() curves, and
// writes src/assets/tokens.css + src/assets/tokens.js.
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
// Tune a foreground L until the required contrast against bg is met.
function fit(fg, bgRgb, min, mode, step = 0.004) {
  let L = fg.L, C = fg.C, H = fg.H;
  let best = oklchToSrgb(L, C, H);
  for (let i = 0; i < 240; i++) {
    if (contrast(best, bgRgb) >= min) break;
    L += mode === 'light' ? -step : step;
    if (L < 0.03 || L > 0.995) break;
    best = oklchToSrgb(L, C, H);
  }
  return { ...fg, L, hex: hex(best) };
}

function buildPalette(name, anchor, mode) {
  const H = anchor.hue, C = anchor.chroma, light = mode === 'light';
  const st = spec.status;
  // Neutral surfaces carry only a whisper of the palette hue: instrument grey with atmosphere.
  const raw = light ? {
    paper: { L: 0.966, C: C * 0.055, H },
    surface: { L: 0.992, C: C * 0.022, H },
    layer: { L: 0.938, C: C * 0.13, H },
    'layer-2': { L: 0.896, C: C * 0.19, H },
    ink: { L: 0.185, C: C * 0.14, H },
    muted: { L: 0.42, C: C * 0.17, H },
    subtle: { L: 0.50, C: C * 0.15, H },
    border: { L: 0.855, C: C * 0.17, H },
    line: { L: 0.585, C: C * 0.22, H },
    primary: { L: 0.445, C: C, H },
    'on-primary': { L: 0.985, C: C * 0.04, H },
    tonal: { L: 0.905, C: C * 0.42, H },
    'on-tonal': { L: 0.24, C: C * 0.26, H },
    hero: { L: 0.865, C: C * 0.56, H },
    'on-hero': { L: 0.205, C: C * 0.24, H },
    focus: { L: 0.38, C: C * 1.05, H },
    warm: { L: 0.915, C: st.warn.chroma, H: st.warn.hue },
    'warm-ink': { L: 0.27, C: st.warn.chroma * 0.8, H: st.warn.hue },
    error: { L: 0.455, C: st.danger.chroma, H: st.danger.hue },
    'error-soft': { L: 0.93, C: st.danger.chroma * 0.32, H: st.danger.hue },
    success: { L: 0.43, C: st.success.chroma, H: st.success.hue },
    'success-soft': { L: 0.93, C: st.success.chroma * 0.32, H: st.success.hue },
    info: { L: 0.45, C: st.info.chroma, H: st.info.hue },
    'info-soft': { L: 0.93, C: st.info.chroma * 0.32, H: st.info.hue }
  } : {
    paper: { L: 0.145, C: C * 0.09, H },
    surface: { L: 0.19, C: C * 0.11, H },
    layer: { L: 0.24, C: C * 0.13, H },
    'layer-2': { L: 0.29, C: C * 0.15, H },
    ink: { L: 0.955, C: C * 0.04, H },
    muted: { L: 0.765, C: C * 0.09, H },
    subtle: { L: 0.68, C: C * 0.09, H },
    border: { L: 0.325, C: C * 0.14, H },
    line: { L: 0.56, C: C * 0.17, H },
    primary: { L: 0.80, C: C * 0.9, H },
    'on-primary': { L: 0.175, C: C * 0.2, H },
    tonal: { L: 0.305, C: C * 0.44, H },
    'on-tonal': { L: 0.915, C: C * 0.15, H },
    hero: { L: 0.80, C: C * 0.56, H },
    'on-hero': { L: 0.185, C: C * 0.2, H },
    focus: { L: 0.83, C: C * 0.95, H },
    warm: { L: 0.33, C: st.warn.chroma * 0.8, H: st.warn.hue },
    'warm-ink': { L: 0.92, C: st.warn.chroma * 0.7, H: st.warn.hue },
    error: { L: 0.775, C: st.danger.chroma * 0.85, H: st.danger.hue },
    'error-soft': { L: 0.28, C: st.danger.chroma * 0.4, H: st.danger.hue },
    success: { L: 0.78, C: st.success.chroma * 0.85, H: st.success.hue },
    'success-soft': { L: 0.27, C: st.success.chroma * 0.4, H: st.success.hue },
    info: { L: 0.78, C: st.info.chroma * 0.85, H: st.info.hue },
    'info-soft': { L: 0.27, C: st.info.chroma * 0.4, H: st.info.hue }
  };
  const rgb = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, oklchToSrgb(v.L, v.C, v.H)]));
  const fitTo = (fg, bg, min) => {
    const result = fit(raw[fg], rgb[bg], min, mode);
    raw[fg] = result;
    rgb[fg] = oklchToSrgb(result.L, result.C, result.H);
  };
  // Text: AAA body (>=7:1), AA secondary (>=4.5:1); status text on both canvas and its soft fill.
  for (const bg of ['paper', 'surface', 'layer', 'layer-2']) fitTo('ink', bg, 7);
  for (const bg of ['paper', 'surface', 'layer']) { fitTo('muted', bg, 4.5); fitTo('subtle', bg, 4.5); }
  for (const bg of ['paper', 'surface', 'layer']) fitTo('primary', bg, 4.5);
  fitTo('on-primary', 'primary', 4.5);
  fitTo('on-tonal', 'tonal', 4.5);
  fitTo('on-hero', 'hero', 4.5);
  fitTo('warm-ink', 'warm', 4.5);
  for (const bg of ['paper', 'surface', 'layer', 'error-soft']) fitTo('error', bg, 4.5);
  for (const bg of ['paper', 'surface', 'layer', 'success-soft']) fitTo('success', bg, 4.5);
  for (const bg of ['paper', 'surface', 'layer', 'info-soft']) fitTo('info', bg, 4.5);
  for (const bg of ['paper', 'surface', 'layer']) { fitTo('focus', bg, 3); fitTo('line', bg, 3); }
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.hex || hex(oklchToSrgb(v.L, v.C, v.H))]));
}

// Sample a damped spring (displacement 1, zero initial velocity) into a CSS linear() curve.
function sampleSpring({ stiffness, damping, mass }) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const wd = w0 * Math.sqrt(Math.max(1e-6, 1 - zeta * zeta));
  const x = t => 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(Math.max(1e-6, 1 - zeta * zeta))) * Math.sin(wd * t));
  // Settle time: first time after which |x-1| stays under 0.0015.
  let settle = 0.05;
  for (let t = 0.05; t < 2; t += 0.005) {
    if (Math.abs(x(t) - 1) > 0.0015) settle = t + 0.005;
  }
  settle = Math.max(0.15, Math.min(0.8, settle));
  const stops = [];
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    const v = i === n ? 1 : Math.max(0, Math.min(1.08, x(p * settle)));
    stops.push(i === 0 ? '0' : i === n ? '1' : `${+v.toFixed(4)} ${+(p * 100).toFixed(1)}%`);
  }
  return { css: `linear(${stops.join(', ')})`, duration: Math.round(settle * 1000) };
}

const sets = {};
for (const [name, anchor] of Object.entries(spec.palettes)) {
  sets[name] = { light: buildPalette(name, anchor, 'light'), dark: buildPalette(name, anchor, 'dark') };
}

const spring = sampleSpring(spec.motion.spring);
const springSoft = sampleSpring(spec.motion.springSoft);
const motion = {
  ...spec.motion,
  spring: { ...spec.motion.spring, ...spring },
  springSoft: { ...spec.motion.springSoft, ...springSoft }
};

const lines = [
  `/* Generated by scripts/make-tokens.mjs from tokens/spec.json — ${spec.name} ${spec.version}. Do not edit by hand. */`,
  ':root {',
  '  color-scheme: light;',
  ...Object.entries(sets.olive.light).map(([k, v]) => `  --${k}: ${v};`),
  ...spec.space.map((v, i) => `  --space-${i}: ${v}px;`),
  ...Object.entries(spec.radius).map(([k, v]) => `  --radius-${k}: ${v}px;`),
  ...Object.entries(spec.type).map(([k, [size, lh, weight, tracking]]) =>
    `  --type-${k}-size: ${size};\n  --type-${k}-lh: ${lh};\n  --type-${k}-weight: ${weight};\n  --type-${k}-tracking: ${tracking}em;`),
  ...Object.entries(spec.motion).filter(([, v]) => v.duration).map(([k, v]) => `  --motion-${k}: ${v.duration}ms;`),
  ...Object.entries(spec.motion).filter(([, v]) => v.duration).map(([k, v]) => `  --ease-${k}: cubic-bezier(${v.curve.join(', ')});`),
  `  --ease-spring: ${spring.css};`,
  `  --ease-spring-soft: ${springSoft.css};`,
  `  --motion-spring: ${spring.duration}ms;`,
  `  --motion-spring-soft: ${springSoft.duration}ms;`,
  `  --touch-min: ${spec.touch.min}px;`,
  `  --touch-preferred: ${spec.touch.preferred}px;`,
  `  --touch-gap: ${spec.touch.gap}px;`,
  ...Object.entries(spec.z).map(([k, v]) => `  --z-${k}: ${v};`),
  ...Object.entries(spec.heights).map(([k, v]) => `  --h-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}: ${v};`),
  '  --font-display: "Barlow Condensed", "Roboto Condensed", "Noto Sans CJK SC", "PingFang SC", "Noto Sans SC", system-ui, sans-serif;',
  '  --font-sans: "Geist", "Noto Sans CJK SC", "PingFang SC", "Noto Sans SC", system-ui, -apple-system, sans-serif;',
  '  --font-mono: "IBM Plex Mono", ui-monospace, "Roboto Mono", "SF Mono", "Noto Sans Mono CJK SC", monospace;',
  '  --qr-bg: #FFFFFF;',
  '  --qr-ink: #000000;',
  '  --hairline: 1px;',
  '  --group-gap: 12px;',
  '  --card-pad: 16px;',
  '  --row-pad: 8px;',
  '  --gutter: 14px;',
  '  --shadow-sheet: 0 24px 64px -16px rgb(0 0 0 / 32%), 0 2px 8px rgb(0 0 0 / 10%);',
  '  --shadow-pop: 0 10px 28px -10px rgb(0 0 0 / 28%), 0 1px 3px rgb(0 0 0 / 12%);',
  '}'
];
for (const mode of ['light', 'dark']) {
  for (const name of Object.keys(spec.palettes)) {
    lines.push(`:root[data-theme="${mode}"][data-palette="${name}"] {`);
    lines.push(`  color-scheme: ${mode};`);
    for (const [k, v] of Object.entries(sets[name][mode])) lines.push(`  --${k}: ${v};`);
    if (mode === 'dark') {
      lines.push('  --shadow-sheet: 0 28px 72px -16px rgb(0 0 0 / 70%), 0 2px 8px rgb(0 0 0 / 40%);');
      lines.push('  --shadow-pop: 0 12px 32px -10px rgb(0 0 0 / 65%), 0 1px 3px rgb(0 0 0 / 40%);');
    }
    lines.push('}');
  }
}
lines.push(':root[data-density="compact"] { --group-gap: 8px; --card-pad: 12px; --row-pad: 6px; }');
lines.push(':root[data-textsize="large"] { font-size: 112.5%; }');
lines.push('@media (prefers-reduced-motion: reduce) { :root { --motion-press: 0ms; --motion-state: 0ms; --motion-enter: 0ms; --motion-geometry: 0ms; --motion-sheet: 0ms; --motion-odometer: 0ms; --motion-spring: 0ms; --motion-spring-soft: 0ms; } }');
lines.push('@media (prefers-contrast: more) { :root, :root[data-theme][data-palette] { --border: var(--line); } }');
const css = lines.join('\n') + '\n';

const mirror = {
  name: spec.name, version: spec.version,
  motion, touch: spec.touch, z: spec.z, heights: spec.heights,
  type: spec.type, palettes: sets
};
const js = `/* Generated by scripts/make-tokens.mjs. Runtime physics + palette mirror. */\nwindow.PartFlowTokens = ${JSON.stringify(mirror, null, 2)};\n`;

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
console.log('spring', spring.duration + 'ms', 'soft', springSoft.duration + 'ms');
for (const [mode, name] of [['light', 'olive'], ['dark', 'olive'], ['light', 'clay'], ['dark', 'indigo']]) {
  console.log(mode, name, JSON.stringify(sets[name][mode]));
}
