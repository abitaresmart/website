"""Generates every AbitareSmart logo asset from the Keyhole geometry and _data/brand_palette.yml.

Run from the repo root:  python3 tools/brand/generate_keyhole.py   (needs Pillow; no cairo)

Outputs
  assets/img/brand/abitaresmart-keyhole.svg            master mark, transparent, padded (Ink + Coral)
  assets/img/brand/abitaresmart-keyhole-inverse.svg    tight crop, White on Ink surfaces
  assets/img/brand/abitaresmart-keyhole-icon.svg       app-icon tile (Ink, White house, Lime keyhole, Coral light)
  assets/img/brand/abitaresmart-keyhole-512.png        master on Canvas (organisation logo, brand-guide download)
  assets/img/brand/abitaresmart-keyhole-avatar.png     2048 px full-bleed tile for social profiles
  assets/img/brand/social-card.png                     1200x630 share card (right half redrawn with the mark)
  assets/img/favicons/*                                favicon.svg/.ico, 96 px, apple-touch 180, PWA 192/512
The site draws the same geometry inline in _includes/brand-mark.html (keep them in sync).
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from svg_raster import render
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
pal = dict(re.findall(r'token:\s*([\w-]+)\s*\n\s*name:.*\n\s*hex:\s*"(#[0-9A-Fa-f]{6})"',
                      open(os.path.join(ROOT, '_data/brand_palette.yml')).read()))
INK, WHITE, CANVAS, LIME, CORAL = pal['ink'], pal['white'], pal['canvas'], pal['primary'], pal['accent']


def f(v):
    return ('%.2f' % v).rstrip('0').rstrip('.')


def geometry(s=1.0, sw=11.0):
    """House outline, keyhole and light on a 128 grid, scaled by s about the centre.
    The keyhole's base sits on the same baseline as the round caps of the walls."""
    X = lambda x: f((x - 64) * s + 64)
    Y = lambda y: f((y - 62) * s + 64)
    R = lambda r: f(r * s)
    b = 97 + sw / 2 / s
    house = (f"M{X(26)} {Y(97)} V{Y(61)} Q{X(26)} {Y(57)} {X(29)} {Y(54)} L{X(59)} {Y(29)} "
             f"Q{X(64)} {Y(25)} {X(69)} {Y(29)} L{X(99)} {Y(54)} Q{X(102)} {Y(57)} {X(102)} {Y(61)} V{Y(97)}")
    key = (f"M{X(57.5)} {Y(75.5)} A{R(12.5)} {R(12.5)} 0 1 1 {X(70.5)} {Y(75.5)} L{X(73.5)} {Y(b - 3.5)} "
           f"Q{X(74.2)} {Y(b)} {X(70.5)} {Y(b)} H{X(57.5)} Q{X(53.8)} {Y(b)} {X(54.5)} {Y(b - 3.5)} Z")
    return house, key, (X(64), Y(64.8), R(6))


def svg(vb='0 0 128 128', house_c=INK, key_c=INK, light_c=CORAL, tile=None, rx=28, s=1.0, sw=11.0):
    house, key, (cx, cy, r) = geometry(s, sw)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="AbitareSmart">']
    if tile:
        out.append(f'<rect width="128" height="128" rx="{rx}" fill="{tile}"/>')
    out.append(f'<path d="{house}" fill="none" stroke="{house_c}" stroke-width="{f(sw)}" '
               'stroke-linecap="round" stroke-linejoin="round"/>')
    out.append(f'<path d="{key}" fill="{key_c}"/>')
    if light_c:
        out.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{light_c}"/>')
    return '\n  '.join(out) + '\n</svg>\n'


CROP = '16 14 96 96'
MARK = svg()
INVERSE = svg(vb=CROP, house_c=WHITE, key_c=WHITE)
# Tiles shrink the mark to leave room around it. The stroke shrinks with it (11 * scale), so every
# tile is an exact copy of the master mark used on the site.
TILE_SCALE = .74
ICON = svg(tile=INK, house_c=WHITE, key_c=LIME, s=TILE_SCALE, sw=11 * TILE_SCALE)          # 48 px and up
BLEED = svg(tile=INK, rx=0, house_c=WHITE, key_c=LIME, s=TILE_SCALE, sw=11 * TILE_SCALE)   # iOS / maskable crop it themselves
# The one deliberate exception: at 16-32 px a heavier stroke and no light dot keep the mark legible.
ICON_SMALL = svg(tile=INK, house_c=WHITE, key_c=LIME, light_c=None, s=.8, sw=13)


def p(*a):
    return os.path.join(ROOT, *a)


def write(path, text):
    open(p(path), 'w').write(text)


def png(src, size, path, bg=None):
    im = render(src, size, ss=8 if size <= 512 else 3)  # cap the canvas (~6k px) to stay within memory
    if bg:
        base = Image.new('RGBA', im.size, bg)
        base.alpha_composite(im)
        im = base
    im.save(p(path), optimize=True)
    return im


write('assets/img/brand/abitaresmart-keyhole.svg', MARK)
write('assets/img/brand/abitaresmart-keyhole-inverse.svg', INVERSE)
write('assets/img/brand/abitaresmart-keyhole-icon.svg', ICON)
write('assets/img/favicons/favicon.svg', ICON_SMALL)

png(MARK, 512, 'assets/img/brand/abitaresmart-keyhole-512.png', bg=CANVAS)
png(BLEED, 2048, 'assets/img/brand/abitaresmart-keyhole-avatar.png')
png(ICON, 96, 'assets/img/favicons/favicon-96x96.png')
png(BLEED, 180, 'assets/img/favicons/apple-touch-icon.png')
png(BLEED, 192, 'assets/img/favicons/web-app-manifest-192x192.png')
png(BLEED, 512, 'assets/img/favicons/web-app-manifest-512x512.png')
ico = [render(ICON_SMALL, n, ss=8) for n in (16, 32, 48)]
ico[2].save(p('assets/img/favicons/favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])

# Share card: keep the left-hand copy, repaint the right-hand panel with the mark on Canvas.
card = Image.open(p('assets/img/brand/social-card.png')).convert('RGB')
if card.size == (1200, 630):
    card.paste(CANVAS, (760, 0, 1200, 630))
    mark = render(MARK, 440, ss=6)
    card.paste(mark, (760, 95), mark)
    card.save(p('assets/img/brand/social-card.png'), optimize=True)
print('ok')
