"""Arcade Galaxy: 1 Pixel Plains (bright day), 2 Circuit City (night), 3 Starship Deck.   python3 tools/pixel/scenes/arcade.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from kit2 import *

def cube(l, x, y, s, cols, h=None, d=None):
    """one block: x, y its top left front corner. cols: top, light, face, shade, seam. Shows its right side and top"""
    t, lt, f, sh, sm = cols; h = h or s; d = int(d if d is not None else max(3, s // 4)); x, y = int(x), int(y); s, h = int(s), int(h)
    l.poly([(x + s, y), (x + s + d, y - d * .6), (x + s + d, y + h - d * .6), (x + s, y + h)], sh)
    l.poly([(x, y), (x + d, y - d * .6), (x + s + d, y - d * .6), (x + s, y)], t)
    l.rect(x, y, s, h, f); l.rect(x, y, s, 2, lt); l.rect(x, y, 2, h, lt); l.rect(x, y + h - 1, s, 1, sm); l.rect(x + s - 1, y, 1, h, sm)

def landmass(l, x, y, cols_n, rows, s, grass, dirt, seed=1, lip=True):
    """a square hill: cols_n blocks wide, rows high, standing on y. grass cubes on top"""
    r = np.random.RandomState(seed)
    for j in range(rows):
        for i in range(cols_n - 1, -1, -1) if False else range(cols_n):
            bx, by = x + i * s, y - (j + 1) * s; top = j == rows - 1
            cube(l, bx, by, s, (grass[0] if top else dirt[0], dirt[1], dirt[2], dirt[3], dirt[4]), d=s // 4)
            for k in range(2): l.rect(bx + r.randint(3, max(4, s - 6)), by + r.randint(5, max(6, s - 4)), 3, 2, dirt[3] if k else dirt[1])
            if top and lip:
                l.rect(bx, by, s, 4, grass[1]); l.rect(bx, by, s, 1, grass[0])
                for gx in range(bx, bx + s, 4): l.rect(gx, by + 4, 2, 2 + int(r.randint(0, 3)), grass[2])
                l.poly([(bx + s, by), (bx + s + s // 4, by - s // 4 * .6), (bx + s + s // 4, by - s // 4 * .6 + 5), (bx + s, by + 5)], grass[3])

def cube_tree(l, x, y, s, leaf, trunk, seed=1):
    """a tree of cubes standing on y; s: size of the crown"""
    r = np.random.RandomState(seed); th = int(s * .7); tw = max(4, int(s * .26))
    block(l, x - tw / 2, y, tw, th, max(2, tw // 2), trunk)
    def crown(dx, by, w):
        cube(l, x - w / 2 + dx, by - w, w, leaf, d=max(3, w // 4))
        for i in range(int(w / 5)): l.rect(x - w / 2 + dx + r.randint(3, max(4, w - 5)), by - w + r.randint(3, max(4, w - 5)), 3, 3, leaf[1] if i % 2 else leaf[3])
    crown(0, y - th, int(s)); crown(int(s * .08), y - th - int(s), int(s * .6))

def block_cloud(l, x, y, u, rows, cols=('#ffffff', '#e8f6ff', '#bfe0fa')):
    """a cloud of squares. rows: list of (offset, width) in units from top to bottom"""
    for j, (o, w) in enumerate(rows): l.rect(x + o * u, y + j * u, w * u, u, cols[0] if j == 0 else cols[1])
    o, w = rows[-1]; l.rect(x + o * u, y + len(rows) * u - 3, w * u, 3, cols[2])
    for j, (o, w) in enumerate(rows): l.rect(x + (o + w) * u - 3, y + j * u, 3, u, cols[2]); l.rect(x + o * u, y + j * u, w * u, 2, cols[0])

def note_block(l, x, y, s):
    cube(l, x, y, s, ('#fff6b0', '#ffe878', '#ffc83c', '#d8862c', '#a8581c'))
    quaver(l, x + s * .3, y + s * .72, '#a8581c', max(1, s // 14), True); quaver(l, x + s * .3 - 1, y + s * .72 - 1, '#fffdf0', max(1, s // 14), True)
    for u, v in ((3, 3), (s - 5, 3), (3, s - 5), (s - 5, s - 5)): l.rect(x + u, y + v, 2, 2, '#a8581c')

def stripe_sun(l, cx, cy, r):
    m = l.ellmask(cx, cy, r, r)
    for k, c in enumerate(('#fff8c0', '#ffee7a', '#ffd84a', '#ffb83c', '#ff9440', '#ff7454')):
        l.mask(m & (YY >= cy - r + k * r / 3) & (YY < cy - r + (k + 1) * r / 3 + 1), c)
    for i, yy in enumerate(range(int(cy), int(cy + r), 6)): l.p[m & (YY >= yy) & (YY < yy + 1 + i)] = 0

def arcade1():
    L = -1
    sky = Layer(); sky.sky([(0, '#2f7fe0'), (.34, '#4fb0f4'), (.62, '#8fdcf8'), (1, '#e0fbf0')], 0, 178, 1.0, 18); sky.light(84, 62, 58, '#fff0a0', .5, 4)
    block_cloud(sky, 148, 36, 8, [(3, 4), (1, 8), (0, 11)]); block_cloud(sky, 372, 22, 9, [(2, 3), (1, 7), (0, 10)]); block_cloud(sky, 6, 100, 6, [(2, 3), (0, 9)]); block_cloud(sky, 330, 86, 5, [(2, 4), (0, 9)]); block_cloud(sky, 204, 82, 4, [(2, 3), (0, 8)])
    far = Layer(); air = '#a8e4f4'; stripe_sun(far, 84, 62, 24)
    # stepped blue mountains
    r = np.random.RandomState(9)
    for base, shade_, u, hs in ((180, .5, 12, 1.0), (188, .26, 10, .62)):
        top_c, face, side = mix('#8ad8b0', air, shade_), mix('#4f9cc8', air, shade_), mix('#3a74b0', air, shade_)
        for cx, h, w in (((40, 80, 9), (150, 56, 7), (262, 40, 6), (356, 70, 8), (462, 90, 8)) if hs == 1.0 else ((0, 70, 6), (108, 60, 6), (222, 46, 5), (318, 56, 6), (420, 74, 7))):
            n = w
            for k in range(n):
                hw = (n - k) * u; y = base - (k + 1) * (h * hs / n)
                far.rect(cx - hw, y, hw * 2, h * hs / n + 1, face); far.rect(cx, y, hw, h * hs / n + 1, side); far.rect(cx - hw, y, hw * 2, 3, top_c)
    far.rect(0, 180, W, 20, mix('#4f9cc8', air, .4))
    mid = Layer()
    GR = ('#c8f47c', '#86dc4c', '#5cbc44', '#3c9448'); DT = ('#e8a860', '#f0b068', '#cc8448', '#9c5c40', '#704038')
    GRf = tuple(mix(c, air, .16) for c in GR); DTf = tuple(mix(c, air, .16) for c in DT)
    LEAF = ('#b4f070', '#80d858', '#4cb44c', '#2f8850', '#1f6448'); TR = ('#e0a060', '#a86840', '#784434', '#f0b878')
    landmass(mid, -16, 196, 3, 4, 22, GRf, DTf, 2); landmass(mid, 50, 196, 2, 2, 22, GRf, DTf, 3)
    landmass(mid, 424, 196, 4, 3, 22, GRf, DTf, 4); landmass(mid, 402, 196, 1, 2, 22, GRf, DTf, 5)
    landmass(mid, 150, 196, 3, 1, 20, GRf, DTf, 6)
    cube_tree(mid, 14, 108, 26, LEAF, TR, 1); cube_tree(mid, 72, 152, 18, LEAF, TR, 2); cube_tree(mid, 448, 130, 24, LEAF, TR, 3); cube_tree(mid, 186, 176, 20, LEAF, TR, 4); cube_tree(mid, 413, 152, 14, LEAF, TR, 5)
    # the floating island with the waterfall: the landmark
    ix, iy, s = 248, 92, 18
    for i, depth in enumerate((1, 2, 3, 2, 1)):
        for j in range(depth - 1, -1, -1):
            cube(mid, ix + i * s, iy + j * s, s, (GR[0] if j == 0 else DT[0], DT[1], DT[2], DT[3], DT[4]), d=4)
            mid.rect(ix + i * s + 4 + (i * 5 + j * 3) % 8, iy + j * s + 8 + (i + j) % 3 * 2, 3, 2, DT[3])
    for i in range(5):
        mid.rect(ix + i * s, iy, s, 4, GR[1]); mid.rect(ix + i * s, iy, s, 1, GR[0])
        for gx in range(0, s, 4): mid.rect(ix + i * s + gx, iy + 4, 2, 2 + (gx + i * 7) % 3, GR[2])
    cube_tree(mid, ix + 16, iy - 2, 18, LEAF, TR, 7); cube_tree(mid, ix + 80, iy - 2, 13, LEAF, TR, 8)
    note_block(mid, ix + 40, iy - 24, 20)
    # water: columns of pale and deeper blue squares from the island to a pool
    wx = ix + 38
    mid.rect(wx - 2, iy, 24, 5, '#d8f8ff')
    r = np.random.RandomState(31)
    for k, c in enumerate(('#b4ecfc', '#6cccf4', '#8cdcf8', '#48ace8', '#3890d8')):
        x = wx + k * 4; mid.rect(x, iy + 4, 4, 194 - iy - 4, c)
        for y in range(iy + 6 + (k * 7) % 11, 188, 15): mid.rect(x, y, 4, 4 + r.randint(0, 4), '#e8fcff' if r.rand() < .55 else '#3890d8')
    for dx, dy, q in ((-10, 184, 8), (-3, 180, 6), (16, 183, 7), (24, 186, 8), (5, 187, 9), (-16, 190, 5), (34, 191, 5)): mid.rect(wx + dx, dy, q, q, '#ffffff'); mid.rect(wx + dx, dy + q - 2, q, 2, '#b4ecfc')
    mid.rect(wx - 34, 192, 90, 6, '#48ace8'); mid.rect(wx - 34, 192, 90, 2, '#c8f4ff')
    # small floating platforms and coins shaped like notes
    for x, y, n in ((112, 112, 3), (362, 124, 3), (188, 66, 1)):
        if n == 1: note_block(mid, x, y, 20); continue
        for i in range(n): cube(mid, x + i * 16, y, 16, (GR[0], DT[1], DT[2], DT[3], DT[4]), h=12, d=4); mid.rect(x + i * 16, y, 16, 3, GR[1]); mid.rect(x + i * 16, y, 16, 1, GR[0])
    for x, y in ((122, 98), (142, 94), (374, 110), (394, 108)):
        mid.ell(x, y, 7, 8, '#a8601c'); mid.ell(x - 1, y - 1, 6, 7, '#ffd040'); mid.rect(x, y - 5, 2, 8, '#a86010'); mid.ell(x - 1, y + 3, 2.6, 2, '#a86010'); mid.line(x + 2, y - 5, x + 3, y - 2, '#a86010', 1); mid.rect(x - 4, y - 5, 2, 3, '#ffffff')
    landmass(mid, 98, 198, 2, 1, 18, GR, DT, 11); landmass(mid, 346, 198, 2, 1, 18, GR, DT, 12)
    near = Layer()
    # the road: a calm floor of pale stone squares between grass edges
    near.rect(0, 196, W, 5, GR[2]); near.rect(0, 196, W, 2, GR[0]); near.rect(0, 201, W, 1, GR[3])
    P = ['#e4c498', '#cfa87e', '#bc946e', '#8c684c']
    near.rect(0, 202, W, 22, P[2])
    for j, (y, h, w) in enumerate(((202, 10, 28), (212, 12, 36))):
        for i, x in enumerate(range(-j * 17, W, w)): c = P[1] if (i + j) % 2 else P[2]; near.rect(x, y, w, h, c); near.rect(x, y, w - 1, 1, P[0]); near.rect(x + w - 1, y, 1, h, P[3]); near.rect(x, y + h - 1, w, 1, P[3])
    near.rect(0, 224, W, 6, GR[2]); near.rect(0, 224, W, 2, GR[0])
    for x in range(0, W, 6): near.rect(x, 230, 3, 2 + (x * 7) % 4, GR[2])
    near.rect(0, 230, W, 2, GR[3])
    r = np.random.RandomState(4)
    for j, y in enumerate((230, 250)):
        for x in range(-6 - j * 12, W, 24):
            cube(near, x, y + 1, 24, (GR[3], DT[1] if j == 0 else DT[2], DT[2] if j == 0 else DT[3], DT[3], DT[4]), h=20, d=0)
            near.rect(x + r.randint(4, 16), y + r.randint(5, 15), 4, 3, DT[3] if j == 0 else DT[4]); near.rect(x + r.randint(4, 16), y + r.randint(5, 15), 3, 2, DT[0] if j == 0 else DT[1])
    for x in range(0, W, 6): near.rect(x, 231, 3, 1 + (x * 5) % 4, GR[2])
    for x, c in ((26, '#ff6090'), (58, '#ffe040'), (132, '#ffffff'), (166, '#ff6090'), (312, '#ffe040'), (392, '#ffffff'), (446, '#ff6090')):   # square flowers
        near.rect(x + 1, 222, 2, 6, GR[3]); near.rect(x - 1, 218, 6, 6, c); near.rect(x + 1, 220, 2, 2, '#ffb020')
    fg = Layer()
    D = ('#4cb44c', '#3c9448', '#2c7444', '#1f5840', '#143c34')
    for x, y, s_ in ((-12, 244, 34), (22, 254, 24), (-6, 220, 18), (452, 248, 36), (430, 258, 22), (470, 226, 18)): cube(fg, x, y, s_, D)
    cube(fg, -8, -8, 36, D); cube(fg, 28, -10, 22, D); cube(fg, -8, 28, 18, D); cube(fg, 454, -8, 34, D); cube(fg, 434, -10, 18, D)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def chip(l, x, y, w, h, cols, win, seed, d=9, pins=True):
    """a black chip standing as a building: pins down both sides, a dot, printed legs and lit windows"""
    top, face, side, edge = cols; r = np.random.RandomState(seed)
    if pins:
        for py in range(int(y - h + 8), int(y - 6), 9):
            l.rect(x - 6, py, 7, 3, '#8ea8c0'); l.rect(x - 6, py, 7, 1, '#e0f4ff'); l.rect(x - 6, py + 3, 2, 3, '#5c708c'); l.rect(x + w + d - 1, py - d * .5, 6, 3, '#5c708c'); l.rect(x + w + d + 3, py - d * .5 + 3, 2, 3, '#3c4c68')
    block(l, x, y, w, h, d, (top, face, side, edge), 1)
    l.rect(x + 4, y - h + 4, w - 8, 1, side); l.ell(x + 8, y - h + 11, 3, 3, side); l.ell(x + 7, y - h + 10, 1.2, 1.2, edge)
    for yy in range(int(y - h + 20), int(y - 8), 10):
        for xx in range(int(x + 7), int(x + w - 8), 9):
            on = r.rand(); c = win[r.randint(len(win))] if on < .3 else mix(face, '#000000', .35); l.rect(xx, yy, 5, 4, c)
            if on < .3: l.rect(xx, yy, 5, 1, mix(c, '#ffffff', .5))

def capacitor(l, x, y, w, h, cols, band, seed=1):
    """a tall round capacitor: sleeve with a pale stripe, metal cap with a cross"""
    hi, a, b, c, d = cols
    l.rect(x + w * .2, y - 3, 3, 8, '#8ea8c0'); l.rect(x + w * .7, y - 3, 3, 8, '#5c708c')
    cyl(l, x, y - 3, w, h - 3, [hi, a, b, c, d], -1)
    for i in range(w):
        if .58 < i / w < .8: l.rect(x + i, y - h + 6, 1, h - 12, band if i / w < .7 else mix(band, '#000000', .3))
    for k in range(8, int(h - 14), 12): l.rect(x + w * .63, y - h + k + 2, w * .12, 3, '#142038')
    l.rect(x, y - h + 4, w, 2, d); l.ell(x + w / 2 - .5, y - h, w / 2, w * .17, '#b8d4e8'); l.ell(x + w / 2 - .5, y - h - 1, w / 2 - 2, w * .12, '#e4f6ff'); l.line(x + w * .3, y - h - 1, x + w * .7, y - h - 1, '#5c708c'); l.line(x + w / 2, y - h - w * .1, x + w / 2, y - h + w * .1, '#5c708c')

def screen(l, x, y, w, h, c, kind=0):
    l.light(x + w / 2, y + h / 2, w * .9, c, .5, 4, h * 1.3)
    l.rect(x - 3, y - 3, w + 6, h + 6, '#8ea8c0'); l.rect(x - 2, y - 2, w + 5, h + 5, '#2c3c58'); l.rect(x, y, w, h, '#0a1830')
    for j in range(5): l.rect(x + 3, y + int(h * .22) + j * max(3, h // 9), w - 6, 1, mix(c, '#0a1830', .68))
    lt = mix(c, '#ffffff', .55)
    for i, (u, v, pair) in enumerate([[(.2, .7, False), (.5, .55, True)], [(.3, .78, True)], [(.16, .62, False), (.42, .76, False), (.66, .5, False)]][kind]):
        quaver(l, x + w * u, y + h * v, lt, 2 if h > 30 else 1, pair)
    l.rect(x + 1, y + 1, w - 2, 1, mix(c, '#0a1830', .4))

def trace(l, pts, c, dim, pad=True, t=2):
    """a glowing copper track with a round solder pad at its end"""
    for (a, b), (cc, d) in zip(pts, pts[1:]): l.line(a, b, cc, d, dim, t + 2)
    for (a, b), (cc, d) in zip(pts, pts[1:]): l.line(a, b, cc, d, c, t)
    if pad:
        for x, y in (pts[0], pts[-1]): l.ell(x, y, t + 2.6, t + 1.4, dim); l.ell(x, y, t + 1.6, t + .6, c); l.ell(x, y, 1.6, 1, '#f4ffff')

def arcade2():
    sky = Layer(); sky.sky([(0, '#050a1e'), (.4, '#0a1a3a'), (.72, '#123a5c'), (1, '#2a7c8c')], 0, 188, 1.0, 24)
    # a faint grid of data in the night and a moon like a lit diode
    for x in range(12, W, 24):
        for y in range(10, 120, 20):
            if (x * 7 + y * 3) % 5 < 2: sky.put(x, y, '#5cc8e8'); sky.put(x + 1, y, '#2c6c98')
    sky.stars(6, 70, 96, ('#d8f4ff', '#78b8e0', '#3c6c9c'))
    sky.sun(402, 36, 9, '#e8fff8', '#50e8c8', 44, 4, .5)
    for y0, c, sd in ((58, '#2c8ca8', 3), (30, '#7c3c98', 8)):
        pts = [(-10, y0 + 16), (60, y0 + 16), (78, y0), (170, y0), (190, y0 + 14), (290, y0 + 14), (306, y0 + 2), (380, y0 + 2), (398, y0 + 20), (490, y0 + 20)]
        for (a, b), (cc, d) in zip(pts, pts[1:]): sky.line(a, b, cc, d, mix(c, '#0a1a3a', .6), 1)
        r = np.random.RandomState(sd)
        for (a, b), (cc, d) in zip(pts, pts[1:]):
            t = r.uniform(.2, .7); x, y = a + (cc - a) * t, b + (d - b) * t; sky.light(x, y, 9, c, .7, 3); sky.line(x, y, x + (cc - a) * .14, y + (d - b) * .14, mix(c, '#ffffff', .45), 2)
    for x, y, c in ((132, 50, '#70e8e0'), (162, 26, '#e070d0'), (340, 66, '#ffe070')):
        sky.light(x + 3, y - 4, 16, c, .35, 3); quaver(sky, x, y, c, 1, x > 150)
    far = Layer(); r = np.random.RandomState(12); x = -8
    while x < W:
        w = int(r.randint(18, 40)); h = int(r.randint(42, 100)); c = [('#1c4468', '#163452'), ('#204c70', '#1a3c5c'), ('#183c60', '#122c4a')][r.randint(3)]
        if r.rand() < .3:
            cyl(far, x, 192, w * .6, h, ['#2c6488', '#245478', '#1c4468', '#163452'], -1); far.ell(x + w * .3, 192 - h, w * .3, 3, '#3c7c9c'); w = int(w * .7)
        else:
            far.rect(x, 192 - h, w, h, c[0]); far.rect(x + w * .66, 192 - h, w * .34 + 1, h, c[1]); far.rect(x, 192 - h, w, 2, '#3c7c9c')
            for py in range(192 - h + 6, 190, 7): far.rect(x - 2, py, 2, 2, '#2c6488'); far.rect(x + w, py, 2, 2, '#245478')
            for yy in range(192 - h + 8, 186, 8):
                for xx in range(x + 4, x + w - 4, 6):
                    if r.rand() < .14: far.rect(xx, yy, 2, 2, ['#5ce8d8', '#f068c8', '#f8d868'][r.randint(3)])
        x += w + int(r.randint(0, 9))
    far.light(240, 196, 250, '#30c8b0', .34, 5, 62)
    mid = Layer()
    CH = ('#3c5478', '#1c2844', '#121a30', '#7090b8')
    capacitor(mid, -4, 192, 30, 118, ('#b0f0ff', '#48b0d8', '#2880b0', '#1c5884', '#123c60'), '#d8f4ff')
    chip(mid, 34, 194, 68, 96, CH, ('#5ce8d8', '#f8d868'), 3)
    capacitor(mid, 112, 192, 22, 74, ('#ffc0e8', '#d858a8', '#a83888', '#782868', '#501c4c'), '#ffd8f0')
    chip(mid, 146, 194, 52, 60, CH, ('#f068c8', '#f8d868'), 5)
    # the tower in the middle: a great processor with a screen for a face
    chip(mid, 232, 194, 80, 138, CH, ('#5ce8d8', '#f8d868', '#f068c8'), 9, 12)
    screen(mid, 244, 70, 56, 40, '#40f0d0', 0)
    capacitor(mid, 214, 194, 16, 96, ('#fff0b0', '#e0b048', '#b07c30', '#805428', '#543420'), '#fff6d0')
    capacitor(mid, 320, 193, 24, 108, ('#b0f0ff', '#48b0d8', '#2880b0', '#1c5884', '#123c60'), '#d8f4ff')
    chip(mid, 356, 194, 54, 76, CH, ('#5ce8d8', '#f8d868'), 15)
    capacitor(mid, 428, 192, 26, 90, ('#ffc0e8', '#d858a8', '#a83888', '#782868', '#501c4c'), '#ffd8f0')
    chip(mid, 462, 196, 40, 122, CH, ('#f068c8', '#5ce8d8'), 21)
    screen(mid, 49, 112, 38, 26, '#f060c8', 1); screen(mid, 361, 130, 40, 24, '#f8d860', 2); screen(mid, 154, 148, 32, 20, '#40c8ff', 1)
    for x0, y0, x1, y1, sag in ((24, 80, 40, 100, 14), (102, 110, 114, 122, 10), (312, 70, 322, 90, 8), (344, 100, 362, 120, 14), (410, 124, 430, 108, 12)):
        curve(mid, x0, y0, x1, y1, sag, '#0a1228', 2)
    # small resistors and pads along the foot of the city
    for x, c in ((134, '#f8d868'), (200, '#5ce8d8'), (344, '#f068c8'), (416, '#f8d868')):
        mid.rect(x - 2, 192, 20, 2, '#8ea8c0'); mid.rect(x + 2, 187, 12, 8, '#c8a078'); mid.rect(x + 2, 187, 12, 2, '#ecd0a8')
        for i, k in enumerate((c, '#3c2430', c)): mid.rect(x + 4 + i * 3, 187, 2, 8, k)
    near = Layer()
    G = ['#4c9c94', '#34807c', '#286468', '#1e4c56', '#163a46', '#102a38']
    v = .2 + np.clip((YY - 222) / 48, 0, 1) * .55 + noise2(4, W, H, 160, 14) * .05; grad(near, rectm(0, 196, W, 74), G, v, .2)
    near.rect(0, 196, W, 1, '#8cf0d8'); near.rect(0, 197, W, 2, '#58b0a0')
    # quiet printed lines under the feet
    for y, off in ((205, 0), (217, 37)):
        for x in range(-off, W, 74): near.line(x, y, x + 34, y, G[1], 1); near.line(x + 34, y, x + 40, y + 4, G[1], 1); near.line(x + 40, y + 4, x + 62, y + 4, G[1], 1); near.ell(x + 64, y + 4, 2.4, 1.6, G[0]); near.put(x + 64, y + 4, G[4])
    near.rect(0, 226, W, 3, G[5]); near.rect(0, 229, W, 1, G[1])
    C = (('#50f8e0', '#1c8c94'), ('#ff70d0', '#8c3490'), ('#ffe070', '#98783c'))
    trace(near, [(-10, 238), (60, 238), (76, 254), (168, 254)], *C[0]); trace(near, [(-10, 248), (52, 248), (70, 266), (150, 266)], *C[1]); trace(near, [(40, 234), (96, 234), (108, 244), (190, 244)], *C[2])
    trace(near, [(490, 236), (420, 236), (404, 252), (318, 252)], *C[1]); trace(near, [(490, 248), (428, 248), (410, 266), (330, 266)], *C[0]); trace(near, [(446, 232), (382, 232), (370, 242), (292, 242)], *C[2])
    trace(near, [(218, 272), (218, 252), (232, 238), (254, 238)], *C[0]); trace(near, [(246, 272), (246, 256), (256, 246), (272, 246)], *C[1])
    for x, c in ((100, '#50f8e0'), (240, '#ff70d0'), (386, '#ffe070')): near.light(x, 248, 74, c, .16, 4, 20)
    for x, y in ((24, 222), (132, 220), (238, 222), (344, 220), (456, 222)): near.ell(x, y, 4, 2.4, '#d8b060'); near.ell(x, y, 2, 1.2, G[5]); near.put(x - 2, y - 1, '#fff0b0')
    fg = Layer()
    for x, w_, h, cols, band in ((-12, 34, 60, ('#4878a0', '#284c70', '#1c3450', '#122238', '#0a1426'), '#5c8cb0'), (26, 20, 32, ('#8c4878', '#602858', '#44183c', '#2c0e2a', '#1c081c'), '#a86090'), (458, 34, 70, ('#4878a0', '#284c70', '#1c3450', '#122238', '#0a1426'), '#5c8cb0'), (436, 20, 34, ('#a08448', '#70582c', '#4c3a20', '#302414', '#1c160c'), '#c0a468')):
        capacitor(fg, x, 272, w_, h, cols, band)
    for x0, y0, x1, y1, sag, c in ((-6, 14, 96, -4, 18, '#0a1228'), (-6, 36, 60, -4, 14, '#1c2844'), (390, -4, 486, 24, 16, '#0a1228')): curve(fg, x0, y0, x1, y1, sag, c, 3)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def arcade3():
    sky = Layer(); sky.sky([(0, '#04030f'), (.5, '#0c0a2a'), (1, '#1c1648')], 20, 180, 1.0, 16)
    # a nebula, stars, and the ringed planet
    for cx, cy, rx, ry, c, sd in ((150, 70, 120, 34, '#8c3ca8', 3), (320, 150, 150, 30, '#2c6cc0', 5), (100, 140, 80, 30, '#2a8c9c', 8)):
        v = np.clip(1 - np.hypot((XX - cx) / rx, (YY - cy + (XX - cx) * .18) / ry) + noise2(sd, W, H, 26, 12) * .45, 0, 1); sky.add(v, c, 5, .55)
    sky.stars(2, 320, 190, ('#ffffff', '#b8c8ff', '#7c80c8', '#545898'))
    px, py, pr = 302, 84, 34
    def ring(front):
        ex = (XX - px) * math.cos(-.32) - (YY - py) * math.sin(-.32); ey = (XX - px) * math.sin(-.32) + (YY - py) * math.cos(-.32)
        d = np.hypot(ex / 62.0, ey / 14.0); half = (ey >= 0) if front else (ey < 0)
        for lo, hi, c in ((.72, .8, '#8c6ca8'), (.82, .93, '#f0c8a0'), (.95, 1.0, '#c890a8')): sky.mask(half & (d >= lo) & (d < hi), c)
    ring(False)
    m = sky.ellmask(px, py, pr, pr); v = .5 + ((XX - px) + (YY - py)) / pr * .38 + np.sin((YY - py - (XX - px) * .3) / 4.6) * .07 + noise2(7, W, H, 14, 4) * .08
    grad(sky, m, ['#ffe8c0', '#ffb890', '#e8788c', '#b0508c', '#6c347c', '#341c58'], v, .15); ring(True)
    sky.ball(176, 52, 9, 9, ['#d8f0ff', '#90b8e0', '#5c6cac', '#343470'], (-.8, -.6))
    far = Layer()
    # a fleet of small ships far away
    for x, y, s_ in ((132, 116, 1.0), (158, 126, .7), (116, 130, .6)):
        far.poly([(x - 12 * s_, y), (x + 8 * s_, y - 3 * s_), (x + 12 * s_, y), (x + 8 * s_, y + 2 * s_)], '#9ca8d8'); far.rect(x - 3 * s_, y - 6 * s_, 7 * s_, 3 * s_, '#6c74a8'); far.rect(x - 17 * s_, y - 1, 6 * s_, 2, '#60e8ff'); far.light(x - 14 * s_, y, 9 * s_, '#60e8ff', .7, 3)
    mid = Layer()
    H_ = ['#b8c4e8', '#8490bc', '#626c9c', '#465080', '#303862', '#1e2448']
    # the hull around the great window
    win = mid.polymask([(58, 52), (104, 22), (376, 22), (422, 52), (408, 166), (72, 166)])
    v = .5 + noise2(5, W, H, 60, 30) * .08 + np.clip((60 - YY) / 160, 0, 1) - np.clip((YY - 110) / 300, 0, 1); hull = (~win) & (YY < 200); grad(mid, hull, H_[1:], v, .15)
    ring_ = mid.polymask([(48, 48), (100, 13), (380, 13), (432, 48), (416, 176), (64, 176)]) & ~win
    mid.mask(ring_, H_[3]); inner = mid.polymask([(53, 50), (102, 18), (378, 18), (427, 50), (412, 171), (68, 171)]) & ~win; mid.mask(inner, H_[2])
    for a, b, c, d in ((48, 48, 100, 13), (100, 13, 380, 13), (380, 13, 432, 48)): mid.line(a, b, c, d, H_[0], 2)
    for a, b, c, d in ((58, 52, 104, 22), (104, 22, 376, 22), (376, 22, 422, 52)): mid.line(a, b, c, d, H_[5], 2)
    mid.line(72, 166, 408, 166, H_[0], 2); mid.line(48, 48, 64, 176, H_[1], 2); mid.line(58, 52, 72, 166, '#60e8ff', 1); mid.line(422, 52, 408, 166, '#60e8ff', 1)
    # struts
    for a, b in ((150, 134), (330, 346)):
        mid.poly([(a - 4, 21), (a + 4, 21), (b + 6, 166), (b - 6, 166)], H_[3]); mid.line(a - 4, 21, b - 6, 166, H_[1], 2); mid.line(a + 4, 21, b + 6, 166, H_[5], 2)
    for x in range(112, 376, 24): mid.rect(x, 15, 8, 2, '#60e8ff' if (x // 24) % 3 else '#ff70c0'); mid.light(x + 4, 17, 9, '#60e8ff' if (x // 24) % 3 else '#ff70c0', .4, 3)
    # side walls: panels and lamps
    for x0 in (0, 438):
        for j, y in enumerate((14, 58, 102)):
            mid.rect(x0 + 4, y, 36, 38, H_[3]); mid.rect(x0 + 4, y, 36, 2, H_[5]); mid.rect(x0 + 4, y + 37, 36, 1, H_[0])
            if j == 1:
                mid.rect(x0 + 9, y + 6, 26, 24, '#0c1430')
                for i, h in enumerate((8, 15, 11, 19, 13, 6)): mid.rect(x0 + 11 + i * 4, y + 28 - h, 3, h, ['#50f8e0', '#50f8e0', '#ffe070', '#ff70d0', '#ffe070', '#50f8e0'][i])
                mid.light(x0 + 22, y + 18, 26, '#50c8ff', .25, 3)
            else:
                for k in range(3): mid.rect(x0 + 10, y + 8 + k * 9, 24, 3, H_[5]); mid.rect(x0 + 10, y + 11 + k * 9, 24, 1, H_[1])
    # the banks of keys: consoles built like small pianos
    for x, w_, y in ((2, 92, 196), (386, 92, 196), (178, 124, 196)):
        low = w_ > 100
        h = 22 if low else 40; ky = y - h
        mid.poly([(x, y), (x + 6, ky), (x + w_ - 6, ky), (x + w_, y)], H_[4]); mid.line(x + 6, ky, x, y, H_[1], 2)
        mid.poly([(x + 4, ky + 2), (x + 10, ky - 9), (x + w_ - 10, ky - 9), (x + w_ - 4, ky + 2)], '#0c1430')
        mid.rect(x + 8, ky - 8, w_ - 16, 8, '#f0f4ff'); mid.rect(x + 8, ky - 1, w_ - 16, 1, '#8890c0')
        for i, kx in enumerate(range(x + 8, x + w_ - 8, 4)):
            mid.rect(kx + 3, ky - 8, 1, 8, '#7c84b0')
            if i % 7 not in (2, 6) and kx + 5 < x + w_ - 8: mid.rect(kx + 2, ky - 8, 3, 5, '#1a1c40')
        mid.rect(x + 4, ky + 1, w_ - 8, 3, H_[1]); mid.rect(x + 4, ky + 1, w_ - 8, 1, H_[0])
        r = np.random.RandomState(x + 5)
        for bx in range(x + 12, x + w_ - 14, 9):
            c = ['#50f8e0', '#ff70d0', '#ffe070', '#60a8ff'][r.randint(4)]; mid.rect(bx, ky + 8, 5, 3, c); mid.rect(bx, ky + 8, 5, 1, '#ffffff'); mid.light(bx + 2, ky + 9, 7, c, .35, 2)
        mid.rect(x + 8, y - 6, w_ - 16, 2, '#60e8ff'); mid.light(x + w_ / 2, ky - 8, w_ * .6, '#80d0ff', .22, 3, 22)
    for x, s_ in ((12, 0), (394, 1)):
        for i in range(2):
            sx = x + i * 40; mid.rect(sx + 14, 138, 3, 10, H_[4]); mid.rect(sx, 118, 32, 22, H_[1]); mid.rect(sx + 2, 120, 28, 18, '#0c1430')
            c = ['#50f8e0', '#ff70d0'][(i + s_) % 2]; mid.light(sx + 16, 129, 26, c, .35, 3)
            if (i + s_) % 2: quaver(mid, sx + 10, 134, c, 1, True)
            else:
                pts = [(sx + 4 + k, 129 - math.sin(k / 2.2) * 6 * math.sin(math.pi * k / 24)) for k in range(25)]
                for (a, b), (cc, d) in zip(pts, pts[1:]): mid.line(a, b, cc, d, c)
    near = Layer()
    F = ['#9ca4d0', '#7c84b4', '#646c9c', '#4e5684', '#3a406a', '#282c50']
    v = .24 + np.clip((YY - 216) / 54, 0, 1) * .5 + np.abs(XX - 240) / 1100 + noise2(8, W, H, 90, 8) * .08; grad(near, rectm(0, 196, W, 74), F, v, .2)
    near.rect(0, 196, W, 1, '#e0e8ff'); near.rect(0, 197, W, 1, F[4])
    vp, hz = 240, 150
    for i in range(-9, 10):
        near.line(vp + i * 30, 196, vp + i * 30 * (270 - hz) / (196 - hz), 270, F[4]); near.line(vp + i * 30 + 1, 196, vp + i * 30 * (270 - hz) / (196 - hz) + 1, 270, F[1])
    for y in (209, 228, 254): near.rect(0, y, W, 1, F[4]); near.rect(0, y + 1, W, 1, F[1])
    for side in (-1, 1):
        for y0, y1 in ((230, 236), (240, 250), (255, 268)):
            for off in (64, 112):
                X = lambda y: vp + side * off * (y - hz) / (196 - hz)
                near.poly([(X(y0) - 3, y0), (X(y0) + 3, y0), (X(y1) + 4, y1), (X(y1) - 4, y1)], '#70f0ff'); near.light(X((y0 + y1) / 2), (y0 + y1) / 2, 20, '#40c8ff', .45, 3, 12)
    for x in range(100, 372, 18): near.rect(x, 199, 10, 2, '#70f0ff'); near.light(x + 5, 200, 8, '#40c8ff', .4, 2, 5)
    # the Maestro's round dais marked on the floor
    for rx, c in ((86, '#70f0ff'), (70, F[1])):
        k = near.ellmask(240, 214, rx, rx * .14) & ~near.ellmask(240, 214, rx - 2.5, (rx - 2.5) * .14 - .6); near.tint(k, c, .55)
    for x in (44, 436): near.light(x, 200, 60, '#50b8ff', .3, 4, 12)
    fg = Layer()
    for x, s_ in ((-6, 1), (486, -1)):
        fg.poly([(x, 270), (x, 214), (x + s_ * 34, 220), (x + s_ * 66, 270)], '#141836'); fg.line(x, 214, x + s_ * 34, 220, '#8490bc', 3); fg.line(x + s_ * 34, 220, x + s_ * 66, 270, '#465080', 3)
        for i, c in enumerate(('#50f8e0', '#ff70d0', '#ffe070')): fg.rect(x + s_ * (8 + i * 9) - 2, 228 + i * 2, 5, 3, c)
    for x, s_ in ((-4, 1), (484, -1)): fg.poly([(x, -4), (x + s_ * 76, -4), (x + s_ * 52, 8), (x + s_ * 16, 16), (x, 40)], '#141836'); fg.line(x + s_ * 52, 8, x + s_ * 16, 16, '#465080', 2)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'arcade1': arcade1, 'arcade2': arcade2, 'arcade3': arcade3}
META = {'arcade1': dict(ambient='bits', glow='#fff4a0'), 'arcade2': dict(ambient='bits', glow='#60f0e0'), 'arcade3': dict(ambient='stars', glow='#80d8ff')}
if __name__ == '__main__': run(ALL)
