"""World map (second pass): a 16-bit overworld, 250x150 native (4x = the
game's 1000x600 map). Sea and beaches, a river with a bridge, the meadow,
the packed canopy of Echo Woods, a mountain range, the crystal highland on
its cliffs, and the Noise King's blighted plateau with his castle."""
import math
import random

from pixel import Palette, Canvas, hue_ramp, smooth, shape

W, H = 250, 150
NODES = [(90, 520), (230, 470), (330, 380), (450, 450), (560, 380), (520, 260),
         (660, 200), (790, 270), (890, 190), (800, 80)]
PTS = [(x // 4, y // 4) for x, y in NODES]


def _poly_mask(pts, sm=2):
    return shape(W, H, pts=pts, smooth_n=sm).mask()


SEA_TL = _poly_mask([(-4, -4), (72, -4), (86, 12), (78, 32), (56, 42), (28, 46), (-4, 54)])
SEA_BR = _poly_mask([(254, 100), (234, 108), (216, 118), (194, 126), (178, 140), (170, 154), (254, 154)])
WOODS = _poly_mask([(100, 154), (98, 124), (104, 94), (114, 76), (120, 60), (138, 52), (152, 58), (156, 84), (150, 110), (156, 154)])
HIGH = _poly_mask([(154, 60), (160, 44), (178, 38), (250, 34), (254, 40), (254, 98), (232, 102), (210, 110), (188, 114), (166, 106), (156, 86)])
PLATEAU = _poly_mask([(166, 34), (174, 10), (194, -4), (254, -4), (254, 30), (230, 36), (196, 38)])
MOUNT = _poly_mask([(84, 20), (96, 6), (130, 0), (168, 2), (170, 30), (156, 46), (134, 50), (112, 54), (96, 48), (86, 36)])


def region(x, y):
    if (x, y) in SEA_TL or (x, y) in SEA_BR:
        return 'sea'
    if (x, y) in PLATEAU:
        return 'plateau'
    if (x, y) in HIGH:
        return 'high'
    if (x, y) in MOUNT:
        return 'mount'
    if (x, y) in WOODS:
        return 'woods'
    return 'meadow'


def pal():
    cols = {'O': '#1d1627', 'W': '#ffffff'}
    groups = {
        'ABCD': '#86cf6a',   # meadow grass
        'EFGH': '#3f9a5a',   # woods canopy
        'IJKL': '#5d8fe0',   # sea
        'MNOP': '#e2c38a',   # sand / road
        'QRST': '#8f86b8',   # highland stone
        'UVXY': '#5a2e5e',   # plateau / castle
        'abcd': '#8a5a3a',   # wood, earth, cliffs
        'efg': '#7ff0ff',    # crystals
        'hij': '#ff4f9a',    # castle glow
        'klm': '#d8e2f0',    # snow / foam
    }
    ramps = {}
    for letters, base in groups.items():
        r = hue_ramp(base, 1, len(letters) - 2, 16)
        cols.update(dict(zip(letters, r)))
        ramps[letters] = letters + 'O'
    cols['O'] = '#1d1627'
    return Palette(cols, ramps=ramps, name='world_map')


def tree(c, x, y, ramp='EFGH', trunk=True):
    """Round canopy (7x6) with trunk; x, y = bottom centre."""
    if trunk:
        c.rect(x, y - 1, x, y, 'c')
    m = shape(W, H, ellipse=(x, y - 5, 3, 3))
    c.form(m, ramp[:3], bands=(0.7, 0.35), roundness=0.2, rim=False)
    c.set(x - 1, y - 7, ramp[0])
    for px, py in m.mask():
        if c.get(px, py + 1) is not None and (px, py + 1) not in m.mask() and py + 1 >= y - 2:
            pass
    c.set(x + 2, y - 2, ramp[3]); c.set(x + 1, y - 1, ramp[3])


def mountain(c, x, y, w=9, h=11, snow=True):
    pts_l = [(x - w, y), (x, y - h), (x, y)]
    pts_r = [(x, y - h), (x + w, y), (x, y)]
    c.poly(pts_l, 'R')
    c.poly(pts_r, 'S')
    c.line(x - w, y, x, y - h, 'Q')
    for k in range(2, h - 2, 3):                       # ridges
        c.line(x + 1, y - h + k, x + 1 + k // 2, y - h + k + 2, 'T')
    if snow:
        sh = h // 3
        c.poly([(x - sh, y - h + sh), (x, y - h), (x + sh, y - h + sh), (x + 1, y - h + sh - 1), (x - 1, y - h + sh + 1)], 'k')
        c.line(x, y - h, x + sh, y - h + sh, 'l')
    c.line(x - w, y, x + w, y, 'T')


def crystal(c, x, y):
    c.poly([(x - 2, y), (x - 1, y - 5), (x + 1, y - 6), (x + 2, y)], 'f')
    c.line(x - 1, y - 1, x - 1, y - 5, 'e'); c.set(x, y - 5, 'W')
    c.poly([(x + 2, y), (x + 3, y - 3), (x + 4, y)], 'g')


def dead_tree(c, x, y):
    c.line(x, y, x, y - 6, 'Y'); c.line(x, y - 4, x - 2, y - 6, 'Y'); c.line(x, y - 3, x + 2, y - 5, 'Y')
    c.set(x - 2, y - 7, 'Y')


def castle(c, x, y):
    """Noise Castle, ~40x30, x = centre, y = base."""
    # walls
    c.rect(x - 16, y - 14, x + 16, y, 'V')
    c.rect(x - 16, y - 14, x - 14, y, 'U')
    c.rect(x + 12, y - 14, x + 16, y, 'X')
    for bx in range(x - 16, x + 17, 4):
        c.rect(bx, y - 16, bx + 1, y - 15, 'V')
    for ty in range(y - 11, y, 4):
        c.line(x - 15, ty, x + 15, ty, 'X')
    # towers
    for tx, th in ((x - 14, 17), (x + 14, 17), (x, 23)):
        c.rect(tx - 4, y - th, tx + 4, y, 'V')
        c.rect(tx - 4, y - th, tx - 3, y, 'U'); c.rect(tx + 3, y - th, tx + 4, y, 'X')
        c.poly([(tx - 6, y - th), (tx, y - th - 7), (tx + 6, y - th)], 'U')
        c.line(tx, y - th - 7, tx + 6, y - th, 'Y')
        c.rect(tx - 1, y - th + 4, tx, y - th + 6, 'h')
        c.set(tx, y - th - 8, 'h')
    # gate
    c.poly([(x - 4, y), (x - 4, y - 7), (x, y - 10), (x + 4, y - 7), (x + 4, y)], 'Y')
    c.line(x, y - 9, x, y, 'O')
    c.set(x - 2, y - 5, 'h'); c.set(x + 2, y - 5, 'h')


def cottage(c, x, y):
    c.rect(x - 5, y - 6, x + 5, y, 'M')
    c.rect(x + 3, y - 6, x + 5, y, 'N')
    c.poly([(x - 7, y - 6), (x, y - 12), (x + 7, y - 6)], 'b')
    c.line(x, y - 12, x + 7, y - 6, 'c')
    c.rect(x - 1, y - 3, x + 1, y, 'c')
    c.rect(x - 4, y - 4, x - 3, y - 3, 'h')


def world_map():
    P = pal()
    c = Canvas(W, H)
    r = random.Random(4)
    # ground textures
    tex = {'meadow': ('B', 'AC'), 'woods': ('G', 'FH'), 'high': ('R', 'QS'),
           'plateau': ('V', 'UX'), 'mount': ('S', 'RT'), 'sea': ('J', 'IK')}
    reg = [[region(x, y) for x in range(W)] for y in range(H)]
    for y in range(H):
        for x in range(W):
            base, dots = tex[reg[y][x]]
            h = r.random()
            ch = base
            if reg[y][x] == 'sea':
                ch = 'J'
            elif h < 0.05:
                ch = dots[0]
            elif h < 0.09:
                ch = dots[1]
            c.set(x, y, ch)
    # grass tufts and sea wave marks (short strokes, not noise)
    for _ in range(900):
        x, y = r.randrange(2, W - 3), r.randrange(1, H)
        k = reg[y][x]
        if k == 'meadow':
            c.set(x, y, 'C'); c.set(x + 1, y - 1, 'A'); c.set(x + 2, y, 'C')
        elif k == 'woods':
            c.set(x, y, 'H'); c.set(x + 1, y, 'F')
        elif k == 'sea' and r.random() < 0.5:
            c.set(x, y, 'I'); c.set(x + 1, y, 'I'); c.set(x + 2, y, 'k' if r.random() < .3 else 'I')
    # deep water away from the coast, beaches and foam on the coast
    def near(x, y, kind, d):
        return any(0 <= x + a < W and 0 <= y + b < H and reg[y + b][x + a] == kind
                   for a in range(-d, d + 1) for b in range(-d, d + 1))
    for y in range(H):
        for x in range(W):
            if reg[y][x] == 'sea':
                land1 = any(0 <= x + a < W and 0 <= y + b < H and reg[y + b][x + a] != 'sea'
                            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                if land1:
                    c.set(x, y, 'k' if (x + y) % 3 else 'l')
                elif not any(0 <= x + a < W and 0 <= y + b < H and reg[y + b][x + a] != 'sea'
                             for a in range(-6, 7, 3) for b in range(-6, 7, 3)):
                    c.set(x, y, 'K' if c.get(x, y) == 'J' else 'J')
            elif reg[y][x] in ('meadow', 'woods') and near(x, y, 'sea', 2):
                c.set(x, y, 'M' if (x + y) % 5 else 'N')
    # cliffs under the highland and the plateau (3px faces with strata)
    for y in range(H - 1, -1, -1):
        for x in range(W):
            if reg[y][x] in ('high', 'plateau'):
                for k in range(1, 4):
                    yy = y + k
                    if yy < H and reg[yy][x] not in ('high', 'plateau', 'mount', 'sea'):
                        c.set(x, yy, 'c' if k == 1 else ('d' if (x + k) % 4 else 'c'))
    # river from the mountains to the bottom edge
    river = []
    for y in range(44, H):
        x0 = int(99 + 3 * math.sin(y / 8.0) - (y - 44) * 0.02)
        river.append((x0, y))
        for x in range(x0 - 1, x0 + 3):
            c.set(x, y, 'J' if (x + y) % 5 else 'I')
        c.set(x0 - 2, y, 'L'); c.set(x0 + 3, y, 'L')
    # road through the nodes
    road = Canvas(W, H)
    for (x0, y0), (x1, y1) in zip(PTS, PTS[1:]):
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                road.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, '#')
    rm = road.mask()
    on_river = {(x, y) for x, y in rm if any(abs(x - rx) <= 2 and y == ry for rx, ry in river)}
    for x, y in rm:
        edge = any((x + a, y + b) not in rm for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        if (x, y) in on_river:
            c.set(x, y, 'a' if edge else ('b' if x % 2 else 'c'))      # bridge planks
        else:
            c.set(x, y, 'N' if edge else ('M' if (x * 7 + y) % 13 else 'N'))
    # keep clear of road and nodes
    def free(x, y, rr=4):
        if any((x - px) ** 2 + (y - py) ** 2 < (rr + 8) ** 2 for px, py in PTS):
            return False
        return not any((x + a, y + b) in rm for a in range(-rr, rr + 1) for b in range(-rr - 3, rr + 1))
    objs = []
    # forest: packed canopy
    for y in range(4, H + 4, 4):
        for x in range(2, W, 5):
            jx, jy = x + r.randrange(-1, 2) + (2 if (y // 4) % 2 else 0), y + r.randrange(-1, 2)
            if 0 <= jx < W and 0 <= jy < H and reg[min(H - 1, jy)][jx] == 'woods' and free(jx, jy, 2):
                objs.append((jy, 'tree', jx))
    # meadow: lone trees, bushes, flowers, a cottage
    for _ in range(140):
        x, y = r.randrange(4, W - 4), r.randrange(8, H - 2)
        if reg[y][x] == 'meadow' and free(x, y, 4) and not near(x, y, 'sea', 3):
            objs.append((y, 'mtree' if r.random() < .3 else 'flower', x))
    objs.append((136, 'cottage', 40))
    # mountains
    for _ in range(80):
        x, y = r.randrange(80, 172), r.randrange(10, 56)
        if reg[y][x] == 'mount' and free(x, y, 3):
            objs.append((y, 'mount', x))
    for x, y in ((158, 60), (152, 74), (156, 100), (166, 112)):
        objs.append((y, 'mount', x))
    # highland crystals and rocks, plateau dead trees
    for _ in range(90):
        x, y = r.randrange(150, W - 3), r.randrange(30, 112)
        if reg[y][x] == 'high' and free(x, y, 3):
            objs.append((y, 'crystal' if r.random() < .5 else 'rock', x))
    for _ in range(40):
        x, y = r.randrange(168, W - 3), r.randrange(4, 36)
        if reg[y][x] == 'plateau' and free(x, y, 2) and abs(x - 200) > 22:
            objs.append((y, 'dead', x))
    objs.sort()
    for y, kind, x in objs:
        if kind == 'tree':
            tree(c, x, y)
        elif kind == 'mtree':
            tree(c, x, y, 'EFGH')
        elif kind == 'flower':
            c.set(x, y, r.choice('hWm')); c.set(x + 2, y + 1, r.choice('hWm'))
        elif kind == 'cottage':
            cottage(c, x, y)
        elif kind == 'mount':
            mountain(c, x, y, w=r.randrange(7, 11), h=r.randrange(9, 14))
        elif kind == 'crystal':
            crystal(c, x, y)
        elif kind == 'rock':
            m = shape(W, H, ellipse=(x, y - 1, 2, 1))
            c.form(m, 'QRS', bands=(0.6, 0.3), roundness=0.1, rim=False)
        elif kind == 'dead':
            dead_tree(c, x, y)
    castle(c, 200, 33)
    # pink glow pixels around the castle (noise)
    for a in range(0, 360, 30):
        rad = math.radians(a)
        c.set(int(200 + 26 * math.cos(rad)), int(18 + 14 * math.sin(rad)), 'i')
    return c, P
