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

ALL = {'arcade1': arcade1}
META = {'arcade1': dict(ambient='bits', glow='#fff4a0')}
if __name__ == '__main__': run(ALL)
