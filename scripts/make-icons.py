#!/usr/bin/env python3
"""Generate the complete icon matrix from one geometry. --check verifies every output."""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'src/assets/icons'
RES = ROOT / 'src/res'
RSVG = 'rsvg-convert'

BG = '#23351C'
BG2 = '#31482A'
CARD = '#EBF3CD'
CARD_BACK = '#9AB95C'
INK = '#24391C'
BEAM = '#FFC09C'

# One geometry: a QR label tilted on the sorting rail, scanned by a horizontal beam.
# Everything important sits inside the adaptive 66/108 safe zone (x,y = 21..87).
FG_SHAPES = f'''  <g transform="rotate(10 54 54)">
    <rect x="38" y="36" width="48" height="48" rx="12" fill="{CARD_BACK}"/>
    <rect x="33" y="31" width="48" height="48" rx="12" fill="{CARD}"/>
    <path stroke="{INK}" stroke-width="2.7" stroke-linejoin="round" fill="none"
      d="M40 39h11v11H40zM62 39h11v11H62zM40 61h11v11H40z"/>
    <path fill="{INK}" d="M43.5 42.5h4v4h-4zM65.5 42.5h4v4h-4zM43.5 64.5h4v4h-4zM57 57h5v5h-5zM65 57h5v5h-5zM60 65h4v4h-4zM66 64h4v5h-4z"/>
  </g>
  <path stroke="{INK}" stroke-width="6" stroke-linecap="round" d="M22 55h64"/>
  <path stroke="{BEAM}" stroke-width="3.2" stroke-linecap="round" d="M22 55h64"/>'''

MONO_SHAPES = '''  <path fill="#FFFFFF" fill-rule="evenOdd" d="M38 31h43a12 12 0 0 1 12 12v6H26v-6a12 12 0 0 1 12-12Zm-1 9h11v10H37Zm21 0h11v10H58Zm4 3h4v4h-4Zm21-3h4v4h-4Z M26 59h67v6a12 12 0 0 1-12 12H38a12 12 0 0 1-12-12Zm11 1h11v11H37Zm21 0h5v5h-5Zm8 0h5v5h-5Zm-6 8h4v4h-4Zm6-1h4v5h-4Z"/>
  <path stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round" d="M22 55h64"/>'''

def svg_icon(rounded=True, monochrome=False, maskable=False):
    if monochrome:
        return f'''<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">\n{MONO_SHAPES}\n</svg>\n'''
    clip = '  <defs><clipPath id="c"><rect width="108" height="108" rx="{22 if rounded else 0}"/></clipPath></defs>\n' if rounded else ''
    open_g = '  <g clip-path="url(#c)">\n' if rounded else ''
    close_g = '  </g>\n' if rounded else ''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">
{clip}  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{BG}"/><stop offset="1" stop-color="{BG2}"/></linearGradient></defs>
{open_g}  <rect width="108" height="108" fill="url(#bg)"/>
{FG_SHAPES}
{close_g}</svg>
'''

def rasterize(svg_path, out_path, size):
    subprocess.run([RSVG, '-w', str(size), '-h', str(size), str(svg_path), '-o', str(out_path)], check=True)

def png_size(path):
    data = path.read_bytes()
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        return None
    return int.from_bytes(data[16:20], 'big'), int.from_bytes(data[20:24], 'big')

EXPECTED = [
    ('icon-16.png', 16), ('icon-32.png', 32), ('icon-48.png', 48), ('icon-72.png', 72),
    ('apple-touch-180.png', 180), ('icon-192.png', 192), ('icon-512.png', 512), ('icon-1024.png', 1024),
    ('maskable-192.png', 192), ('maskable-512.png', 512), ('monochrome-512.png', 512)
]

def write_outputs():
    ASSETS.mkdir(parents=True, exist_ok=True)
    (ASSETS / 'favicon.svg').write_text(svg_icon(rounded=True))
    (ASSETS / 'icon.svg').write_text(svg_icon(rounded=False, maskable=True))
    (ASSETS / 'icon-maskable.svg').write_text(svg_icon(rounded=False, maskable=True))
    (ASSETS / 'icon-monochrome.svg').write_text(svg_icon(monochrome=True))
    (ROOT / 'src/assets/mark.svg').write_text(svg_icon(rounded=True))
    sources = {
        'icon': ASSETS / 'favicon.svg',
        'maskable': ASSETS / 'icon-maskable.svg',
        'monochrome': ASSETS / 'icon-monochrome.svg'
    }
    for name, size in EXPECTED:
        prefix = 'maskable' if name.startswith('maskable') else 'monochrome' if name.startswith('monochrome') else 'icon'
        rasterize(sources[prefix], ASSETS / name, size)
    # Keep Android adaptive vector drawables byte-aligned with the same geometry.
    (RES / 'drawable/ic_launcher_bg.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        f'    <path android:fillColor="{BG}" android:pathData="M0,0H108V108H0Z" />\n'
        f'    <path android:fillColor="{BG2}" android:pathData="M0,77C30,50 61,31 108,27V108H0Z" />\n'
        f'    <path android:fillColor="{BG}" android:pathData="M0,100C43,97 81,74 108,59V108H0Z" />\n'
        '</vector>\n')
    (RES / 'drawable/ic_launcher_fg.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        f'    <group android:pivotX="54" android:pivotY="54" android:rotation="10">\n'
        f'        <path android:fillColor="{CARD_BACK}" android:pathData="M50,36H74C81.7,36 88,42.3 88,50V74C88,81.7 81.7,88 74,88H50C42.3,88 36,81.7 36,74V50C36,42.3 42.3,36 50,36Z" />\n'
        f'        <path android:fillColor="{CARD}" android:pathData="M45,31H69C76.7,31 83,37.3 83,45V69C83,76.7 76.7,83 69,83H45C37.3,83 31,76.7 31,69V45C31,37.3 37.3,31 45,31Z" />\n'
        f'        <path android:strokeColor="{INK}" android:strokeWidth="2.7" android:strokeLineJoin="round" android:pathData="M40,39H51V50H40ZM62,39H73V50H62ZM40,61H51V72H40Z" />\n'
        f'        <path android:fillColor="{INK}" android:pathData="M43.5,42.5H47.5V46.5H43.5ZM65.5,42.5H69.5V46.5H65.5ZM43.5,64.5H47.5V68.5H43.5ZM57,57H62V62H57ZM65,57H70V62H65ZM60,65H64V69H60ZM66,64H70V69H66Z" />\n'
        '    </group>\n'
        f'    <path android:strokeColor="{INK}" android:strokeWidth="6" android:strokeLineCap="round" android:pathData="M22,55H86" />\n'
        f'    <path android:strokeColor="{BEAM}" android:strokeWidth="3.2" android:strokeLineCap="round" android:pathData="M22,55H86" />\n'
        '</vector>\n')
    (RES / 'drawable/ic_launcher_mono.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        '    <path android:fillColor="#FFFFFF" android:fillType="evenOdd" android:pathData="M38,31H81C88.2,31 94,36.8 94,44V49H26V44C26,36.8 31.8,31 38,31Z M37,40H48V50H37Z M58,40H69V50H58Z M61,43H65V47H61Z M65,40H69V44H65Z M26,59H94V66C94,73.2 88.2,79 81,79H38C30.8,79 26,73.2 26,66Z M37,60H48V71H37Z M58,60H63V65H58Z M66,60H71V65H66Z M60,68H64V72H60Z M66,67H70V72H66Z" />\n'
        '    <path android:strokeColor="#FFFFFF" android:strokeWidth="3.4" android:strokeLineCap="round" android:pathData="M22,55H86" />\n'
        '</vector>\n')

def check():
    problems = []
    for name, size in EXPECTED:
        p = ASSETS / name
        if not p.exists():
            problems.append(f'missing {name}')
        elif png_size(p) != (size, size):
            problems.append(f'bad size {name}: {png_size(p)} != {(size, size)}')
    for name in ['favicon.svg', 'icon.svg', 'icon-maskable.svg', 'icon-monochrome.svg']:
        if not (ASSETS / name).exists():
            problems.append(f'missing {name}')
    if not (RES / 'mipmap-anydpi/ic_launcher.xml').exists():
        problems.append('missing adaptive icon')
    if problems:
        print('\n'.join(problems), file=sys.stderr)
        sys.exit(1)
    print(f'icons OK: {len(EXPECTED)} PNG + 4 SVG + adaptive')

if __name__ == '__main__':
    if '--check' in sys.argv:
        check()
    else:
        write_outputs()
        check()
