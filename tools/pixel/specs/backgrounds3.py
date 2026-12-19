"""Battle backgrounds for worlds 2-8, built on the backgrounds2.py helpers:
256x144, banded skies, far / mid / near layers, form-shaded shapes.
Fighters stand on rows 100-143, so that band stays calm and readable."""
import math
import os
import random

from pixel import Canvas, shape

_here = os.path.dirname(os.path.abspath(__file__))
_ns = {'__file__': os.path.join(_here, 'backgrounds2.py'), '__name__': 'backgrounds2'}
with open(os.path.join(_here, 'backgrounds2.py')) as _f:
    exec(compile(_f.read(), 'backgrounds2.py', 'exec'), _ns)
mkpal, bands, blob, poly, cylinder, grass_blades = (_ns[k] for k in ('mkpal', 'bands', 'blob', 'poly', 'cylinder', 'grass_blades'))
BW, BH = 256, 144


def cloud(c, x, y, s=1.0, ramp='cdef'):
    parts = [(-10, 2, 9, 5), (0, -2, 10, 7), (11, 1, 8, 5), (5, 3, 9, 4)]
    m = Canvas(BW, BH)
    for dx, dy, rx, ry in parts:
        m.ellipse(int(x + dx * s), int(y + dy * s), int(rx * s), int(ry * s), '#', under=False)
    pts = {(px, py) for px, py in m.mask() if py <= y + 5 * s}
    c.form(pts, ramp, bands=(0.62, 0.36, 0.16), roundness=0.3)


def stars(c, r, n, y1, cols):
    for _ in range(n):
        x, y = r.randrange(BW), r.randrange(0, y1)
        col = r.choice(cols)
        c.set(x, y, col)
        if r.random() < .12:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                c.set(x + dx, y + dy, col)


def moon(c, x, y, rr, ramp, glow=None):
    if glow:
        for k, ch in enumerate(glow):
            c.ellipse(x, y, rr + 6 - 2 * k, rr + 6 - 2 * k, ch, under=False)
    blob(c, x, y, rr, rr, ramp, bands=(0.7, 0.45, 0.2), roundness=0.2)


def ridge(c, y, amp, f1, f2, ramp, ph=0, top=None):
    pts = [(-10, BH), (-10, y)] + [(x, y - int(amp * math.sin(x / f1 + ph) + amp * .5 * math.sin(x / f2 + ph * 2))) for x in range(0, 270, 6)] + [(266, BH)]
    poly(c, pts, ramp, sm=0, bands=(0.75, 0.45, 0.2), roundness=0.12)


def ground(c, y0, a, b, edge=None):
    for y in range(y0, BH):
        k = y - y0
        stripe = int(math.sqrt(k + 1) * 3) % 2
        for x in range(BW):
            c.set(x, y, b if stripe else a)
    if edge:
        c.rect(0, y0, BW - 1, y0 + 1, edge)


def render(fn):
    c, P = fn()
    return c.to_image(P)


# ======================================================================
# Bamboo Isles
def torii(c, x, y, w, h, red='TUV', dark='O'):
    """a red shrine gate standing on y."""
    p = w // 7
    for px in (x + p, x + w - 2 * p):
        cylinder(c, px, px + p - 1, y - h + 8, y, red)
    poly(c, [(x - 4, y - h + 2), (x + w + 4, y - h + 2), (x + w + 2, y - h + 6), (x - 2, y - h + 6)], red, sm=0)
    c.rect(x - 4, y - h, x + w + 4, y - h + 1, dark)
    c.rect(x + 2, y - h + 12, x + w - 2, y - h + 14, red[1])
    c.rect(x + w // 2 - 2, y - h + 6, x + w // 2 + 1, y - h + 12, red[2])


def lantern(c, x, y, s=1, body='TUV', glow='stu'):
    c.line(x, y - 4 * s, x, y - 1, 'O')
    blob(c, x, y + 3 * s, 3 * s, 4 * s, glow, bands=(0.6, 0.3), roundness=0.1)
    c.rect(x - 2 * s, y, x + 2 * s, y, 'O'); c.rect(x - 2 * s, y + 7 * s, x + 2 * s, y + 7 * s, 'O')


def stalk(c, x, w, y0, y1, ramp, node, r, leaves=None):
    cylinder(c, x, x + w - 1, y0, y1, ramp)
    y = y1 - r.randrange(6, 14)
    while y > y0:
        c.rect(x - 1, y, x + w, y, node)
        if leaves and r.random() < .5:
            d = r.choice((-1, 1))
            lx = x + (w if d > 0 else -1)
            for k in range(10):
                c.set(lx + d * k, y - k // 3, leaves[0 if k < 6 else 1])
                c.set(lx + d * k, y - k // 3 + 1, leaves[1])
        y -= r.randrange(12, 20)


def bamboo1():
    P = mkpal('bg_bamboo1', {
        'ABCD': '#ffb38a',      # sunset sky
        'EFG': '#c98bd1',       # high sky violet
        'cdef': '#fff0e0',      # clouds
        'ghij': '#9a8ac4',      # far islands
        'klmn': '#4f9fb8',      # sea
        'opqr': '#f0d39a',      # sand
        'stu': '#ffe38a',       # lantern glow / sun
        'TUV': '#e0453a',       # torii red
        'wxy': '#5a8f5a',       # pines / reeds
        'z': '#8a6a4a',
    })
    c = Canvas(BW, BH)
    bands(c, 0, 70, ['F', 'E', 'E', 'B', 'B', 'A', 'A', 'A'], wobble=1)
    r = random.Random(11)
    moon(c, 180, 58, 12, 'stu')
    for x, y, s in ((50, 18, 1.1), (130, 10, 0.8), (226, 24, 0.9)):
        cloud(c, x, y, s)
    # sea with sun glints
    bands(c, 66, 99, ['m', 'l', 'l', 'k', 'k'])
    for _ in range(70):
        x, y = r.randrange(BW), r.randrange(68, 98)
        c.line(x, y, x + r.randrange(2, 6), y, 'c' if abs(x - 180) < 30 else 'k')
    # far islands with pines
    for x, w, h in ((34, 34, 14), (100, 22, 9), (232, 30, 12)):
        poly(c, [(x - w, 70), (x - w // 2, 70 - h), (x + w // 3, 70 - h - 2), (x + w, 70)], 'ghij', sm=1)
        for k in range(3):
            px = x - w // 3 + k * w // 3
            c.poly([(px - 3, 70 - h + 2), (px, 70 - h - 7), (px + 3, 70 - h + 2)], 'i')
    # sand
    ground(c, 100, 'o', 'p', edge='q')
    poly(c, [(-10, 104), (40, 96), (120, 99), (200, 95), (266, 100), (266, 106), (-10, 106)], 'opqr', sm=1)
    # torii in the shallows on the left, lantern rope across
    torii(c, 4, 100, 56, 54)
    rope = [(x, 30 + int(6 * math.sin(x / 40.0))) for x in range(0, BW, 2)]
    for x, y in rope:
        c.set(x, y, 'O')
    for i, (x, y) in enumerate(rope):
        if i % 14 == 7:
            lantern(c, x, y + 1)
    # pebbles and near reeds
    for _ in range(30):
        x, y = r.randrange(BW), r.randrange(108, BH)
        c.rect(x, y, x + 1, y, 'q'); c.set(x, y - 1, 'o')
    grass_blades(c, 0, 40, BH - 1, 20, ['w', 'x', 'y'], r, 90)
    grass_blades(c, 216, 256, BH - 1, 20, ['w', 'x', 'y'], r, 90)
    return c, P


def bamboo2():
    P = mkpal('bg_bamboo2', {
        'ABCD': '#cfe9c0',      # mist
        'EFGH': '#7cc46a',      # mid bamboo
        'IJKL': '#3f8a4a',      # near bamboo / leaves
        'MNOP': '#5c9a4e',      # moss floor
        'QRS': '#f4ffd8',       # light shafts
        'TUV': '#e2b04a',       # dry leaves
        'XY': '#20402c',
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['A', 'A', 'A', 'B', 'B', 'C'], wobble=1)
    r = random.Random(7)
    # light shafts
    # far pale stalks
    for x in range(3, 256, 11):
        stalk(c, x, 3, 0, 98, 'BCC', 'C', r)
    # mid stalks with leaves
    for x in range(10, 256, 23):
        stalk(c, x + r.randrange(-3, 4), 5, 0, 101, 'EFGH', 'H', r, leaves=('F', 'G'))
    # floor
    ground(c, 100, 'M', 'N', edge='O')
    for _ in range(50):
        x, y = r.randrange(BW), r.randrange(103, BH)
        c.set(x, y, r.choice('TUV'))
        c.set(x + 1, y, 'U')
    # stone path stepping across
    for i, x in enumerate(range(70, 200, 22)):
        blob(c, x, 120 + (i % 2) * 6, 8, 3, 'ABCD')
    # near stalks framing the edges
    for x, w in ((0, 9), (14, 7), (236, 8), (248, 9)):
        stalk(c, x, w, 0, BH - 1, 'IJKL', 'L', r, leaves=('J', 'K'))
    grass_blades(c, 0, 50, BH - 1, 14, ['J', 'K', 'L'], r, 60)
    grass_blades(c, 206, 256, BH - 1, 14, ['J', 'K', 'L'], r, 60)
    return c, P


def pagoda(c, x, y, w, tiers, ramp, roof):
    for t in range(tiers):
        ww = w - t * w // (tiers + 2)
        yy = y - t * 13
        c.rect(x - ww // 2 + 3, yy - 9, x + ww // 2 - 3, yy, ramp[1])
        c.rect(x - ww // 2 + 5, yy - 7, x - ww // 2 + 7, yy - 3, 'stu'[0])
        c.rect(x + ww // 2 - 7, yy - 7, x + ww // 2 - 5, yy - 3, 'stu'[0])
        c.poly([(x - ww // 2 - 4, yy - 9), (x + ww // 2 + 4, yy - 9), (x + ww // 2 - 2, yy - 13), (x - ww // 2 + 2, yy - 13)], roof)
        c.set(x - ww // 2 - 5, yy - 10, roof); c.set(x + ww // 2 + 5, yy - 10, roof)
    c.line(x, y - tiers * 13, x, y - tiers * 13 - 8, roof)


def stone_lantern(c, x, y, ramp, glow):
    c.rect(x - 4, y - 3, x + 4, y, ramp[2])
    c.rect(x - 2, y - 12, x + 2, y - 3, ramp[1])
    c.rect(x - 5, y - 18, x + 5, y - 12, ramp[1]); c.rect(x - 2, y - 16, x + 2, y - 14, glow)
    c.poly([(x - 8, y - 18), (x + 8, y - 18), (x, y - 24)], ramp[0])
    c.rect(x - 1, y - 26, x + 1, y - 24, ramp[0])


def bamboo3():
    P = mkpal('bg_bamboo3', {
        'ABCD': '#5a6ad0',      # night sky
        'EFG': '#2a2f6e',       # deep sky
        'cdef': '#f4f0ff',      # moon
        'ghij': '#3e3f86',      # far hills
        'klmn': '#2d5a5a',      # trees
        'opqr': '#8a87a8',      # stone floor
        'stu': '#ffd97a',       # warm light
        'vwx': '#d8d2f0',       # stone lanterns
        'yz': '#1a1838',
    })
    c = Canvas(BW, BH)
    bands(c, 0, 80, ['G', 'F', 'F', 'E', 'E', 'B', 'B'], wobble=1)
    r = random.Random(3)
    stars(c, r, 90, 70, ['c', 'd', 'e'])
    moon(c, 200, 30, 16, 'cdef', glow=['C', 'B'])
    ridge(c, 82, 6, 34, 15, 'hhij', ph=1)
    pagoda(c, 64, 84, 44, 4, 'yzy', 'y')
    ridge(c, 96, 3, 20, 9, 'klmn', ph=3)
    ground(c, 100, 'o', 'p', edge='q')
    for x in range(-10, BW, 16):              # stone slabs
        c.line(x + 4, 100, x - 10, BH - 1, 'q')
    for y in (110, 124, 140):
        c.line(0, y, BW - 1, y, 'q')
    stone_lantern(c, 18, 104, 'vwx', 's')
    stone_lantern(c, 238, 104, 'vwx', 's')
    for _ in range(26):                       # fireflies
        x, y = r.randrange(BW), r.randrange(50, 98)
        c.set(x, y, 's'); c.set(x + 1, y, 't')
    return c, P


BGS = {'bamboo1': bamboo1, 'bamboo2': bamboo2, 'bamboo3': bamboo3}
IMAGES = {f'bg_{k}': ((lambda f=f: render(f)), f'backgrounds/bg_{k}.png') for k, f in BGS.items()}
