#!/usr/bin/env python3
"""Sample exact pixels from Chromium screenshots and compare against expected token colors."""
import json
import sys
from PIL import Image

shot, spec_file = sys.argv[1], sys.argv[2]
image = Image.open(shot).convert('RGB')
spec = json.loads(open(spec_file).read())
failures = []
for item in spec:
    x, y = item['x'], item['y']
    actual = image.getpixel((x, y))
    expected = tuple(int(item['color'][i:i+2], 16) for i in (1, 3, 5))
    delta = max(abs(a - b) for a, b in zip(actual, expected))
    if delta > item.get('tolerance', 2):
        failures.append({**item, 'actual': '#%02X%02X%02X' % actual, 'delta': delta})
print(json.dumps({'shot': shot, 'samples': len(spec), 'failures': failures}, ensure_ascii=False))
sys.exit(1 if failures else 0)
