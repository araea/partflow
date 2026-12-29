#!/usr/bin/env python3
"""Verify WCAG 2.2 contrast for every generated palette role pair."""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CSS = (ROOT / 'src/assets/tokens.css').read_text()

PAIRS = [
    ('ink', 'paper', 7), ('ink', 'surface', 7), ('ink', 'layer', 7), ('ink', 'layer-2', 7),
    ('muted', 'paper', 4.5), ('muted', 'surface', 4.5), ('muted', 'layer', 4.5),
    ('subtle', 'paper', 4.5), ('subtle', 'surface', 4.5), ('subtle', 'layer', 4.5),
    ('primary', 'paper', 4.5), ('primary', 'surface', 4.5), ('primary', 'layer', 4.5),
    ('on-primary', 'primary', 4.5), ('on-tonal', 'tonal', 4.5), ('on-hero', 'hero', 4.5),
    ('warm-ink', 'warm', 4.5),
    ('error', 'paper', 4.5), ('error', 'surface', 4.5), ('error', 'layer', 4.5), ('error', 'error-soft', 4.5),
    ('success', 'paper', 4.5), ('success', 'surface', 4.5), ('success', 'layer', 4.5), ('success', 'success-soft', 4.5),
    ('info', 'paper', 4.5), ('info', 'surface', 4.5), ('info', 'layer', 4.5), ('info', 'info-soft', 4.5),
    ('focus', 'paper', 3), ('focus', 'surface', 3), ('focus', 'layer', 3),
    ('line', 'paper', 3), ('line', 'surface', 3), ('line', 'layer', 3),
]

def rgb(value):
    value = value.strip().lstrip('#')
    return [int(value[i:i+2], 16) / 255 for i in (0, 2, 4)]

def lin(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

def lum(c):
    r, g, b = [lin(v) for v in c]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def ratio(a, b):
    x, y = lum(a), lum(b)
    return (max(x, y) + 0.05) / (min(x, y) + 0.05)

blocks = re.findall(r':root\[data-theme="(\w+)"\]\[data-palette="(\w+)"\] \{([^}]*)\}', CSS)
sets = {}
for mode, palette, body in blocks:
    sets[(mode, palette)] = dict(re.findall(r'--([\w-]+):\s*(#[0-9A-Fa-f]{6})', body))

failures = []
report = {}
for key, colors in sorted(sets.items()):
    rows = []
    for fg, bg, min_r in PAIRS:
        r = ratio(rgb(colors[fg]), rgb(colors[bg]))
        rows.append({'pair': f'{fg}/{bg}', 'ratio': round(r, 2), 'min': min_r})
        if r + 1e-6 < min_r:
            failures.append((key, fg, bg, round(r, 2), min_r))
    report['/'.join(key)] = {'pairs': len(rows), 'min_ratio': min(x['ratio'] for x in rows)}

out = ROOT / 'docs/evidence/contrast.json'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({'sets': report, 'failures': failures}, ensure_ascii=False, indent=2) + '\n')
for key, info in report.items():
    print(f'{key}: {info["pairs"]} pairs, min {info["min_ratio"]:.2f}:1')
if failures:
    for f in failures:
        print('FAIL', f, file=sys.stderr)
    sys.exit(1)
print(f'PASS {len(sets)} sets x {len(PAIRS)} pairs')
