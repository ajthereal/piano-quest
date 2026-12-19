"""Piano Quest world art: 16x16 tiles and props, the world map (250x150,
shown at 4x = the game's 1000x600 map), four battle backgrounds (256x144)
and small UI / effect sprites.
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/world.py OUT
"""
import json
import os
import random

from pixel import Palette, Canvas, Sheet, grid, manifest_entry

PAL = Palette({
    'O': '#1d1627',
    # meadow greens (light -> dark, shadows lean blue)
    'A': '#b8e986', 'B': '#7cc46a', 'b': '#4f9a4f', 'v': '#2f6b48',
    # woods
    'N': '#3f8f5a', 'n': '#2a6346', 'm': '#1a3d33',
    # earth / wood
    'Q': '#e6c18a', 'q': '#b98b57', 'u': '#7d5536', 'U': '#4d2f26',
    # stone (caves, castle)
    'X': '#a59cc0', 'x': '#6f6894', 'z': '#46406b', 'Z': '#2a2546',
    # castle purples / magenta
    'K': '#6b3154', 'k': '#4a1942', 'j': '#2b0f2a', 'M': '#ff3b8f',
    # sky / water
    'I': '#cfeaff', 'i': '#9fd0ff', 'l': '#5d8fe0', 'L': '#3a5fb0',
    # accents
    'W': '#ffffff', 'Y': '#ffe066', 'y': '#e09a2e', 'R': '#ff6b9a', 'C': '#8ff0ff', 'c': '#3a9ed4',
}, ramps={'meadow': 'ABbv', 'woods': 'Nnm', 'earth': 'QquU', 'stone': 'XxzZ',
          'castle': 'Kkj', 'sky': 'IilL', 'gold': 'Yy', 'cyan': 'Cc'}, name='world')

RNG = random.Random(7)

# ------------------------------------------------------------------ tiles

def speckle(c, base, dots, n, seed):
    r = random.Random(seed)
    c.rect(0, 0, c.w - 1, c.h - 1, base)
    for _ in range(n):
        ch = r.choice(dots)
        x, y = r.randrange(c.w), r.randrange(c.h)
        c.set(x, y, ch)
        if r.random() < .5:
            c.set(x + 1, y, ch) if ch != 'A' else c.set(x, y - 1, ch)
    return c


def tile(kind, seed=0):
    c = Canvas(16, 16)
    if kind == 'grass':
        speckle(c, 'B', 'Ab', 14, seed)
        for x, y in ((3, 5), (11, 12)):              # grass tufts
            c.set(x, y, 'b'); c.set(x + 1, y - 1, 'A'); c.set(x + 2, y, 'b')
    elif kind == 'flowers':
        speckle(c, 'B', 'Ab', 8, seed)
        for x, y, f in ((3, 4, 'R'), (11, 3, 'W'), (7, 10, 'Y'), (13, 12, 'R')):
            c.set(x, y, f); c.set(x - 1, y, f); c.set(x + 1, y, f); c.set(x, y - 1, f); c.set(x, y + 1, f)
            c.set(x, y, 'Y' if f != 'Y' else 'W')
    elif kind == 'woods_floor':
        speckle(c, 'n', 'Nm', 16, seed)
    elif kind == 'path':
        speckle(c, 'Q', 'qQ', 10, seed)
        for x, y in ((4, 6), (12, 11)):
            c.set(x, y, 'u'); c.set(x + 1, y, 'q')
    elif kind == 'cave_floor':
        speckle(c, 'z', 'xZ', 18, seed)
        c.line(2, 12, 6, 10, 'Z'); c.line(10, 4, 13, 6, 'Z')
    elif kind == 'castle_floor':
        c.rect(0, 0, 15, 15, 'x')
        for y in (0, 8):
            c.line(0, y, 15, y, 'z')
        for x, y0 in ((0, 0), (8, 8)):
            c.line(x, y0, x, y0 + 7, 'z')
        c.line(1, 1, 7, 1, 'X'); c.line(9, 9, 15, 9, 'X')
    elif kind == 'castle_wall':
        c.rect(0, 0, 15, 15, 'k')
        for y in (0, 5, 10, 15):
            c.line(0, y, 15, y, 'j')
        for y, off in ((0, 0), (5, 4), (10, 0)):
            for x in range(off, 16, 8):
                c.line(x, y, x, y + 5, 'j')
                c.set(x + 1, y + 1, 'K'); c.set(x + 2, y + 1, 'K')
    elif kind == 'water':
        c.rect(0, 0, 15, 15, 'l')
        for x, y in ((2, 4), (9, 9), (5, 13)):
            c.line(x, y, x + 3, y, 'i')
        c.line(12, 3, 14, 3, 'I')
    return c


def prop(kind):
    if kind == 'tree':
        c = Canvas(16, 24)
        c.rect(7, 15, 9, 22, 'u'); c.set(7, 16, 'q'); c.set(9, 20, 'U')
        c.ball(8, 9, 7, 7, 'ABbv')
        c.ball(5, 7, 3, 3, 'AB')
    elif kind == 'pine':
        c = Canvas(16, 24)
        c.rect(7, 19, 8, 22, 'U')
        for i, (y, w) in enumerate(((3, 2), (7, 4), (11, 6), (15, 7))):
            c.poly([(8, y - 3), (8 - w, y + 4), (8 + w + 1, y + 4)], 'n')
            c.line(8, y - 2, 8 - w + 1, y + 3, 'N')
        c.set(8, 0, 'N')
    elif kind == 'bush':
        c = Canvas(16, 16)
        c.ball(8, 10, 6, 4, 'ABbv'); c.set(5, 9, 'R'); c.set(10, 8, 'R')
    elif kind == 'mushroom':
        c = Canvas(16, 16)
        c.rect(7, 10, 8, 13, 'Q')
        c.ball(8, 9, 5, 3, 'RRMk', cut=lambda x, y: y > 9)
        c.set(6, 7, 'W'); c.set(10, 8, 'W')
    elif kind == 'rock':
        c = Canvas(16, 16)
        c.ball(8, 10, 6, 4, 'XxzZ')
    elif kind == 'crystal':
        c = Canvas(16, 16)
        c.poly([(7, 2), (10, 6), (9, 14), (5, 14), (4, 6)], 'c')
        c.poly([(7, 2), (7, 14), (5, 14), (4, 6)], 'C')
        c.poly([(11, 8), (14, 11), (12, 14), (10, 14)], 'c')
        c.set(6, 5, 'W')
    elif kind == 'tower':
        c = Canvas(16, 32)
        c.rect(3, 8, 12, 31, 'k')
        for y in range(10, 31, 5):
            c.line(3, y, 12, y, 'j')
        c.rect(3, 8, 4, 31, 'K')
        c.poly([(2, 9), (8, 0), (14, 9)], 'K')
        c.line(8, 1, 13, 8, 'j')
        c.rect(7, 14, 8, 17, 'M')                    # glowing window
    elif kind == 'castle':
        c = Canvas(48, 40)
        c.rect(6, 14, 41, 39, 'k')
        for y in range(16, 39, 5):
            c.line(6, y, 41, y, 'j')
        for x in range(6, 42, 4):                    # battlements
            c.rect(x, 11, x + 1, 13, 'k')
        for tx in (0, 32):
            c.stamp(prop('tower').to_grid(), tx, 6)
        c.stamp(prop('tower').to_grid(), 16, 0)
        c.poly([(19, 39), (19, 28), (24, 24), (29, 28), (29, 39)], 'j')   # gate
        c.line(24, 25, 24, 39, 'O')
        c.set(22, 32, 'M'); c.set(26, 32, 'M')
    c.outline('O')
    return c


# ------------------------------------------------------------------ map

NODES = [(90, 520), (230, 470), (330, 380), (450, 450), (560, 380), (520, 260),
         (660, 200), (790, 270), (890, 190), (800, 80)]


def area_at(x, y):
    """Which ground a map pixel (native 250x150) belongs to, with wavy borders."""
    wob = int(3 * __import__('math').sin(y / 6.0))
    if y < 38 + wob // 2 and x > 150 + wob:
        return 'castle'
    if x < 98 + wob:
        return 'meadow'
    if x < 152 + wob:
        return 'woods'
    return 'caves'


def world_map():
    W, H = 250, 150
    c = Canvas(W, H)
    ground = {'meadow': ['grass', 'grass', 'flowers'], 'woods': ['woods_floor'],
              'caves': ['cave_floor'], 'castle': ['castle_floor']}
    tiles = {}
    for ty in range(0, H, 16):
        for tx in range(0, W, 16):
            for y in range(ty, min(H, ty + 16)):
                for x in range(tx, min(W, tx + 16)):
                    a = area_at(x, y)
                    key = (a, (tx * 7 + ty * 13) % len(ground[a]))
                    if key not in tiles:
                        tiles[key] = tile(ground[a][key[1]], seed=hash(key) % 97)
                    c.set(x, y, tiles[key].get(x - tx, y - ty))
    # a river between meadow and woods with a bridge under the path
    for y in range(H):
        x0 = 96 + int(3 * __import__('math').sin(y / 9.0))
        for x in range(x0, x0 + 5):
            c.set(x, y, 'l' if (x + y) % 7 else 'i')
        c.set(x0, y, 'L'); c.set(x0 + 4, y, 'L')
    # path through the nodes
    pts = [(x // 4, y // 4) for x, y in NODES]
    path = Canvas(W, H)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        for dx in (-2, -1, 0, 1, 2):
            for dy in (-1, 0, 1):
                path.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, 'Q')
    for y in range(H):
        for x in range(W):
            if path.get(x, y):
                edge = any(path.get(x + a, y + b) is None for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                c.set(x, y, 'q' if edge else ('Q' if (x * 3 + y) % 11 else 'q'))
    # bridge planks where the path crosses the river
    for y in range(H):
        x0 = 96 + int(3 * __import__('math').sin(y / 9.0))
        for x in range(x0 - 1, x0 + 6):
            if path.get(x, y):
                rail = path.get(x, y - 1) is None or path.get(x, y + 1) is None
                c.set(x, y, 'U' if rail else ('u' if x % 2 else 'q'))
    # props, kept off the path and the node circles
    def clear(x, y, r):
        for px, py in pts:
            if (x - px) ** 2 + (y - py) ** 2 < (r + 9) ** 2:
                return False
        return not any(path.get(x + a, y + b) for a in range(-r, r + 1, 2) for b in range(-r, r + 1, 2))
    r = random.Random(3)
    props = {'meadow': ['tree', 'bush', 'tree', 'bush'], 'woods': ['pine', 'pine', 'mushroom', 'pine'],
             'caves': ['crystal', 'rock', 'crystal'], 'castle': []}
    placed = []
    for _ in range(420):
        x, y = r.randrange(4, W - 12), r.randrange(10, H - 4)
        a = area_at(x, y)
        if not props[a] or not clear(x, y, 7):
            continue
        if any(abs(x - px) < 11 and abs(y - py) < 9 for px, py in placed):
            continue
        p = prop(r.choice(props[a]))
        placed.append((x, y))
        c.stamp(p.to_grid(), x - p.w // 2, y - p.h + 2)
    # the castle at the boss node
    castle = prop('castle')
    c.stamp(castle.to_grid(), 200 - 24, 0)
    return c


# ------------------------------------------------------------------ battle backgrounds

def sky(c, bands, y1):
    """Dithered vertical gradient over rows 0..y1 through the given colours."""
    n = len(bands) - 1
    for y in range(0, y1 + 1):
        f = y / max(1, y1) * n
        i = min(n - 1, int(f))
        c.dither(0, y, c.w - 1, y, bands[i], bands[i + 1], f - i)


def hills(c, y0, amp, per, ch, seed, top=None):
    import math
    for x in range(c.w):
        h = y0 + int(amp * math.sin(x / per + seed) + amp / 2 * math.sin(x / (per / 2.3) + seed * 2))
        for y in range(h, c.h):
            c.set(x, y, ch)
        if top:
            c.set(x, h, top)


def bg_meadow():
    c = Canvas(256, 144)
    sky(c, ['l', 'i', 'I'], 80)
    for x, y, r in ((40, 24, 9), (52, 22, 7), (60, 26, 6), (180, 34, 8), (192, 31, 10), (204, 36, 6)):
        c.ball(x, y, r + 3, r, 'WWI')
    hills(c, 70, 6, 22, 'v', 1.0)
    for x in (20, 70, 150, 230):
        c.stamp(prop('tree').to_grid(), x, 62 + (x % 7))
    hills(c, 82, 5, 15, 'b', 2.2, top='B')
    c.rect(0, 96, 255, 143, 'B')
    for y in range(96, 144, 3):
        for x in range((y * 5) % 9, 256, 9):
            c.set(x, y, 'b' if y > 110 else 'A')
    r = random.Random(11)
    for _ in range(60):
        x, y = r.randrange(256), r.randrange(100, 144)
        c.set(x, y, r.choice('RWY'))
    c.rect(0, 96, 255, 97, 'b')
    return c


def bg_woods():
    c = Canvas(256, 144)
    sky(c, ['m', 'n', 'N'], 104)
    r = random.Random(5)
    for layer, (col, w, n) in enumerate((('m', 6, 9), ('U', 10, 6))):
        for i in range(n):
            x = int((i + 0.5) * 256 / n) + r.randrange(-8, 8)
            c.rect(x, 0, x + w, 104, col)
            if layer:
                c.rect(x, 0, x + 1, 104, 'u')
    for x in range(0, 256, 3):                      # canopy
        c.ball(x, r.randrange(0, 10), 8, 6, 'Nnm')
    for x0 in (60, 150, 210):                       # light shafts
        for y in range(10, 104):
            for x in range(x0 + y // 4, x0 + y // 4 + 5):
                if (x + y) % 2 == 0 and c.get(x, y) in ('m', 'n', 'N'):
                    c.set(x, y, 'N')
    c.rect(0, 100, 255, 143, 'n')
    for y in range(100, 144, 3):
        for x in range((y * 7) % 11, 256, 11):
            c.set(x, y, 'N' if y < 118 else 'm')
    for x in (30, 120, 200, 240):
        c.stamp(prop('mushroom').to_grid(), x, 108 + (x % 20))
    return c


def bg_caves():
    c = Canvas(256, 144)
    sky(c, ['Z', 'z', 'x'], 100)
    r = random.Random(9)
    for i in range(18):                             # stalactites
        x = r.randrange(256)
        w, h = r.randrange(4, 10), r.randrange(14, 40)
        c.poly([(x - w, 0), (x + w, 0), (x, h)], 'x')
        c.line(x - w + 1, 0, x, h - 2, 'X')
    for i in range(7):                              # glowing crystals in the back
        x, y = r.randrange(8, 248), r.randrange(60, 96)
        p = prop('crystal')
        c.stamp(p.to_grid(), x, y)
    c.rect(0, 100, 255, 143, 'z')
    hills(c, 100, 2, 9, 'z', 0.4, top='X')
    for y in range(104, 144, 4):
        for x in range((y * 3) % 13, 256, 13):
            c.set(x, y, 'Z'); c.set(x + 1, y, 'x')
    return c


def bg_castle():
    c = Canvas(256, 144)
    wall = tile('castle_wall')
    for y in range(0, 104, 16):
        for x in range(0, 256, 16):
            c.stamp(wall.to_grid(), x, y)
    for x in (24, 104, 152, 232):                   # pillars
        c.rect(x - 7, 0, x + 7, 104, 'x')
        c.rect(x - 7, 0, x - 4, 104, 'X')
        c.rect(x + 4, 0, x + 7, 104, 'z')
        c.rect(x - 9, 96, x + 9, 104, 'z'); c.rect(x - 9, 0, x + 9, 6, 'z')
    for x in (64, 192):                             # banners with a noise zigzag
        c.rect(x - 10, 8, x + 10, 64, 'M')
        c.poly([(x - 10, 64), (x, 74), (x + 10, 64)], 'M')
        c.rect(x - 10, 8, x - 8, 64, 'R')
        for i, (a, b) in enumerate(zip(range(x - 7, x + 8, 3), range(x - 4, x + 11, 3))):
            c.line(a, 36 + (4 if i % 2 else -4), b, 36 + (-4 if i % 2 else 4), 'j')
    c.rect(0, 104, 255, 143, 'z')                   # floor
    for y in (104, 112, 122, 134):
        c.line(0, y, 255, y, 'Z')
    for i, x in enumerate(range(-120, 400, 32)):
        c.line(128 + (x - 128) // 3, 104, x, 143, 'Z')
    c.rect(96, 104, 160, 143, 'k')                  # red carpet
    c.line(96, 104, 96, 143, 'j'); c.line(160, 104, 160, 143, 'j')
    c.line(100, 104, 100, 143, 'Y'); c.line(156, 104, 156, 143, 'Y')
    return c


# ------------------------------------------------------------------ UI and effects

def songstone(color_key, glint):
    ramps = {'melody': ('R', 'M', 'k'), 'rhythm': ('Y', 'y', 'u'), 'harmony': ('C', 'c', 'L'),
             'empty': ('x', 'z', 'Z')}
    a, b, d = ramps[color_key]
    c = Canvas(16, 16)
    c.poly([(8, 1), (14, 6), (8, 15), (2, 6)], b)
    c.poly([(8, 1), (8, 15), (2, 6)], a)
    c.poly([(8, 6), (14, 6), (8, 15)], d)
    c.line(2, 6, 14, 6, a)
    if glint is not None and color_key != 'empty':
        gx, gy = ((5, 4), (7, 3), (9, 4))[glint]
        c.set(gx, gy, 'W'); c.set(gx, gy + 1, 'W')
    return c.outline('O')


def heart(kind):
    g = grid('''
        .RR.RR.
        RWRRRRR
        RRRRRRR
        .RRRRR.
        ..RRR..
        ...R...
    ''')
    c = Canvas(9, 8)
    c.stamp(g, 1, 1)
    if kind == 'empty':
        c.replace('R', 'z'); c.replace('W', 'x')
    elif kind == 'half':
        for y in range(8):
            for x in range(5, 9):
                if c.get(x, y) in ('R', 'W'):
                    c.set(x, y, 'z')
    return c.outline('O')


def bar_frame():
    c = Canvas(64, 10)
    c.rect(1, 1, 62, 8, 'Z')
    c.line(2, 0, 61, 0, 'O'); c.line(2, 9, 61, 9, 'O')
    c.line(0, 2, 0, 7, 'O'); c.line(63, 2, 63, 7, 'O')
    c.set(1, 1, 'O'); c.set(62, 1, 'O'); c.set(1, 8, 'O'); c.set(62, 8, 'O')
    c.line(2, 1, 61, 1, 'W'); c.line(1, 2, 1, 7, 'W'); c.line(62, 2, 62, 7, 'X'); c.line(2, 8, 61, 8, 'X')
    return c


def bar_fill(kind):
    cols = {'hp': ('A', 'B', 'b'), 'enemy': ('R', 'M', 'k'), 'xp': ('I', 'l', 'L')}[kind]
    c = Canvas(4, 6)
    for y, ch in enumerate((cols[0], cols[1], cols[1], cols[1], cols[2], cols[2])):
        c.line(0, y, 3, y, ch)
    return c


def burst(frame, main='C', core='W', size=32, spikes=8, notes=True):
    import math
    c = Canvas(size, size)
    m = size // 2
    r = (3, 7, 11, 14, 15)[frame]
    if frame < 3:
        c.ellipse(m, m, max(1, r // 2), max(1, r // 2), core, under=False)
    for i in range(spikes):
        a = i * 2 * math.pi / spikes + (0.3 if frame % 2 else 0)
        r0 = r * (0.3 if frame < 4 else 0.75)
        c.line(int(m + r0 * math.cos(a)), int(m + r0 * math.sin(a)),
               int(m + r * math.cos(a)), int(m + r * math.sin(a)), main if frame < 4 else core)
    if notes and 1 <= frame <= 3:
        for k, (dx, dy) in enumerate(((-9, -8), (8, -10), (10, 6))):
            if k < frame:
                x, y = m + dx, m + dy - frame
                c.rect(x + 1, y - 3, x + 1, y, 'Y'); c.rect(x, y, x + 1, y + 1, 'Y'); c.set(x + 2, y - 3, 'Y')
    return c.outline('O') if frame < 4 else c


def noise_slash(frame):
    c = Canvas(32, 32)
    pts = [(4, 4), (11, 9), (8, 13), (17, 17), (14, 21), (27, 28)]
    n = min(len(pts), 2 + frame * 2)
    for (x0, y0), (x1, y1) in zip(pts[:n], pts[1:n]):
        for d in (-2, -1, 0, 1, 2):
            c.line(x0 + d, y0, x1 + d, y1, 'k' if abs(d) == 2 else ('M' if d else 'W'))
    if frame >= 2:
        for x, y in ((22, 8), (6, 22), (26, 18)):
            c.set(x, y, 'M'); c.set(x + 1, y + 1, 'R')
    if frame == 3:
        c = c.dissolve(0.5)
    return c.outline('O')


def note_bolt(frame):
    """The flying music note (spell projectile): bobs and trails sparkles."""
    c = Canvas(16, 16)
    y = 3 + (0, -1, 0, 1)[frame]
    c.rect(9, y, 9, y + 6, 'Y')                 # stem
    c.rect(10, y, 11, y + 1, 'Y'); c.set(12, y + 2, 'Y')   # flag
    c.ellipse(7, y + 7, 2, 1, 'Y', under=False)           # head
    c.set(6, y + 6, 'W')
    for i, (tx, ty) in enumerate(((3, 10), (1, 7), (2, 12))):
        if (i + frame) % 2 == 0:
            c.set(tx, ty + (frame % 2), 'C')
    return c.outline('O')


def sparkle(frame):
    g = [grid('''
        ...
        .W.
        ...'''), grid('''
        .C.
        CWC
        .C.'''), grid('''
        ..C..
        ..C..
        CCWCC
        ..C..
        ..C..'''), grid('''
        C...C
        .....
        ..W..
        .....
        C...C''')][frame]
    c = Canvas(8, 8)
    c.stamp(g, (8 - len(g[0])) // 2, (8 - len(g)) // 2)
    return c


# ------------------------------------------------------------------ build

def sheets():
    out = []
    s = Sheet('tiles', PAL, (16, 16))
    names = ['grass', 'flowers', 'woods_floor', 'path', 'cave_floor', 'castle_floor', 'castle_wall', 'water']
    s.add('ground', [(tile(n, i), 1000) for i, n in enumerate(names)], ', '.join(names))
    s.add('props16', [(prop(n), 1000) for n in ('bush', 'mushroom', 'rock', 'crystal')], 'bush, mushroom, rock, crystal')
    out.append(s)
    s = Sheet('props_tall', PAL, (16, 24))
    s.add('trees', [(prop('tree'), 1000), (prop('pine'), 1000)], 'tree, pine')
    out.append(s)
    for key in ('melody', 'rhythm', 'harmony'):
        s = Sheet('songstone_' + key, PAL, (16, 16))
        s.add('shine', [(songstone(key, None), 900), (songstone(key, 0), 90), (songstone(key, 1), 90), (songstone(key, 2), 90)])
        out.append(s)
    s = Sheet('songstone_empty', PAL, (16, 16))
    s.add('idle', [(songstone('empty', None), 1000)])
    out.append(s)
    s = Sheet('heart', PAL, (9, 8))
    s.add('states', [(heart('full'), 1000), (heart('half'), 1000), (heart('empty'), 1000)], 'full, half, empty')
    out.append(s)
    s = Sheet('fx_spell_hit', PAL, (32, 32))
    s.add('burst', [(burst(i), 60) for i in range(5)])
    out.append(s)
    s = Sheet('fx_noise_hit', PAL, (32, 32))
    s.add('slash', [(noise_slash(i), 60) for i in range(4)])
    out.append(s)
    s = Sheet('fx_note_bolt', PAL, (16, 16))
    s.add('fly', [(note_bolt(i), 90) for i in range(4)])
    out.append(s)
    s = Sheet('fx_sparkle', PAL, (8, 8))
    s.add('twinkle', [(sparkle(i), 80) for i in range(4)])
    out.append(s)
    return out


def _load2(name):
    here = os.path.dirname(os.path.abspath(__file__))
    ns = {'__file__': os.path.join(here, name), '__name__': name}
    with open(os.path.join(here, name)) as f:
        exec(compile(f.read(), name, 'exec'), ns)
    return ns


def stills():
    """name -> (Canvas, Palette)."""
    w2, b2 = _load2('world2.py'), _load2('backgrounds2.py')
    out = {}
    m, mp = w2['world_map']()
    out['map/world_map'] = (m, mp)
    out['map/castle'] = (prop('castle'), PAL)
    out['map/tower'] = (prop('tower'), PAL)
    for k, f in b2['ALL'].items():
        out['backgrounds/' + k] = f()
    for k in ('bar_frame',):
        out['ui/' + k] = (bar_frame(), PAL)
    for k in ('hp', 'enemy', 'xp'):
        out['ui/bar_fill_' + k] = (bar_fill(k), PAL)
    return out


def build(outdir):
    rows = {}
    for name, (c, pal) in stills().items():
        path = os.path.join(outdir, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        c.to_image(pal).save(path + '.png')
        rows[name] = {'file': name + '.png', 'w': c.w, 'h': c.h}
    return {'stills': rows, 'sheets': [s.name for s in sheets()]}
