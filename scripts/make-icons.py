#!/usr/bin/env python3
"""Generate the complete icon matrix from one 108-unit geometry (标定 · DATUM).
--check verifies every output, including SVG content integrity."""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'src/assets/icons'
RES = ROOT / 'src/res'
RSVG = 'rsvg-convert'

BG = '#14180F'
BG2 = '#222A1B'
CARD = '#F3F5EF'
INK = '#14180F'
ACCENT = '#ADCB71'

# One geometry in a 108x108 viewBox:
# a QR data plate resting on a calibrated rail, with a datum triangle marking zero.
QR_GROUPS = f'''  <g fill="none" stroke="{INK}" stroke-width="3" stroke-linejoin="round">
    <rect x="33" y="27" width="14" height="14" rx="1"/>
    <rect x="61" y="27" width="14" height="14" rx="1"/>
    <rect x="33" y="55" width="14" height="14" rx="1"/>
  </g>
  <g fill="{INK}">
    <rect x="36.5" y="30.5" width="7" height="7" rx=".6"/>
    <rect x="64.5" y="30.5" width="7" height="7" rx=".6"/>
    <rect x="36.5" y="58.5" width="7" height="7" rx=".6"/>
    <rect x="54" y="54" width="6" height="6" rx=".6"/>
    <rect x="64" y="54" width="6" height="6" rx=".6"/>
    <rect x="54" y="64" width="6" height="6" rx=".6"/>
    <rect x="64" y="64" width="11" height="6" rx=".6"/>
  </g>'''
PLATE = f'''  <rect x="26" y="20" width="56" height="56" rx="9" fill="{CARD}"/>
{QR_GROUPS}'''
RAIL = f'''  <path d="M21 83 H87" stroke="{ACCENT}" stroke-width="3.5" stroke-linecap="round"/>
  <g stroke="{ACCENT}" stroke-width="2.5" stroke-linecap="round">
    <path d="M30 83 V79.5"/><path d="M39 83 V77.5"/><path d="M48 83 V79.5"/>
    <path d="M57 83 V77.5"/><path d="M66 83 V79.5"/><path d="M75 83 V77.5"/>
  </g>
  <path d="M54 83 L48 93 H60 Z" fill="{ACCENT}"/>'''

MASKABLE_WRAP = '  <g transform="translate(54 54) scale(0.84) translate(-54 -54)">\n{}\n  </g>\n'
MONO_SHAPES = f'''  <g transform="translate(54 54) scale(0.84) translate(-54 -54)">
    <path fill="#FFFFFF" fill-rule="evenodd" d="M35 20H73A9 9 0 0 1 82 29V67A9 9 0 0 1 73 76H35A9 9 0 0 1 26 67V29A9 9 0 0 1 35 20ZM33 27H47V41H33ZM61 27H75V41H61ZM33 55H47V69H33Z"/>
    <path fill="#FFFFFF" d="M36.5 30.5H43.5V37.5H36.5ZM64.5 30.5H71.5V37.5H64.5ZM36.5 58.5H43.5V65.5H36.5ZM54 54H60V60H54ZM64 54H70V60H64ZM54 64H60V70H54ZM64 64H75V70H64Z"/>
    <path stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" fill="none" d="M21 83H87"/>
    <path stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" fill="none" d="M30 83V79.5M39 83V77.5M48 83V79.5M57 83V77.5M66 83V79.5M75 83V77.5"/>
    <path fill="#FFFFFF" d="M54 83L48 93H60Z"/>
  </g>'''


def svg_icon(rounded=True, maskable=False, monochrome=False):
    if monochrome:
        return f'<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">\n{MONO_SHAPES}\n</svg>\n'
    fg = PLATE + '\n' + RAIL
    if maskable:
        fg = MASKABLE_WRAP.format(PLATE + '\n' + RAIL)
    clip = '  <defs><clipPath id="c"><rect width="108" height="108" rx="23"/></clipPath></defs>\n' if rounded else ''
    open_g = '  <g clip-path="url(#c)">\n' if rounded else ''
    close_g = '  </g>\n' if rounded else ''
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" viewBox="0 0 108 108">
{clip}  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{BG}"/><stop offset="1" stop-color="{BG2}"/></linearGradient></defs>
{open_g}  <rect width="108" height="108" fill="url(#bg)"/>
{fg}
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


def expected_outputs():
    out = {
        ASSETS / 'favicon.svg': svg_icon(rounded=True),
        ASSETS / 'icon.svg': svg_icon(rounded=False, maskable=True),
        ASSETS / 'icon-maskable.svg': svg_icon(rounded=False, maskable=True),
        ASSETS / 'icon-monochrome.svg': svg_icon(monochrome=True),
        ROOT / 'src/assets/mark.svg': svg_icon(rounded=True),
    }
    return out


def write_outputs():
    ASSETS.mkdir(parents=True, exist_ok=True)
    outputs = expected_outputs()
    for path, text in outputs.items():
        path.write_text(text)
    sources = {
        'icon': ASSETS / 'favicon.svg',
        'maskable': ASSETS / 'icon-maskable.svg',
        'monochrome': ASSETS / 'icon-monochrome.svg'
    }
    for name, size in EXPECTED:
        prefix = 'maskable' if name.startswith('maskable') else 'monochrome' if name.startswith('monochrome') else 'icon'
        rasterize(sources[prefix], ASSETS / name, size)
    # Android adaptive icon vectors use the same 108-unit geometry.
    (RES / 'drawable/ic_launcher_bg.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        f'    <path android:fillColor="{BG}" android:pathData="M0,0H108V108H0Z" />\n'
        f'    <path android:fillColor="{BG2}" android:pathData="M0,72C34,48 68,30 108,24V108H0Z" />\n'
        '</vector>\n')
    (RES / 'drawable/ic_launcher_fg.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        '    <group android:pivotX="54" android:pivotY="54" android:scaleX="0.84" android:scaleY="0.84">\n'
        f'        <path android:fillColor="{CARD}" android:pathData="M35,20H73A9,9 0 0,1 82,29V67A9,9 0 0,1 73,76H35A9,9 0 0,1 26,67V29A9,9 0 0,1 35,20Z" />\n'
        f'        <path android:strokeColor="{INK}" android:strokeWidth="3" android:strokeLineJoin="round" android:pathData="M35,27H45A2,2 0 0,1 47,29V39A2,2 0 0,1 45,41H35A2,2 0 0,1 33,39V29A2,2 0 0,1 35,27ZM63,27H73A2,2 0 0,1 75,29V39A2,2 0 0,1 73,41H63A2,2 0 0,1 61,39V29A2,2 0 0,1 63,27ZM35,55H45A2,2 0 0,1 47,57V67A2,2 0 0,1 45,69H35A2,2 0 0,1 33,67V57A2,2 0 0,1 35,55Z" />\n'
        f'        <path android:fillColor="{INK}" android:pathData="M36.5,30.5H43.5V37.5H36.5ZM64.5,30.5H71.5V37.5H64.5ZM36.5,58.5H43.5V65.5H36.5ZM54,54H60V60H54ZM64,54H70V60H64ZM54,64H60V70H54ZM64,64H75V70H64Z" />\n'
        f'        <path android:strokeColor="{ACCENT}" android:strokeWidth="3.5" android:strokeLineCap="round" android:pathData="M21,83H87" />\n'
        f'        <path android:strokeColor="{ACCENT}" android:strokeWidth="2.5" android:strokeLineCap="round" android:pathData="M30,83V79.5M39,83V77.5M48,83V79.5M57,83V77.5M66,83V79.5M75,83V77.5" />\n'
        f'        <path android:fillColor="{ACCENT}" android:pathData="M54,83L48,93H60Z" />\n'
        '    </group>\n'
        '</vector>\n')
    (RES / 'drawable/ic_launcher_mono.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        '    <group android:pivotX="54" android:pivotY="54" android:scaleX="0.84" android:scaleY="0.84">\n'
        '        <path android:fillColor="#FFFFFF" android:fillType="evenOdd" android:pathData="M35,20H73A9,9 0 0,1 82,29V67A9,9 0 0,1 73,76H35A9,9 0 0,1 26,67V29A9,9 0 0,1 35,20ZM33,27H47V41H33ZM61,27H75V41H61ZM33,55H47V69H33Z" />\n'
        '        <path android:fillColor="#FFFFFF" android:pathData="M36.5,30.5H43.5V37.5H36.5ZM64.5,30.5H71.5V37.5H64.5ZM36.5,58.5H43.5V65.5H36.5ZM54,54H60V60H54ZM64,54H70V60H64ZM54,64H60V70H54ZM64,64H75V70H64Z" />\n'
        '        <path android:strokeColor="#FFFFFF" android:strokeWidth="3.5" android:strokeLineCap="round" android:pathData="M21,83H87" />\n'
        '        <path android:strokeColor="#FFFFFF" android:strokeWidth="2.5" android:strokeLineCap="round" android:pathData="M30,83V79.5M39,83V77.5M48,83V79.5M57,83V77.5M66,83V79.5M75,83V77.5" />\n'
        '        <path android:fillColor="#FFFFFF" android:pathData="M54,83L48,93H60Z" />\n'
        '    </group>\n'
        '</vector>\n')


def check():
    problems = []
    for name, size in EXPECTED:
        p = ASSETS / name
        if not p.exists():
            problems.append(f'missing {name}')
        elif png_size(p) != (size, size):
            problems.append(f'bad size {name}: {png_size(p)} != {(size, size)}')
    for path, text in expected_outputs().items():
        if not path.exists():
            problems.append(f'missing {path.name}')
        elif path.read_text() != text:
            problems.append(f'stale content {path.relative_to(ROOT)}')
    for name in ['mipmap-anydpi/ic_launcher.xml', 'drawable/ic_launcher_bg.xml', 'drawable/ic_launcher_fg.xml', 'drawable/ic_launcher_mono.xml']:
        if not (RES / name).exists():
            problems.append(f'missing {name}')
    if problems:
        print('\n'.join(problems), file=sys.stderr)
        sys.exit(1)
    print(f'icons OK: {len(EXPECTED)} PNG + 4 SVG + adaptive (content verified)')


if __name__ == '__main__':
    if '--check' in sys.argv:
        check()
    else:
        write_outputs()
        check()
