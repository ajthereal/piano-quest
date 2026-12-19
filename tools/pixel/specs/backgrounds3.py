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
_mkpal2 = mkpal


def mkpal(name, groups, extra=None):
    lists = {k: v for k, v in groups.items() if isinstance(v, list)}
    lists.setdefault('Q', ['#140c1c'])
    P = _mkpal2(name, {k: v for k, v in groups.items() if not isinstance(v, list)}, extra)
    if lists:
        from pixel import Palette
        cols, ramps = dict(P.hexes), dict(P.ramps)
        for k, v in lists.items():
            cols.update(dict(zip(k, v))); ramps[k] = k
        P = Palette(cols, ramps=ramps, name=name)
    return P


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


# ======================================================================
# Neon Alley
def building(c, x, w, top, base, ramp, lit, r, dark_win=None, every=(4, 5)):
    c.rect(x, top, x + w - 1, base, ramp[1])
    c.rect(x + w - 2, top, x + w - 1, base, ramp[2])
    c.rect(x, top, x + w - 1, top, ramp[0])
    for y in range(top + 3, base - 3, every[1]):
        for xx in range(x + 2, x + w - 3, every[0]):
            col = lit if r.random() < .35 else (dark_win or ramp[2])
            c.rect(xx, y, xx + 1, y + 2, col)


def neon_sign(c, x, y, w, h, col, glow):
    c.rect(x - 1, y - 1, x + w, y + h, glow)
    c.rect(x, y, x + w - 1, y + h - 1, 'O')
    c.rect(x + 1, y + 1, x + w - 2, y + 1, col); c.rect(x + 1, y + h - 2, x + w - 2, y + h - 2, col)
    c.rect(x + 1, y + 1, x + 1, y + h - 2, col); c.rect(x + w - 2, y + 1, x + w - 2, y + h - 2, col)


def note_glyph(c, x, y, col):
    c.rect(x, y + 4, x + 2, y + 5, col); c.line(x + 2, y, x + 2, y + 4, col); c.line(x + 2, y, x + 5, y + 1, col)


def neon1():
    P = mkpal('bg_neon1', {
        'ABCD': '#3a3a8a',      # night sky
        'EFGH': '#2a2550',      # far buildings
        'IJKL': '#3d3466',      # mid buildings
        'MNOP': '#2c2a44',      # wet street
        'stu': '#ffd97a',       # warm windows
        'vwx': '#ff5ec4',       # pink neon
        'yz': ['#5ef0ff', '#2a8aa8'],   # cyan neon
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['D', 'C', 'C', 'B', 'B'], wobble=0)
    r = random.Random(9)
    for x in range(-4, BW, 18):
        building(c, x, 16, r.randrange(18, 50), 100, 'EFG', 'H', r)
    for x, w in ((-2, 34), (40, 26), (150, 30), (186, 22), (214, 44)):
        building(c, x, w, r.randrange(30, 56), 100, 'IJK', 's', r)
    neon_sign(c, 48, 54, 18, 10, 'v', 'x')
    note_glyph(c, 54, 56, 'y')
    neon_sign(c, 158, 44, 22, 9, 'y', 'z')
    c.rect(160, 47, 177, 47, 'v')
    neon_sign(c, 220, 62, 14, 14, 'v', 'x')
    # street + puddle reflections
    ground(c, 100, 'M', 'N', edge='O')
    for x0, col in ((52, 'v'), (166, 'y'), (226, 'v'), (90, 's')):
        for k in range(10):
            y = 104 + k * 4
            c.line(x0 - 3 + (k % 2), y, x0 + 6 - (k % 2), y, col if k % 2 == 0 else 'N')
    c.rect(0, 120, BW - 1, 120, 'O')
    # rain
    for _ in range(140):
        x, y = r.randrange(BW), r.randrange(0, BH)
        c.line(x, y, x - 1, y + 3, 'B' if y < 100 else 'O')
    # lamp posts at the edges
    for x in (10, 244):
        c.rect(x, 60, x + 1, 100, 'O'); c.rect(x - 3, 58, x + 4, 60, 'O'); c.rect(x - 2, 61, x + 3, 62, 's')
    return c, P


def neon2():
    P = mkpal('bg_neon2', {
        'ABCD': '#b0283f',      # velvet curtain
        'EFGH': '#2a1a3a',      # back wall
        'IJK': '#ffd97a',       # stage lights / gold
        'MNOP': '#3a2a4a',      # floor
        'QR': ['#f4ecff', '#cfc2e8'],   # spot light
        'stu': '#6a4a8a',       # tables
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['H', 'G', 'G', 'F'])
    r = random.Random(4)
    # curtain folds across the back with a gold valance
    for x in range(0, BW, 10):
        cylinder(c, x, x + 9, 6, 98, 'ABCD')
    c.rect(0, 0, BW - 1, 7, 'J'); c.rect(0, 8, BW - 1, 9, 'K')
    for x in range(0, BW, 12):
        c.poly([(x, 9), (x + 12, 9), (x + 6, 15)], 'J')
    # bandstand with a big drum and a stand-up bass silhouette
    c.rect(40, 86, 216, 100, 'G'); c.rect(40, 86, 216, 87, 'I')
    blob(c, 128, 78, 12, 10, 'stu'); c.ellipse(128, 78, 7, 6, 'Q', under=False); c.rect(124, 76, 132, 77, 'B')
    # grand piano, lid up
    c.poly([(48, 72), (90, 72), (100, 78), (96, 84), (48, 84)], 'O')
    c.line(50, 71, 86, 54, 'K'); c.poly([(50, 71), (86, 54), (92, 72)], 'F')
    c.rect(50, 80, 88, 82, 'Q')
    for x in range(51, 88, 3):
        c.set(x, 80, 'O')
    c.rect(52, 84, 53, 90, 'O'); c.rect(92, 84, 93, 90, 'O')
    c.rect(176, 60, 177, 86, 'O'); c.rect(170, 58, 183, 60, 'O')                       # mic stand
    # spotlights from the top
    for x0, x1 in ((60, 96), (160, 196)):
        for y in range(10, 100):
            t = (y - 10) / 90
            a, b2 = int(x0 + (x1 - x0) / 2 - 3 - t * 16), int(x0 + (x1 - x0) / 2 + 3 + t * 16)
            for x in range(a, b2 + 1):
                if (x + y) % 3 == 0:
                    c.set(x, y, 'R')
    # checker floor
    for y in range(100, BH):
        k = y - 100
        sz = 4 + k // 8
        for x in range(BW):
            c.set(x, y, 'M' if ((x + k * 0) // sz + k // 6) % 2 else 'O')
    c.rect(0, 100, BW - 1, 101, 'I')
    # round tables at the edges
    for x in (16, 240):
        blob(c, x, 116, 14, 4, 'stu'); c.rect(x - 1, 118, x + 1, 132, 'u'); c.rect(x - 1, 109, x + 1, 112, 'I')
    return c, P


def neon3():
    P = mkpal('bg_neon3', {
        'ABCD': '#4a4ab0',      # night sky
        'EFG': '#24205a',       # deep sky
        'cdef': '#fff6dc',      # moon
        'ghij': '#2e2a60',      # skyline
        'IJKL': '#5a5478',      # roof
        'stu': '#ffd97a',
        'vw': ['#ff5ec4', '#5ef0ff'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 90, ['G', 'F', 'F', 'E', 'E', 'B', 'B'], wobble=1)
    r = random.Random(6)
    stars(c, r, 70, 60, ['c', 'd'])
    moon(c, 70, 34, 20, 'cdef', glow=['B', 'A'])
    for x in range(-4, BW, 14):
        building(c, x, 13, r.randrange(52, 82), 100, 'ghi', 's', r, every=(3, 4))
    c.rect(118, 40, 119, 56, 'g'); c.rect(116, 40, 121, 41, 'v')                       # radio mast
    # rooftop: low wall, water tank, antenna
    ground(c, 100, 'J', 'K', edge='I')
    c.rect(0, 96, BW - 1, 100, 'K'); c.rect(0, 96, BW - 1, 96, 'I')
    cylinder(c, 214, 236, 58, 92, 'IJKL'); poly(c, [(212, 58), (225, 48), (238, 58)], 'IJKL', sm=0)
    for x in (216, 233):
        c.rect(x, 92, x + 1, 100, 'L')
    c.rect(20, 70, 21, 96, 'L'); c.line(14, 74, 28, 74, 'L'); c.line(16, 80, 26, 80, 'L')
    for i, x in enumerate(range(0, 200, 8)):    # string lights
        y = 66 + int(5 * math.sin(i / 3.0))
        c.set(x, y, 'O'); c.set(x, y + 1, 'stu'[i % 3] if i % 2 else 'v')
    return c, P


# ======================================================================
# Carnival Coast
def palm(c, x, y, h, trunk='yz', leaf='wxv', lean=1):
    pts = [(x + int(lean * 6 * (k / h) ** 2), y - k) for k in range(h)]
    for i, (px, py) in enumerate(pts):
        c.rect(px - 1, py, px + 1, py, trunk[0] if (i // 3) % 2 else trunk[1])
    tx, ty = pts[-1]
    for ang in (-160, -130, -95, -60, -25, 10):
        a = math.radians(ang)
        for k in range(24):
            sag = int((k / 24) ** 2 * 10)
            px, py = int(tx + k * math.cos(a)), int(ty + k * math.sin(a) * .6 + sag)
            wdt = 2 if 3 < k < 18 else 1
            c.rect(px, py - wdt + 1, px, py + wdt, leaf[1] if k < 12 else leaf[0])
            if k % 3 == 0 and k > 2:
                c.line(px, py + wdt, px - 1, py + wdt + 2, leaf[2])
    blob(c, tx, ty + 1, 2, 2, trunk + trunk[1])


def coast1():
    P = mkpal('bg_coast1', {
        'ABCD': '#ff9a5a',      # sunset
        'EFG': '#c85a9a',       # high sky
        'cdef': '#ffe0c8',      # clouds
        'klmn': '#2f7fb8',      # sea
        'opqr': '#f7d98a',      # sand
        'stu': '#fff0a0',       # sun
        'wxv': ['#2f9a5a', '#5ac46a', '#1f6a3a'],
        'yz': ['#a0703a', '#7a5028'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 72, ['F', 'E', 'E', 'B', 'B', 'A', 'A'], wobble=1)
    r = random.Random(14)
    moon(c, 128, 66, 18, 'stu')
    for x, y, s2 in ((40, 22, 1.0), (200, 16, 1.2), (110, 30, .7)):
        cloud(c, x, y, s2)
    bands(c, 70, 99, ['m', 'l', 'l', 'k', 'k'])
    for y in range(72, 98, 3):                      # sun path on the water
        w = 4 + (y - 72) // 2
        c.line(128 - w + r.randrange(3), y, 128 + w - r.randrange(3), y, 's' if y % 2 else 'c')
    for _ in range(40):
        x, y = r.randrange(BW), r.randrange(74, 98)
        c.line(x, y, x + 3, y, 'm')
    ground(c, 100, 'o', 'p', edge='q')
    for x in range(0, BW, 2):                       # foam line
        c.set(x, 100 + (x // 6) % 2, 'c')
    palm(c, 14, 104, 60, lean=1)
    palm(c, 238, 106, 54, lean=-1)
    for x, y in ((60, 126), (190, 132), (120, 138)):  # shells and starfish
        c.poly([(x, y - 3), (x + 1, y), (x + 4, y), (x + 1, y + 1), (x + 2, y + 4), (x, y + 2), (x - 2, y + 4), (x - 1, y + 1), (x - 4, y), (x - 1, y)], 'A')
    return c, P


def awning(c, x, y, w, a, b):
    for k in range(0, w, 4):
        col = a if (k // 4) % 2 == 0 else b
        c.rect(x + k, y, x + k + 3, y + 4, col)
        c.poly([(x + k, y + 5), (x + k + 3, y + 5), (x + k + 1, y + 7)], col)


def coast2():
    P = mkpal('bg_coast2', {
        'ABCD': '#8fd6ff',      # sky
        'cdef': '#ffffff',
        'EFGH': '#ffcf6a',      # yellow house
        'IJKL': '#ff7a6a',      # coral house
        'MNOP': '#5ac4b0',      # teal house
        'QRS': '#e8d4b0',       # cobbles
        'TU': ['#ff4d6d', '#ffffff'], 'VX': ['#3a7fe0', '#ffd84a'],
        'yz': ['#6a4a3a', '#3a2a2a'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 60, ['B', 'B', 'A', 'A'])
    r = random.Random(21)
    cloud(c, 60, 14, 1.0); cloud(c, 190, 22, .8)
    houses = [(0, 40, 'EFGH'), (40, 36, 'IJKL'), (76, 30, 'MNOP'), (106, 44, 'EFGH'), (150, 34, 'IJKL'), (184, 38, 'MNOP'), (222, 40, 'EFGH')]
    for x, w, ramp in houses:
        top = r.randrange(24, 44)
        c.rect(x, top, x + w - 1, 100, ramp[1]); c.rect(x + w - 3, top, x + w - 1, 100, ramp[2])
        c.rect(x, top, x + w - 1, top + 1, ramp[3])
        for wy in range(top + 6, 84, 12):
            for wx in range(x + 5, x + w - 8, 10):
                c.rect(wx, wy, wx + 4, wy + 6, 'yz'[1]); c.rect(wx, wy, wx + 4, wy, ramp[0])
                c.rect(wx - 1, wy + 7, wx + 5, wy + 7, 'yz'[0])
        c.rect(x + w // 2 - 3, 90, x + w // 2 + 3, 100, 'y')
    for x, w, a, b in ((4, 28, 'T', 'U'), (110, 32, 'V', 'X'), (186, 28, 'T', 'X')):
        awning(c, x, 78, w, a, b)
        c.rect(x, 86, x + w, 100, 'yz'[0]); c.rect(x + 2, 86, x + w - 2, 88, 'S')
        for k in range(x + 3, x + w - 2, 5):
            blob(c, k, 85, 2, 2, r.choice(('EFGH', 'IJKL', 'MNOP')))
    # bunting across the street
    for row, y0 in ((0, 16), (1, 28)):
        for i, x in enumerate(range(0, BW, 6)):
            y = y0 + int(6 * math.sin((x + row * 40) / 40.0))
            c.set(x, y, 'O'); c.set(x + 3, y + 1, 'O')
            c.poly([(x, y + 1), (x + 4, y + 1), (x + 2, y + 5)], 'TVXU'[i % 4])
    # cobbles
    for y in range(100, BH):
        for x in range(BW):
            k = y - 100
            sz = 5 + k // 10
            c.set(x, y, 'R' if ((x // sz) + (k // 4)) % 2 else 'Q')
            if k % 4 == 0 or (x + (k // 4) * 3) % sz == 0:
                c.set(x, y, 'S')
    return c, P


def coral(c, x, y, h, col, r):
    ramp = {'I': 'IJK', 'J': 'IJK', 'L': 'LMN', 'M': 'LMN', 'T': 'TUV', 'U': 'TUV'}[col]
    if r.random() < .4:                          # round brain coral
        blob(c, x, y - h // 4, max(4, h // 3), max(3, h // 4), ramp)
        for k in range(-h // 3 + 2, h // 3 - 1, 3):
            c.line(x + k, y - h // 4 - 2, x + k + 1, y - h // 4 + 2, ramp[2])
        return
    c.rect(x - 1, y - h, x + 1, y, ramp[1]); c.rect(x + 1, y - h, x + 1, y, ramp[2])
    for k in range(3):
        yy = y - h // 3 - k * h // 4
        d = r.choice((-1, 1))
        for w in (0, 1):
            c.line(x, yy + w, x + d * 6, yy - 5 + w, ramp[1]); c.line(x + d * 6 + w, yy - 5, x + d * 6 + w, yy - 10, ramp[1])
        c.set(x + d * 6, yy - 11, ramp[0])
    c.ellipse(x, y - h, 2, 2, ramp[0], under=False)


def coast3():
    P = mkpal('bg_coast3', {
        'ABCD': '#3fb0d8',      # water
        'EFG': '#1f5a9a',       # deep
        'QRS': '#e8dcae',       # sand
        'IJK': '#ff7aa8', 'LMN': '#ffb04a', 'TUV': '#9a6aff',
        'wxy': '#3fae6a',       # kelp
        'cd': ['#dff8ff', '#a8e8ff'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['A', 'A', 'B', 'B', 'C', 'C', 'E'], wobble=2)
    r = random.Random(8)
    for x0 in (30, 100, 170, 230):                 # light rays
        for y in range(0, 90):
            for k in range(3):
                x = x0 + k + y // 3
                if (x + y) % 2 == 0 and c.get(x, y) in ('A', 'B'):
                    c.set(x, y, 'c')
    # far reef silhouette
    ridge(c, 92, 6, 18, 7, 'EFG', ph=2)
    # sand floor
    ground(c, 100, 'Q', 'R', edge='S')
    # corals and kelp at both sides and the back
    for x in list(range(4, 60, 7)) + list(range(196, 254, 7)):
        coral(c, x, 104 + r.randrange(3), r.randrange(14, 34), r.choice('ILT'), r)
    for x in range(70, 190, 13):
        coral(c, x, 98, r.randrange(6, 14), r.choice('JMU'), r)
    for x in (30, 52, 214, 240):
        for k in range(60):
            kx = x + int(3 * math.sin(k / 6.0))
            c.rect(kx, 104 - k, kx + 1, 104 - k, 'wxy'[k % 3 == 0])
            if k % 7 == 3:
                c.rect(kx + 2, 104 - k, kx + 4, 105 - k, 'w')
    for _ in range(30):                             # bubbles
        x, y = r.randrange(BW), r.randrange(10, 96)
        c.ellipse(x, y, 1, 1, 'd', under=False); c.set(x - 1, y - 1, 'c')
    for _ in range(14):                             # shells
        x, y = r.randrange(BW), r.randrange(108, BH)
        c.rect(x, y, x + 2, y + 1, 'S')
    return c, P


# ======================================================================
# Volcano Stage
def smoke(c, x, y, r, n=6, ramp='cdef'):
    for k in range(n):
        blob(c, x + int(6 * math.sin(k * 1.3)) + k * 3, y - k * 7, 5 + k, 4 + k // 2, ramp)


def volcano1():
    P = mkpal('bg_volcano1', {
        'ABCD': '#a8443a',      # smoky red sky
        'EFG': '#5a2a3a',       # high sky
        'cdef': '#8a7a82',      # smoke
        'ghij': '#4a3040',      # far volcano
        'klmn': '#5a4a4a',      # mid rocks
        'opqr': '#625654',      # ash road
        'TUV': '#ffb347',       # lava glow
        'yz': ['#2a1a1a', '#3a2a2a'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['G', 'F', 'F', 'E', 'D', 'C', 'B', 'B'], wobble=1)
    r = random.Random(17)
    poly(c, [(80, 90), (136, 30), (150, 30), (210, 90)], 'ghij', sm=0, roundness=0.1)
    for k in range(6):                               # lava rivulets
        x = 138 + k * 3 - 8
        c.line(x, 32, x - 8 + k * 4, 88, 'TU'[k % 2])
    c.rect(134, 28, 152, 31, 'T')
    smoke(c, 140, 24, r)
    ridge(c, 96, 5, 22, 9, 'klmn', ph=2)
    ground(c, 100, 'o', 'p', edge='q')
    for _ in range(40):                               # embers in the air
        x, y = r.randrange(BW), r.randrange(0, 96)
        c.set(x, y, r.choice('TU'))
    for x, h in ((18, 30), (236, 26)):                # dead trees
        c.rect(x, 100 - h, x + 1, 100, 'y')
        c.line(x, 100 - h + 8, x - 6, 100 - h + 2, 'y'); c.line(x + 1, 100 - h + 12, x + 7, 100 - h + 6, 'y')
    for x, y, w in ((40, 120, 8), (200, 128, 10), (110, 138, 6)):
        blob(c, x, y, w, w // 2 + 1, 'klmn')
    c.rect(0, 104, BW - 1, 104, 'q')
    return c, P


def volcano2():
    P = mkpal('bg_volcano2', {
        'ABCD': '#3a2430',      # cave dark
        'EFGH': '#5a3a40',      # cliffs
        'TUV': '#ffcf5a',       # lava light
        'PQR': '#ff6a2a',       # lava deep
        'opqr': '#3a2a2e',      # black rock floor
        'yz': ['#2a1a20', '#1a1014'],
    })
    c = Canvas(BW, BH)
    r = random.Random(23)
    bands(c, 0, 100, ['D', 'C', 'C', 'B', 'B'])
    # cliffs with lava falls
    for x, w in ((20, 50), (100, 60), (190, 56)):
        pts = [(x - w // 2, 100), (x - w // 2 + 4, 60), (x - w // 2 + 9, 34), (x - w // 2 + 6, 12), (x - 4, 2), (x + w // 2 - 6, 8), (x + w // 2 - 2, 40), (x + w // 2 + 3, 70), (x + w // 2, 100)]
        poly(c, pts, 'EFGH', sm=0, roundness=0.1)
        for y in range(16, 98, 9):                   # rock strata
            xs = [xx for xx in range(x - w // 2, x + w // 2 + 4) if c.get(xx, y) in ('E', 'F', 'G', 'H')]
            if xs:
                a, b2 = xs[0] + r.randrange(2, 6), xs[-1] - r.randrange(2, 8)
                c.line(a, y, b2, y + r.randrange(-1, 2), 'H')
                c.line(a, y - 1, a + (b2 - a) // 3, y - 1, 'E')
    for x in (58, 150, 228):
        for y in range(0, 96):
            for k in range(-3, 4):
                ch = 'T' if abs(k) < 1 else ('U' if abs(k) < 3 else 'P')
                if (y + k * 5) % 9 == 0 and abs(k) == 3:
                    ch = 'Q'
                c.set(x + k + int(math.sin(y / 9.0)), y, ch)
    # lava pool at the back with a bright rim
    bands(c, 88, 99, ['T', 'U', 'P', 'Q'])
    for _ in range(30):
        x, y = r.randrange(BW), r.randrange(89, 99)
        c.ellipse(x, y, 2, 1, 'T', under=False)
    ground(c, 100, 'o', 'p', edge='T')
    c.rect(0, 101, BW - 1, 101, 'U')
    for _ in range(18):
        x, y = r.randrange(BW), r.randrange(106, BH)
        c.line(x, y, x + r.randrange(4, 12), y + r.randrange(-1, 2), 'P')
    return c, P


def speaker(c, x, y0, y1, w, ramp, cone):
    c.rect(x, y0, x + w - 1, y1, ramp[1]); c.rect(x + w - 2, y0, x + w - 1, y1, ramp[2]); c.rect(x, y0, x + w - 1, y0, ramp[0])
    for cy in range(y0 + 8, y1 - 4, 14):
        c.ellipse(x + w // 2, cy, w // 2 - 3, w // 2 - 3, cone[1], under=False)
        c.ellipse(x + w // 2, cy, w // 4, w // 4, cone[2], under=False)
        c.set(x + w // 2 - 1, cy - 1, cone[0])


def volcano3():
    P = mkpal('bg_volcano3', {
        'ABCD': '#5a1a2a',      # night red
        'EFG': '#2a0a1a',
        'ghij': '#4a2a30',      # crater walls
        'klmn': '#2a2a32',      # speakers
        'opq': ['#8a8a96', '#4a4a56', '#1a1a22'],
        'rst': '#4a3a3a',       # stage floor
        'TUV': '#ffb347',
        'W1': ['#fff6c8', '#ffe08a'],
        'PR': ['#ff5ec4', '#5ef0ff'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 80, ['F', 'E', 'E', 'D', 'C', 'B'])
    r = random.Random(29)
    for _ in range(60):
        x, y = r.randrange(BW), r.randrange(0, 60)
        c.set(x, y, 'T' if r.random() < .3 else 'C')
    ridge(c, 78, 8, 26, 11, 'ghij', ph=4)
    bands(c, 78, 88, ['T', 'U', 'V'])               # lava glow behind the stage
    # lighting truss + coloured beams
    c.rect(20, 14, 236, 16, 'k')
    for i, x in enumerate(range(36, 230, 32)):
        c.rect(x - 2, 17, x + 2, 20, 'n')
        col = 'PRW'[i % 3]
        for y in range(21, 98):
            spread = (y - 21) // 5
            for xx in (x - spread, x + spread):
                if (y + xx) % 2 == 0:
                    c.set(xx, y, col)
    # stage riser
    c.rect(0, 88, BW - 1, 100, 's'); c.rect(0, 88, BW - 1, 89, 't')
    speaker(c, 2, 34, 100, 26, 'klmn', 'opq')
    speaker(c, 228, 34, 100, 26, 'klmn', 'opq')
    speaker(c, 30, 60, 100, 18, 'klmn', 'opq')
    speaker(c, 208, 60, 100, 18, 'klmn', 'opq')
    ground(c, 100, 'r', 's', edge='T')
    for x in range(0, BW, 16):                       # floor lights along the edge
        c.rect(x + 6, 101, x + 9, 102, 'TUV'[(x // 16) % 2])
    return c, P


# ======================================================================
# Frost Cathedral
def snow_pine(c, x, y, h, ramp, snow):
    for k in range(h):
        w = 1 + (k * 7) // h
        yy = y - h + k
        c.rect(x - w, yy, x + w, yy, ramp[1] if k % 4 else ramp[2])
        if k % 4 == 1:
            c.rect(x - w, yy, x, yy, snow)
    c.rect(x, y, x, y + 2, 'O')


def gothic_window(c, x, y, w, h, frame, glass):
    c.rect(x - 1, y, x + w, y + h, frame)
    for yy in range(y + w // 2, y + h):
        c.rect(x + 1, yy, x + w - 2, yy, glass[(yy // 4) % len(glass)])
    for k in range(w // 2):                         # pointed top
        c.rect(x + w // 2 - k, y - w // 2 + k + 1, x + w // 2 + k - 1, y + w // 2, glass[0])
        c.set(x + w // 2 - k - 1, y - w // 2 + k + 1, frame); c.set(x + w // 2 + k, y - w // 2 + k + 1, frame)
    c.line(x + w // 2, y, x + w // 2, y + h, frame)


def frost1():
    P = mkpal('bg_frost1', {
        'ABCD': '#a8c8f0',      # winter sky
        'cdef': '#ffffff',
        'ghij': '#c8d8f0',      # far snowy peaks
        'klmn': '#3a6a7a',      # pines
        'opqr': '#f2f8ff',      # snow ground
        'stu': '#7a8aa8',       # cathedral
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['B', 'B', 'A', 'A', 'A'])
    r = random.Random(31)
    for x, w, h in ((30, 46, 44), (110, 50, 52), (200, 56, 46)):
        poly(c, [(x - w, 92), (x, 92 - h), (x + w, 92)], 'ghij', sm=0, roundness=0.1)
        c.poly([(x - 9, 92 - h + 12), (x, 92 - h), (x + 9, 92 - h + 12), (x + 3, 92 - h + 9), (x - 3, 92 - h + 13)], 'c')
    # cathedral on the far hill with a rose window
    c.rect(150, 60, 186, 92, 't'); c.rect(160, 40, 170, 60, 't'); c.poly([(158, 40), (165, 26), (172, 40)], 'u')
    c.poly([(148, 60), (168, 48), (188, 60)], 'u')
    c.ellipse(165, 70, 4, 4, 'A', under=False); c.rect(162, 80, 168, 92, 'u')
    ridge(c, 96, 3, 30, 12, 'opqr', ph=1)
    for x in range(0, BW, 13):
        if 40 < x < 216:
            snow_pine(c, x + r.randrange(-3, 4), 98, r.randrange(12, 20), 'klmn', 'o')
    ground(c, 100, 'o', 'p', edge='q')
    snow_pine(c, 12, 110, 44, 'klmn', 'o'); snow_pine(c, 242, 112, 40, 'klmn', 'o')
    for _ in range(120):                            # snowfall
        x, y = r.randrange(BW), r.randrange(0, BH)
        c.set(x, y, 'c')
        if r.random() < .2:
            c.set(x + 1, y, 'c')
    return c, P


def frost2():
    P = mkpal('bg_frost2', {
        'ABCD': '#5a6a90',      # stone walls
        'EFGH': '#2a3050',      # shadow
        'IJK': ['#e8f8ff', '#9fd6ff', '#5a9ad4'],   # ice pipes
        'LMN': ['#7ff0ff', '#3a7ae0', '#9a6aff'],   # stained glass
        'opqr': '#8a96b8',      # floor
        'S': ['#c8a24a'],
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['F', 'E', 'E', 'H'])
    r = random.Random(37)
    # columns and pointed windows
    for i, x in enumerate(range(0, BW, 52)):
        cylinder(c, x, x + 10, 0, 100, 'ABCD')
        if i < 5:
            gothic_window(c, x + 22, 22, 12, 40, 'O', 'LMN')
    # the great organ in the middle
    for i, x in enumerate(range(92, 166, 6)):
        h = 70 - abs(i - 6) * 6
        c.rect(x, 96 - h, x + 4, 96, 'J'); c.rect(x, 96 - h, x + 1, 96, 'I'); c.rect(x + 4, 96 - h, x + 4, 96, 'K')
        c.poly([(x, 96 - h), (x + 4, 96 - h), (x + 2, 93 - h)], 'I')
        c.poly([(x + 1, 96 - h + 12), (x + 3, 96 - h + 12), (x + 2, 96 - h + 9)], 'K')
    c.rect(88, 86, 170, 100, 'E'); c.rect(88, 86, 170, 87, 'S'); c.rect(94, 90, 164, 92, 'I')
    for x in range(95, 164, 3):
        c.set(x, 90, 'O')
    # floor with a long carpet
    for y in range(100, BH):
        k = y - 100
        for x in range(BW):
            c.set(x, y, 'p' if ((x // (8 + k // 6)) + k // 5) % 2 else 'o')
        c.rect(118 - k, y, 138 + k, y, 'M')
        c.set(118 - k, y, 'S'); c.set(138 + k, y, 'S')
    c.rect(0, 100, BW - 1, 100, 'q')
    for _ in range(40):                             # drifting frost motes
        x, y = r.randrange(BW), r.randrange(0, 98)
        c.set(x, y, 'I')
    return c, P


def frost3():
    P = mkpal('bg_frost3', {
        'ABCD': '#3a4a8a',      # night sky through arches
        'cdef': '#ffffff',
        'EFGH': '#6a7a98',      # stone
        'KLM': '#e0a84a',       # bronze bell
        'opqr': '#7a5a46',      # wooden floor
        'ghij': '#c8d8f0',      # snowy rooftops far below
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['D', 'C', 'C', 'B', 'B', 'A'])
    r = random.Random(41)
    stars(c, r, 50, 70, ['c', 'd'])
    ridge(c, 96, 4, 14, 6, 'ghij', ph=3)
    # stone arches framing the sky
    for x0 in (0, 86, 172):
        c.rect(x0, 0, x0 + 12, 100, 'F'); c.rect(x0 + 10, 0, x0 + 12, 100, 'G'); c.rect(x0, 0, x0 + 1, 100, 'E')
    for k in range(0, 40):
        for x0 in (12, 98, 184):
            yy = int(34 - math.sqrt(max(0, 37 * 37 - (k - 37) ** 2)) * .8)
            c.rect(x0 + k, 0, x0 + k, max(0, yy), 'F')
            c.rect(86 - k + x0 - 12, 0, 86 - k + x0 - 12, max(0, yy), 'F')
    c.rect(0, 0, BW - 1, 4, 'G')
    # the great bell hanging in the middle arch
    c.rect(127, 0, 128, 14, 'O'); c.rect(118, 12, 138, 14, 'O')
    poly(c, [(110, 52), (114, 28), (122, 16), (128, 14), (134, 16), (142, 28), (146, 52)], 'KLM', sm=1)
    c.rect(106, 52, 150, 55, 'L'); c.rect(106, 52, 150, 52, 'K')
    blob(c, 128, 58, 4, 4, 'KLM')
    c.line(116, 34, 140, 34, 'M'); c.line(115, 40, 141, 40, 'M')
    # wooden floor planks
    for y in range(100, BH):
        for x in range(BW):
            c.set(x, y, 'p' if (x // 14 + (y - 100) // 8) % 2 else 'o')
            if (y - 100) % 8 == 0:
                c.set(x, y, 'q')
    c.rect(0, 100, BW - 1, 101, 'r')
    for _ in range(50):
        x, y = r.randrange(BW), r.randrange(0, 98)
        if c.get(x, y) in ('A', 'B', 'C', 'D'):
            c.set(x, y, 'c')
    return c, P


# ======================================================================
# Starlight Arcade
def chunky(c, x0, y0, x1, y1, ch, step=4):
    for y in range(y0, y1 + 1, step):
        for x in range(x0, x1 + 1, step):
            c.rect(x, y, x + step - 1, y + step - 1, ch)


def arcade1():
    P = mkpal('bg_arcade1', {
        'ABCD': '#6a8aff',      # dusk sky
        'EFG': '#ff8ad8',       # horizon glow
        'cd': ['#ffffff', '#c8d8ff'],
        'ghij': '#3fae6a',      # far blocky hills
        'klmn': '#7aff8a',      # near hills
        'opqr': '#3a2a7a',      # grid plane
        'stu': '#ff5ec4',
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['C', 'B', 'B', 'A', 'E', 'E'])
    r = random.Random(43)
    for _ in range(40):
        x, y = r.randrange(0, BW, 2), r.randrange(0, 50, 2)
        c.rect(x, y, x + 1, y + 1, 'c' if r.random() < .5 else 'd')
    for x, y in ((40, 20), (150, 14), (220, 28)):  # blocky clouds
        for dx, dy, w in ((0, 4, 24), (4, 0, 16)):
            chunky(c, x + dx, y + dy, x + dx + w, y + dy + 3, 'c', 4)
    # stepped hills
    for x, w, h, ch, sh in ((10, 60, 36, 'h', 'i'), (90, 50, 26, 'h', 'i'), (170, 70, 40, 'h', 'i')):
        for k in range(0, h, 4):
            ww = w - k
            c.rect(x - ww // 2, 100 - k - 4, x + ww // 2, 100 - k - 1, ch if k % 8 == 0 else sh)
    for x, w, h in ((50, 40, 18), (130, 36, 14), (220, 44, 20)):
        for k in range(0, h, 4):
            ww = w - k
            c.rect(x - ww // 2, 100 - k - 4, x + ww // 2, 100 - k - 1, 'k' if k % 8 == 0 else 'l')
    # square trees
    for x in (30, 104, 196, 240):
        c.rect(x, 80, x + 1, 100, 'n'); chunky(c, x - 6, 68, x + 6, 79, 'l', 4); c.rect(x - 6, 68, x - 3, 71, 'k')
    # ground: a glowing grid plane running to the horizon
    for y in range(100, BH):
        for x in range(BW):
            c.set(x, y, 'p')
    k = 0
    while 100 + int(k * k * 0.9) < BH:
        c.rect(0, 100 + int(k * k * 0.9), BW - 1, 100 + int(k * k * 0.9), 's')
        k += 1
    for i in range(-11, 12):
        x0 = 128 + i * 12
        c.line(x0, 100, int(x0 + (x0 - 128) * (BH - 100) / 16), BH - 1, 's')
    c.rect(0, 100, BW - 1, 101, 'l')
    for x in range(8, BW, 40):                       # floating sparkle stars
        y = 50 + (x * 7) % 30
        c.rect(x, y, x + 1, y + 1, 's'); c.set(x - 1, y, 't'); c.set(x + 2, y + 1, 't')
    return c, P


def arcade2():
    P = mkpal('bg_arcade2', {
        'ABCD': '#1a2a4a',      # dark sky
        'EFGH': '#2a3a5a',      # chip towers
        'IJ': ['#2ee6a6', '#1a8a6a'],   # traces
        'KL': ['#ffe14d', '#ff5ec4'],
        'opqr': '#1a2236',      # board floor
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['D', 'C', 'C', 'B'])
    r = random.Random(47)
    # chip skyscrapers with pins and glowing windows
    for x, w, h in ((6, 30, 70), (44, 22, 52), (74, 36, 80), (120, 26, 60), (156, 40, 76), (204, 24, 56), (232, 26, 70)):
        top = 100 - h
        c.rect(x, top, x + w - 1, 100, 'F'); c.rect(x + w - 3, top, x + w - 1, 100, 'G'); c.rect(x, top, x + w - 1, top, 'E')
        for y in range(top + 4, 98, 5):
            c.set(x - 1, y, 'H'); c.set(x + w, y, 'H')
            for xx in range(x + 3, x + w - 4, 4):
                if r.random() < .3:
                    c.rect(xx, y, xx + 1, y + 1, r.choice('IKL'))
        c.ellipse(x + 4, top + 3, 1, 1, 'I', under=False)
    # glowing traces running across the board floor
    for y in range(100, BH):
        for x in range(BW):
            c.set(x, y, 'p' if (x // 10 + (y - 100) // 6) % 2 else 'o')
    c.rect(0, 100, BW - 1, 100, 'I')
    for k in range(9):
        x, y = r.randrange(BW), r.randrange(104, BH)
        L = r.randrange(20, 60)
        c.line(x, y, x + L, y, 'J'); c.line(x + L, y, x + L + 6, y - 6 if y > 110 else y + 6, 'J')
        c.ellipse(x, y, 1, 1, 'I', under=False)
    # data streams falling in the sky
    for x in range(4, BW, 12):
        y0 = r.randrange(0, 40)
        for y in range(y0, y0 + r.randrange(10, 30), 3):
            c.set(x, y, 'J')
        c.set(x, y0 + 30, 'I')
    return c, P


def arcade3():
    P = mkpal('bg_arcade3', {
        'ABCD': '#0e1030',      # space
        'cd': ['#ffffff', '#9ad8ff'],
        'EFG': '#ff8a5a',       # planet
        'HIJK': '#5a6a8a',      # hull
        'LM': ['#5ef0ff', '#ffe14d'],
        'opqr': '#3a4258',      # deck floor
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['D', 'C', 'B'])
    r = random.Random(53)
    stars(c, r, 120, 90, ['c', 'd'])
    blob(c, 190, 44, 26, 26, 'EFG')                 # ringed planet
    c.line(150, 52, 232, 38, 'L'); c.line(150, 53, 232, 39, 'c')
    # window frame: thick hull ribs
    c.rect(0, 0, BW - 1, 10, 'I'); c.rect(0, 9, BW - 1, 10, 'J')
    for x in (0, 84, 170, 246):
        c.rect(x, 0, x + 10, 100, 'I'); c.rect(x + 8, 0, x + 10, 100, 'J'); c.rect(x, 0, x + 1, 100, 'H')
    c.rect(0, 84, BW - 1, 100, 'I'); c.rect(0, 84, BW - 1, 85, 'H')
    # consoles with blinking lights
    for x in (20, 110, 196):
        c.rect(x, 74, x + 40, 92, 'J'); c.poly([(x, 74), (x + 40, 74), (x + 36, 68), (x + 4, 68)], 'H')
        for k in range(6):
            c.rect(x + 4 + k * 6, 78, x + 6 + k * 6, 79, 'LM'[(k + x) % 2])
        c.rect(x + 6, 82, x + 34, 88, 'A'); c.line(x + 8, 86, x + 32, 84, 'L')
    # deck plates
    for y in range(100, BH):
        for x in range(BW):
            k = y - 100
            c.set(x, y, 'p' if ((x // (16 + k // 4)) + k // 10) % 2 else 'o')
            if k % 10 == 0:
                c.set(x, y, 'q')
    c.rect(0, 100, BW - 1, 101, 'L')
    for x in range(10, BW, 30):
        c.rect(x, 101, x + 3, 101, 'M')
    return c, P


# ======================================================================
# Noise King's Castle
def battlements(c, y, ramp, step=12):
    c.rect(0, y, BW - 1, y + 6, ramp[1])
    for x in range(0, BW, step):
        c.rect(x, y - 6, x + step // 2 - 1, y, ramp[1]); c.rect(x, y - 6, x + step // 2 - 1, y - 6, ramp[0])
    c.rect(0, y + 6, BW - 1, y + 7, ramp[2])


def bricks(c, x0, y0, x1, y1, base, line, h=5, w=12):
    c.rect(x0, y0, x1, y1, base)
    for y in range(y0, y1 + 1, h):
        c.line(x0, y, x1, y, line)
        off = (y // h) % 2 * (w // 2)
        for x in range(x0 + off, x1, w):
            c.line(x, y, x, min(y1, y + h - 1), line)


def castle1():
    P = mkpal('bg_castle1', {
        'ABCD': '#5a2a6a',      # stormy sky
        'cdef': '#7a6a9a',      # storm clouds
        'EFGH': '#5a5070',      # walls
        'IJK': '#ff4f9a',       # noise lightning / glow
        'opqr': '#4a3a5a',      # drawbridge stone
        'stu': '#7a5236',       # gate wood
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['D', 'C', 'C', 'B', 'B'])
    r = random.Random(59)
    for x, y, s2 in ((30, 14, 1.4), (110, 8, 1.2), (190, 18, 1.5), (250, 10, 1.0)):
        cloud(c, x, y, s2)
    for pts in (((70, 0), (62, 18), (70, 22), (60, 44)), ((200, 4), (208, 20), (198, 26), (206, 40))):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            c.line(x0, y0, x1, y1, 'I'); c.line(x0 + 1, y0, x1 + 1, y1, 'J')
    # the great gate wall
    bricks(c, 0, 40, BW - 1, 100, 'F', 'G')
    battlements(c, 40, 'EFG', 14)
    for x in (24, 220):                              # towers
        bricks(c, x - 18, 14, x + 18, 100, 'E', 'G')
        for k in range(0, 36, 9):
            c.rect(x - 18 + k, 8, x - 18 + k + 4, 14, 'E')
        c.rect(x - 3, 30, x + 2, 42, 'Q'); c.rect(x - 2, 32, x + 1, 40, 'I')
    # gate arch with a portcullis
    c.rect(100, 52, 156, 100, 'Q')
    for k in range(28):
        yy = int(52 - math.sqrt(max(0, 28 * 28 - (k - 28) ** 2)) * .45)
        c.rect(100 + k, yy, 100 + k, 52, 'Q'); c.rect(156 - k, yy, 156 - k, 52, 'Q')
    for x in range(104, 154, 6):
        c.rect(x, 42, x + 1, 92, 'H')
    for y in range(50, 92, 8):
        c.rect(102, y, 154, y + 1, 'H')
    # banners
    for x in (70, 180):
        c.rect(x, 48, x + 12, 76, 'I'); c.poly([(x, 76), (x + 12, 76), (x + 6, 82)], 'I'); c.rect(x, 48, x + 12, 49, 'K')
        c.line(x + 6, 54, x + 6, 66, 'Q'); c.rect(x + 3, 64, x + 6, 67, 'Q')
    ground(c, 100, 'o', 'p', edge='q')
    for x in range(0, BW, 20):                       # drawbridge planks
        c.line(x, 100, x - 16, BH - 1, 'q')
    return c, P


def castle2():
    P = mkpal('bg_castle2', {
        'ABCD': '#3a2a4a',      # hall walls
        'EFGH': '#7a6aa0',      # pillars
        'IJK': '#ff4f9a', 'LMN': '#9b6bff',
        'opqr': '#4a3a6a',      # floor
        'stu': '#ffcf6a',       # torches
    })
    c = Canvas(BW, BH)
    bricks(c, 0, 0, BW - 1, 100, 'B', 'C', 6, 16)
    r = random.Random(61)
    # broken mirrors (echoes) between pillars
    for x in (40, 104, 168, 232):
        cylinder(c, x - 7, x + 7, 0, 100, 'EFGH')
        c.rect(x - 9, 92, x + 9, 100, 'F'); c.rect(x - 9, 0, x + 9, 6, 'F')
    for x in (72, 136, 200):
        c.rect(x - 14, 24, x + 14, 78, 'O'); c.rect(x - 12, 26, x + 12, 76, 'L')
        c.rect(x - 12, 26, x + 12, 40, 'M')
        c.line(x - 10, 30, x + 6, 70, 'I'); c.line(x + 8, 28, x - 4, 50, 'I'); c.line(x - 12, 60, x + 12, 52, 'K')
    # torches on the pillars
    for x in (40, 104, 168, 232):
        c.rect(x - 1, 46, x + 1, 54, 'O')
        blob(c, x, 42, 3, 5, 'stu')
    # long carpet floor
    for y in range(100, BH):
        k = y - 100
        for x in range(BW):
            c.set(x, y, 'p' if ((x // (10 + k // 5)) + k // 6) % 2 else 'o')
        c.rect(114 - k, y, 142 + k, y, 'K' if k % 6 else 'J')
        c.set(114 - k, y, 's'); c.set(142 + k, y, 's')
    c.rect(0, 100, BW - 1, 101, 'q')
    for _ in range(30):
        x, y = r.randrange(BW), r.randrange(0, 98)
        c.set(x, y, 'K')
    return c, P


def castle3():
    P = mkpal('bg_castle3', {
        'ABCD': '#2a1a3a',      # throne room dark
        'EFGH': '#6b3a6e',      # walls
        'IJK': '#ff006e',       # noise glow
        'LMN': '#ffcf4a',       # gold
        'opqr': '#3a2a4a',      # floor
        'stu': '#4a1942',       # banners
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['D', 'C', 'C', 'B'])
    r = random.Random(67)
    # huge speaker walls behind the throne (the King's noise machine)
    for x in (16, 196):
        c.rect(x, 10, x + 44, 100, 'F'); c.rect(x + 40, 10, x + 44, 100, 'G'); c.rect(x, 10, x + 44, 11, 'E')
        for cy in (30, 62):
            c.ellipse(x + 22, cy, 15, 15, 'Q', under=False); c.ellipse(x + 22, cy, 10, 10, 'H', under=False)
            c.ellipse(x + 22, cy, 4, 4, 'I', under=False)
        for k in range(3):                           # noise rings
            for a in range(0, 360, 6):
                rr = math.radians(a)
                px, py = int(x + 22 + (18 + k * 5) * math.cos(rr)), int(46 + (40 + k * 5) * math.sin(rr))
                if c.get(px, py) in ('A', 'B', 'C', 'D'):
                    c.set(px, py, 'J')
    # banners
    for x in (78, 166):
        c.rect(x, 0, x + 12, 50, 's'); c.poly([(x, 50), (x + 12, 50), (x + 6, 56)], 's')
        c.rect(x + 2, 18, x + 10, 26, 'L'); c.rect(x + 4, 14, x + 8, 18, 'L')
    # the empty throne on a dais (the King is the one fighting you)
    c.rect(96, 84, 160, 100, 'G'); c.rect(96, 84, 160, 85, 'L')
    c.rect(104, 76, 152, 84, 'F'); c.rect(104, 76, 152, 77, 'L')
    c.rect(114, 30, 142, 76, 'stu'[0]); c.rect(114, 30, 142, 32, 'L')
    c.poly([(112, 30), (128, 12), (144, 30)], 'L'); c.rect(126, 18, 130, 24, 'I')
    c.rect(118, 56, 138, 70, 'u'); c.rect(110, 50, 114, 76, 'L'); c.rect(142, 50, 146, 76, 'L')
    ground(c, 100, 'o', 'p', edge='I')
    for _ in range(40):
        x, y = r.randrange(BW), r.randrange(0, 98)
        if c.get(x, y) in ('A', 'B', 'C', 'D'):
            c.set(x, y, 'K')
    return c, P


BGS = {'bamboo1': bamboo1, 'bamboo2': bamboo2, 'bamboo3': bamboo3, 'neon1': neon1, 'neon2': neon2, 'neon3': neon3, 'coast1': coast1, 'coast2': coast2, 'coast3': coast3, 'volcano1': volcano1, 'volcano2': volcano2, 'volcano3': volcano3, 'frost1': frost1, 'frost2': frost2, 'frost3': frost3, 'arcade1': arcade1, 'arcade2': arcade2, 'arcade3': arcade3, 'castle1': castle1, 'castle2': castle2, 'castle3': castle3}
IMAGES = {f'bg_{k}': ((lambda f=f: render(f)), f'backgrounds/bg_{k}.png') for k, f in BGS.items()}
