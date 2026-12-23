"""App icon, web icons and splash. python3 tools/pixel/brand/icon.py <repo root>
The icon: the bard in the red cap smiling behind a keyboard, under a night sky."""
import os
import random
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from pixel import Canvas, grid


def bard():
    p = os.path.join(HERE, '..', 'specs', 'bard_battle.py')
    ns = {'__file__': p, '__name__': 'bard_battle'}
    exec(compile(open(p).read(), p, 'exec'), ns)
    m = ns['_moves']()
    return ns, m


def head_art():
    """the front-facing head, happy, with cap and feather (24x23)"""
    ns, m = bard()
    c = Canvas(24, 23)
    c.stamp(m.FRONT_HEAD, 1, 1)
    cap = {p for p in c.mask() if c.get(*p) in ('R', 'r')}
    c.form(cap, 'RRr', bands=(0.6, 0.3), roundness=0.2, rim=False)
    c.stamp(m.FRONT_FEATHER, 2, 1)
    for ex in (7, 15):
        c.stamp(grid('EO\nOO\nOO'), ex, 14)
        c.stamp(grid('HH'), ex, 13)
    c.stamp(grid('SS'), 5, 18); c.stamp(grid('SS'), 17, 18)
    c.stamp(grid('hhhh\n.hh.'), 10, 18)
    for a, z in ns['FOLD'].items():
        c.replace(a, z)
    c.selout(ns['PAL'])
    return c.to_image(ns['PAL'])


NOTE = grid('''
    ..OOO..
    ..OGGO.
    ..OGOGO
    ..OGOOO
    OOOGO..
    OGGGO..
    OGGGO..
    .OOO...
''')


def icon(n=32):
    """n = canvas size; 32 fills the icon, bigger leaves a safe margin"""
    off = (n - 32) // 2
    im = Image.new('RGBA', (n, n), '#17122b')
    d = ImageDraw.Draw(im)
    for y in range(n):
        v = y - off
        d.line([(0, y), (n, y)], fill='#1b1740' if v < 6 else '#241f52' if v < 14 else '#322c6c' if v < 21 else '#453a86')
    cx, cy = off + 16, off + 13
    for r, col in ((15, '#453a86'), (12.5, '#6a58b0')):          # moon glow behind the bard
        d.ellipse([cx - r, cy - r, cx + r - 1, cy + r - 1], fill=col)
    for x, y in ((3, 4), (28, 14), (2, 15), (24, 2)):
        d.point((off + x, off + y), fill='#fbf5e4')
    for x, y in ((4, 10), (29, 20)):
        d.line([(off + x - 1, off + y), (off + x + 1, off + y)], fill='#8ff0ff')
        d.line([(off + x, off + y - 1), (off + x, off + y + 1)], fill='#8ff0ff')
    h = head_art()
    im.alpha_composite(h, (off + 4, off + 2))
    for j, row in enumerate(NOTE):                               # gold note
        for i, ch in enumerate(row):
            if ch != '.':
                d.point((off + 24 + i, off + 3 + j), fill='#17122b' if ch == 'O' else '#ffcf5c')
    # collar and shoulders
    d.rectangle([off + 10, off + 23, off + 21, off + 24], fill='#2c8277')
    d.rectangle([off + 13, off + 23, off + 18, off + 23], fill='#fdf8ec')
    # the keyboard across the bottom
    d.rectangle([0, off + 24, n, n], fill='#17122b')
    d.rectangle([0, off + 25, n, off + 25], fill='#ffcf5c')
    d.rectangle([0, off + 26, n, n], fill='#fbf5e4')
    for x in range(-off, n - off):
        if x % 4 == 3:
            d.line([(off + x, off + 26), (off + x, n)], fill='#b8acc4')
        if (x // 4) % 7 in (0, 1, 3, 4, 5) and x % 4 == 3:
            d.rectangle([off + x - 1, off + 26, off + x + 1, off + 28], fill='#17122b')
    for x in (7, 22):                                            # his hands
        d.rectangle([off + x - 1, off + 23, off + x + 3, off + 26], fill='#17122b')
        d.rectangle([off + x, off + 23, off + x + 2, off + 25], fill='#f8d9b4')
        d.point((off + x + 1, off + 25), fill='#dc9f7c')
    return im.convert('RGB')


def splash(logo_path):
    """683x683, shown at 4x. Phones crop the sides, so all that matters is central."""
    n = 683
    im = Image.new('RGBA', (n, n), '#17122b')
    d = ImageDraw.Draw(im)
    bands = [(0, '#120f26'), (110, '#17122b'), (220, '#1d1840'), (330, '#241f52'), (420, '#2c2a66'), (490, '#3a3478')]
    bay = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    for i, (y0, col) in enumerate(bands):
        d.rectangle([0, y0, n, n], fill=col)
        if i:
            for y in range(y0 - 8, y0):
                for x in range(n):
                    if bay[y % 4][x % 4] < (y - y0 + 9) * 1.8:
                        d.point((x, y), fill=col)
    rnd = random.Random(7)
    for _ in range(230):
        x, y = rnd.randrange(n), rnd.randrange(470)
        col = rnd.choice(['#fbf5e4', '#b9aee0', '#8ff0ff', '#6a58b0'])
        d.point((x, y), fill=col)
        if rnd.random() < 0.1:
            d.line([(x - 2, y), (x + 2, y)], fill=col); d.line([(x, y - 2), (x, y + 2)], fill=col)
    d.ellipse([410, 188, 450, 228], fill='#f3e3b3')            # crescent moon
    d.ellipse([400, 182, 436, 218], fill='#17122b')

    def hills(base, amp, seed, col, step):
        r = random.Random(seed)
        pts = [(x, base - r.randrange(amp)) for x in range(-20, n + step, step)]
        d.polygon(pts + [(n, n), (0, n)], fill=col)
    hills(505, 70, 3, '#2a2458', 56)
    hills(545, 36, 5, '#1f1a44', 44)
    for x, y in ((150, 548), (176, 556), (500, 552), (528, 545), (560, 557)):   # pines
        for k in range(4):
            d.polygon([(x, y - 34 + k * 8), (x - 6 - k * 3, y - 20 + k * 8), (x + 6 + k * 3, y - 20 + k * 8)], fill='#171334')
        d.rectangle([x - 2, y + 10, x + 1, y + 20], fill='#171334')
    hills(572, 14, 9, '#14102a', 30)
    logo = Image.open(logo_path).convert('RGBA')
    im.alpha_composite(logo, ((n - logo.width) // 2, (n - logo.height) // 2 - 10))
    return im.convert('RGB').resize((2732, 2732), Image.NEAREST)


def png(im, path):
    im.quantize(colors=64, dither=Image.Dither.NONE).save(path, optimize=True)


def build(root):
    p = lambda *a: os.path.join(root, *a)
    os.makedirs(p('docs', 'store'), exist_ok=True)
    art = icon()
    big = art.resize((1024, 1024), Image.NEAREST)
    png(big, p('docs', 'store', 'icon_1024.png'))
    big.save(p('ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon-512@2x.png'), optimize=True)
    for name, size in (('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180),
                       ('favicon-32.png', 32), ('icon_32.png', 32)):
        png(art.resize((size, size), Image.NEAREST if size % 32 == 0 else Image.LANCZOS), p('assets', 'icons', name))
    art.resize((32, 32)).save(p('assets', 'icons', 'favicon.ico'), sizes=[(16, 16), (32, 32)])
    png(icon(40).resize((520, 520), Image.NEAREST).crop((4, 4, 516, 516)), p('assets', 'icons', 'icon-maskable-512.png'))
    s = splash(p('assets', 'ui', 'logo.png'))
    for name in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
        png(s, p('ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset', name))


if __name__ == '__main__':
    build(sys.argv[1])
