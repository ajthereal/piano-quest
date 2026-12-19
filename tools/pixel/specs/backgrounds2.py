"""Battle backgrounds, second pass: 256x144, far / mid / near layers,
banded skies (no noise), form-shaded shapes. Fighters stand on rows 100-143."""
import math
import random

from pixel import Palette, Canvas, hue_ramp, shape, smooth

BW, BH = 256, 144


def mkpal(name, groups, extra=None):
    cols, ramps = {'O': '#1d1627', 'W': '#ffffff'}, {}
    for letters, base in groups.items():
        r = hue_ramp(base, 1, len(letters) - 2, 16)
        cols.update(dict(zip(letters, r)))
        ramps[letters] = letters
    if extra:
        cols.update(extra)
    return Palette(cols, ramps=ramps, name=name)


def bands(c, y0, y1, cols, wobble=0, seed=0):
    """Hard horizontal colour bands with a 1px stepped edge (no dithering)."""
    n = len(cols)
    for x in range(c.w):
        off = int(wobble * math.sin(x / 11.0 + seed))
        for y in range(y0, y1 + 1):
            i = min(n - 1, max(0, int((y - y0 + off) * n / (y1 - y0 + 1))))
            c.set(x, y, cols[i])


def blob(c, cx, cy, rx, ry, ramp, **kw):
    c.form(shape(BW, BH, ellipse=(cx, cy, rx, ry)), ramp, **kw)


def poly(c, pts, ramp, sm=1, **kw):
    c.form(shape(BW, BH, pts=pts, smooth_n=sm), ramp, **kw)


def cylinder(c, x0, x1, y0, y1, ramp):
    """Vertical cylinder shaded across its width, light from the left."""
    w = x1 - x0 + 1
    prof = [0.15, 0.35, 0.6, 0.85]
    for x in range(x0, x1 + 1):
        t = (x - x0 + .5) / w
        i = sum(1 for p in prof[:len(ramp) - 1] if t > p)
        i = min(len(ramp) - 1, max(0, i - (1 if t < 0.12 else 0)))
        for y in range(y0, y1 + 1):
            c.set(x, y, ramp[i])


def cloud(c, x, y, s=1.0):
    parts = [(-10, 2, 9, 5), (0, -2, 10, 7), (11, 1, 8, 5), (5, 3, 9, 4)]
    m = Canvas(BW, BH)
    for dx, dy, rx, ry in parts:
        m.ellipse(int(x + dx * s), int(y + dy * s), int(rx * s), int(ry * s), '#', under=False)
    pts = {(px, py) for px, py in m.mask() if py <= y + 5 * s}
    c.form(pts, 'cdef', bands=(0.62, 0.36, 0.16), roundness=0.3)


def grass_blades(c, x0, x1, ybase, h, cols, r, n):
    for _ in range(n):
        x = r.randrange(x0, x1)
        hh = r.randrange(h // 2, h)
        lean = r.choice((-1, 0, 1))
        col = r.choice(cols)
        for k in range(hh):
            c.set(x + (lean * k) // 4, ybase - k, col)


# ---------------------------------------------------------------- meadow
def meadow():
    P = mkpal('bg_meadow', {
        'ABCD': '#5d97e6',      # sky (lightest first in ramp)
        'cdef': '#ffffff',      # clouds: hue_ramp(white)
        'ghij': '#9aa6d8',      # far mountains
        'klmn': '#5fae5c',      # hills / trees
        'opqr': '#86cf6a',      # field
        'stu': '#ffd15a',       # flowers yellow
        'vwx': '#ff7aa2',       # flowers pink
        'yz': '#8a5a3a',        # trunks / path
    })
    c = Canvas(BW, BH)
    bands(c, 0, 92, ['C', 'C', 'B', 'B', 'B', 'A', 'A'], wobble=1)
    r = random.Random(2)
    for x, y, s in ((46, 20, 1.0), (150, 12, 0.8), (214, 28, 1.1), (100, 36, 0.6)):
        cloud(c, x, y, s)
    # far mountains (atmospheric: pale and blue)
    for x, w, h in ((20, 40, 30), (70, 34, 24), (126, 46, 34), (190, 40, 26), (240, 36, 30)):
        poly(c, [(x - w, 78), (x - 6, 78 - h + 6), (x, 78 - h), (x + 5, 78 - h + 5), (x + w, 78)], 'ghij', sm=0,
             bands=(0.7, 0.45, 0.2), roundness=0.1)
        c.poly([(x - 6, 78 - h + 7), (x, 78 - h), (x + 6, 78 - h + 7), (x + 2, 78 - h + 5), (x - 2, 78 - h + 8)], 'c')
    # mid hills with a tree line
    hill = [(-10, 96), (-10, 80)] + [(x, 82 - int(6 * math.sin(x / 30.0) + 3 * math.sin(x / 13.0))) for x in range(0, 270, 10)] + [(266, 96)]
    poly(c, hill, 'klmn', sm=0, bands=(0.75, 0.45, 0.2), roundness=0.15)
    for x in range(4, 256, 9):
        y = 84 - int(6 * math.sin(x / 30.0) + 3 * math.sin(x / 13.0))
        if r.random() < .7:
            c.rect(x, y - 2, x, y, 'z')
            blob(c, x, y - 6, 4, 5, 'klmn', bands=(0.7, 0.4, 0.15), roundness=0.2)
    # field with perspective bands
    for y in range(92, BH):
        k = (y - 92)
        stripe = int(math.sqrt(k + 1) * 3) % 2
        for x in range(BW):
            c.set(x, y, 'p' if stripe else 'o')
    c.rect(0, 92, BW - 1, 93, 'q')
    # flower clumps
    for _ in range(40):
        x, y = r.randrange(BW), r.randrange(96, BH)
        if c.get(x, y) in ('o', 'p'):
            col = r.choice(('stu', 'vwx', 'c'))
            for dx, dy in ((0, 0), (1, 0), (0, 1), (-1, 0), (0, -1)):
                c.set(x + dx, y + dy, col[0] if (dx or dy) else 's')
    # near layer: tall grass framing the bottom corners
    grass_blades(c, 0, 50, BH - 1, 22, ['n', 'm', 'l'], r, 120)
    grass_blades(c, 206, 256, BH - 1, 22, ['n', 'm', 'l'], r, 120)
    return c, P


# ---------------------------------------------------------------- woods
def woods():
    P = mkpal('bg_woods', {
        'ABCD': '#a9d8a0',      # mist
        'EFGH': '#4b8f5a',      # canopy / leaves
        'IJKL': '#7a5236',      # bark
        'MNOP': '#3f7a4c',      # moss floor
        'QRS': '#e6f7c8',       # light shafts / highlights
        'TUV': '#ff6b6b',       # mushrooms
        'XY': '#1b3328',        # near silhouettes
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['A', 'A', 'B', 'B', 'C'], wobble=1)
    r = random.Random(5)
    # far trunks (pale, in the mist)
    for x in range(6, 256, 22):
        cylinder(c, x, x + 5, 0, 100, 'BCC')
    # mid trunks
    for x, w in ((24, 14), (78, 10), (132, 16), (196, 12), (236, 14)):
        cylinder(c, x, x + w, 0, 104, 'IJKL')
        poly(c, [(x - 6, 106), (x + 2, 94), (x + w - 2, 94), (x + w + 7, 106)], 'IJKL', sm=1)   # roots
        for y in range(10, 96, 9):                                                        # bark marks
            c.line(x + w // 2, y, x + w // 2 + 1, y + 4, 'L')
    # canopy of leaf clusters at the top
    for x in range(-6, 266, 12):
        for y in (2, 10):
            blob(c, x + r.randrange(-3, 4), y + r.randrange(-2, 3), 10, 8, 'EFGH',
                 bands=(0.72, 0.45, 0.2), roundness=0.25)
    # light shafts: lighten what is behind them
    lighter = {'A': 'Q', 'B': 'A', 'C': 'B', 'I': 'Q', 'J': 'I', 'K': 'J', 'E': 'Q', 'F': 'E', 'G': 'F', 'M': 'Q', 'N': 'M', 'O': 'N'}
    for x0 in (50, 160):
        for y in range(16, 120):
            for x in range(x0 + y // 3, x0 + y // 3 + 10):
                ch = c.get(x, y)
                if ch in lighter and (x - x0 - y // 3) not in (0, 9):
                    c.set(x, y, lighter[ch])
    # moss floor with perspective bands
    for y in range(100, BH):
        stripe = int(math.sqrt(y - 99) * 3) % 2
        for x in range(BW):
            if c.get(x, y) is None or y >= 106 or c.get(x, y) in ('A', 'B', 'C'):
                c.set(x, y, 'N' if stripe else 'M')
    # mushrooms and ferns
    for x, y in ((60, 112), (110, 106), (176, 116), (226, 108)):
        c.rect(x, y - 3, x + 1, y, 'R')
        poly(c, [(x - 4, y - 3), (x - 2, y - 7), (x + 3, y - 7), (x + 5, y - 3)], 'TUV', sm=1, rim=False)
        c.set(x - 1, y - 6, 'W'); c.set(x + 2, y - 5, 'W')
    # near layer: dark leaves at the top corners, ferns at the bottom corners
    for cx, cy in ((0, 0), (256, 0)):
        for k in range(14):
            a = math.radians(r.randrange(0, 360))
            blob(c, cx + int(r.randrange(4, 30) * math.cos(a)), cy + int(r.randrange(0, 22) * abs(math.sin(a))), 6, 3, 'XY',
                 bands=(0.5,), roundness=0.0, rim=False)
    return c, P


# ---------------------------------------------------------------- caves
def caves():
    P = mkpal('bg_caves', {
        'ABCDE': '#6a5c9e',     # rock
        'FGH': '#3a2f63',       # deep back wall
        'IJK': '#7ff0ff',       # crystals cyan
        'LMN': '#ff79c6',       # crystals pink
        'PQR': '#8d82c0',       # floor
        'XY': '#140d26',        # near silhouettes
    })
    c = Canvas(BW, BH)
    bands(c, 0, 100, ['H', 'H', 'G', 'G', 'F'], wobble=2)
    r = random.Random(9)
    # back wall boulders
    for _ in range(26):
        x, y = r.randrange(-10, 266), r.randrange(10, 96)
        blob(c, x, y, r.randrange(10, 22), r.randrange(8, 14), 'FGH', bands=(0.7, 0.35), roundness=0.3)
    # glowing veins in the back wall
    for _ in range(6):
        x, y = r.randrange(0, 256), r.randrange(20, 80)
        for k in range(14):
            x += r.choice((-1, 1)); y += r.choice((0, 1))
            c.set(x, y, 'J')
    # stalactites (mid)
    for x in range(-4, 260, 18):
        w, h = r.randrange(5, 9), r.randrange(18, 40)
        poly(c, [(x - w, -2), (x + w, -2), (x + 1, h), (x - 1, h)], 'ABCDE', sm=0, bands=(0.75, 0.5, 0.28, 0.12))
    # stalagmites and crystal clusters (mid)
    for x, h, w in ((14, 40, 12), (70, 26, 9), (196, 34, 11), (244, 44, 13)):
        poly(c, [(x - w, 104), (x - 2, 104 - h), (x + 2, 104 - h), (x + w, 104)], 'ABCDE', sm=0, bands=(0.75, 0.5, 0.28, 0.12))
    for x, y, col in ((44, 100, 'IJK'), (120, 98, 'LMN'), (168, 102, 'IJK'), (226, 98, 'LMN')):
        for dx, h, lean in ((-5, 10, -2), (0, 18, 0), (5, 12, 2), (9, 7, 3)):
            poly(c, [(x + dx - 2, y), (x + dx + lean - 1, y - h), (x + dx + lean + 1, y - h), (x + dx + 2, y)], col, sm=0,
                 bands=(0.6, 0.3), roundness=0.0, rim=False)
    # floor with perspective bands
    for y in range(100, BH):
        stripe = int(math.sqrt(y - 99) * 3) % 2
        for x in range(BW):
            if y > 103 or c.get(x, y) in (None, 'F', 'G', 'H'):
                c.set(x, y, 'Q' if stripe else 'P')
    for _ in range(26):
        x, y = r.randrange(BW), r.randrange(108, BH)
        blob(c, x, y, r.randrange(2, 5), r.randrange(1, 3), 'PQR', bands=(0.6, 0.3), roundness=0.1, rim=False)
    # puddle reflecting a crystal
    poly(c, [(90, 122), (140, 120), (152, 126), (100, 130)], 'FG', sm=2, bands=(0.5,), rim=False)
    c.line(118, 122, 120, 127, 'K'); c.line(119, 122, 121, 126, 'J')
    # near layer: dark rock silhouettes in the corners
    poly(c, [(-2, 144), (-2, 70), (8, 60), (14, 90), (26, 104), (34, 144)], 'XY', sm=1, bands=(0.5,), rim=False)
    poly(c, [(258, 144), (258, 64), (246, 74), (240, 100), (226, 112), (218, 144)], 'XY', sm=1, bands=(0.5,), rim=False)
    poly(c, [(60, -2), (76, -2), (70, 14)], 'XY', sm=0, bands=(0.5,), rim=False)
    poly(c, [(180, -2), (200, -2), (190, 18)], 'XY', sm=0, bands=(0.5,), rim=False)
    return c, P


# ---------------------------------------------------------------- castle
def castle():
    P = mkpal('bg_castle', {
        'ABCD': '#6b3a6e',      # wall bricks
        'EFGH': '#a89ccf',      # stone pillars
        'IJK': '#ff4f9a',       # stained glass pink
        'LMN': '#9b6bff',       # stained glass violet
        'PQRS': '#4a3a6a',      # floor tiles
        'TU': '#b51f4a',        # carpet
        'VWX': '#ffb347',       # fire
        'Y': '#140818',         # near silhouettes / lead lines
        'Z': '#ffd24a',         # gold
    })
    c = Canvas(BW, BH)
    # brick wall
    for y in range(0, 104):
        for x in range(BW):
            row = y // 6
            off = 6 if row % 2 else 0
            edge = (y % 6 == 5) or ((x + off) % 12 == 11)
            c.set(x, y, 'D' if edge else ('B' if (x // 12 + row) % 3 else 'C'))
    for y in range(0, 104, 6):                                      # brick highlights
        for x in range(0, BW, 12):
            off = 6 if (y // 6) % 2 else 0
            c.line(x + off, y, x + off + 9, y, 'A')
    # great stained-glass window
    wx, wy, ww, wh = 128, 8, 28, 70
    win = [(wx - ww, wy + wh), (wx - ww, wy + 22), (wx - 14, wy + 6), (wx, wy), (wx + 14, wy + 6), (wx + ww, wy + 22), (wx + ww, wy + wh)]
    c.poly(win, 'Y')
    inner = [(x + (2 if x < wx else -2 if x > wx else 0), y + (2 if y < wy + wh else -2)) for x, y in win]
    c.poly(inner, 'L')
    r = random.Random(3)
    for y in range(wy + 2, wy + wh - 1):
        for x in range(wx - ww + 2, wx + ww - 1):
            if c.get(x, y) in ('L',):
                cell = ((x - wx) // 7 + (y - wy) // 9) % 4
                c.set(x, y, 'IJLM'[cell] if cell < 4 else 'L')
    for x in range(wx - ww + 2, wx + ww - 1, 7):                     # lead lines
        for y in range(wy + 2, wy + wh - 1):
            if c.get(x, y) in ('I', 'J', 'L', 'M'):
                c.set(x, y, 'Y')
    for y in range(wy + 4, wy + wh, 9):
        for x in range(wx - ww + 2, wx + ww - 1):
            if c.get(x, y) in ('I', 'J', 'L', 'M'):
                c.set(x, y, 'Y')
    # rose motif (a noise symbol: zigzag) in the middle
    for k, (a, b) in enumerate(zip(range(wx - 12, wx + 12, 4), range(wx - 8, wx + 16, 4))):
        c.line(a, wy + 30 + (5 if k % 2 else -5), b, wy + 30 + (-5 if k % 2 else 5), 'K')
    # light rays from the window onto the wall and floor
    for y in range(wy + wh, 130):
        spread = (y - wy - wh) // 2
        for x in range(wx - ww - spread, wx + ww + spread):
            ch = c.get(x, y)
            if ch in ('B', 'C', 'D', 'P', 'Q'):
                c.set(x, y, {'B': 'A', 'C': 'B', 'D': 'C', 'P': 'Q', 'Q': 'R'}[ch])
    # pillars with capitals and bases
    for x in (16, 70, 186, 240):
        cylinder(c, x - 8, x + 8, 10, 100, 'EFGH')
        cylinder(c, x - 11, x + 11, 4, 10, 'EFGH'); cylinder(c, x - 11, x + 11, 98, 104, 'EFGH')
        c.line(x - 11, 4, x + 11, 4, 'E'); c.line(x - 11, 104, x + 11, 104, 'H')
    # banners between pillars
    for x in (43, 213):
        c.rect(x - 9, 12, x + 9, 60, 'J')
        c.rect(x - 9, 12, x - 7, 60, 'I'); c.rect(x + 6, 12, x + 9, 60, 'K')
        c.poly([(x - 9, 60), (x, 70), (x + 9, 60)], 'J')
        c.line(x - 10, 11, x + 10, 11, 'Z')
        for k, (a, b) in enumerate(zip(range(x - 6, x + 6, 3), range(x - 3, x + 9, 3))):
            c.line(a, 34 + (3 if k % 2 else -3), b, 34 + (-3 if k % 2 else 3), 'Y')
    # braziers
    for x in (100, 156):
        cylinder(c, x - 4, x + 4, 88, 104, 'EFGH')
        poly(c, [(x - 7, 86), (x + 7, 86), (x + 4, 90), (x - 4, 90)], 'ZVX', sm=0, rim=False)
        poly(c, [(x - 5, 86), (x - 2, 76), (x, 70), (x + 2, 77), (x + 5, 86)], 'WVX', sm=1, bands=(0.6, 0.3), rim=False)
        c.line(x, 74, x, 84, 'W')
    # floor: tiles in perspective
    for y in range(104, BH):
        depth = (y - 104) / 40.0
        for x in range(BW):
            u = (x - 128) / (0.4 + depth * 1.6)
            v = math.sqrt(depth + 0.02) * 6
            tile = (int(math.floor(u / 18)) + int(math.floor(v))) % 2
            c.set(x, y, 'Q' if tile else 'R')
    for y in range(104, BH):                                        # carpet to the throne
        half = 18 + (y - 104) // 2
        for x in range(128 - half, 128 + half):
            c.set(x, y, 'U' if x in (128 - half, 128 + half - 1) else 'T')
        c.set(128 - half + 2, y, 'Z'); c.set(128 + half - 3, y, 'Z')
    c.line(0, 104, BW - 1, 104, 'Y')
    # near layer: dark curtain edges
    for x0, sd in ((0, 1), (255, -1)):
        for y in range(0, BH):
            w = 10 + int(4 * math.sin(y / 9.0))
            for k in range(w):
                c.set(x0 + sd * k, y, 'Y' if k < w - 2 else 'D')
    return c, P


ALL = {'bg_meadow': meadow, 'bg_woods': woods, 'bg_caves': caves, 'bg_castle': castle}
