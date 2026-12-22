"""Arcade Galaxy: 1 Pixel Plains (bright day), 2 Circuit City (night), 3 Starship Deck.   python3 tools/pixel/scenes/arcade.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from kit2 import *

def cube(l, x, y, s, cols, d=None):
    """one smooth voxel: x, y its top left front corner. cols: top, light, face, shade. Shows its right side and top"""
    t, lt, f, sh = cols; x, y, s = int(x), int(y), int(s); d = int(d if d is not None else max(3, s // 3))
    l.poly([(x + s, y), (x + s + d, y - d * .6), (x + s + d, y + s - d * .6), (x + s, y + s)], sh)
    l.poly([(x, y), (x + d, y - d * .6), (x + s + d, y - d * .6), (x + s, y)], t)
    l.rect(x, y, s, s, f); l.rect(x, y, s, 2, lt); l.rect(x, y, 2, s, lt)

TEAL = ('#b8fff0', '#70e8d8', '#30bcb8', '#1c8494')
MINT = ('#e8ffd8', '#c4f8c8', '#8ce0b0', '#54ac94')
CORAL = ('#ffe0d0', '#ffb4a4', '#fc8488', '#c8566c')
PINK = ('#ffe4f4', '#ffbce4', '#f884c8', '#bc549c')
AQUA = ('#d8fcff', '#a0f0f8', '#50d0e8', '#2c94bc')

def bars(l, x0, x1, base, hfun, w, gap, seg, air=None, t=0, seed=1, peaks=True):
    """a rolling hill made of equaliser columns: stacked lights with a floating peak cap"""
    r = np.random.RandomState(seed); kinds = (TEAL, MINT, CORAL, MINT, TEAL); i = 0
    for x in range(x0, x1, w + gap):
        c = kinds[(i + int(r.rand() * 2)) % 5]; i += 1
        if air: c = tuple(mix(k, air, t) for k in c)
        n = max(1, int(round(hfun(x + w / 2) / seg))); d = max(2, w // 4)
        for k in range(n):
            y = base - (k + 1) * seg
            l.rect(x, y + 1, w, seg - 1, c[2]); l.rect(x, y + 1, w, 1, c[1]); l.rect(x, y + 1, 1, seg - 1, c[1]); l.rect(x + w, y + 1, d, seg - 1, c[3])
        top = base - n * seg
        l.poly([(x, top + 1), (x + d, top - d * .6 + 1), (x + w + d, top - d * .6 + 1), (x + w, top + 1)], c[0])
        if peaks and r.rand() < .55:
            y = top - seg - int(r.randint(0, 3)); l.rect(x, y, w, 3, c[1]); l.rect(x, y, w, 1, c[0]); l.rect(x + w, y - 1, d, 3, c[3])

def speaker_cube(l, x, y, s, cols):
    cube(l, x, y, s, cols)
    cx, cy = x + s / 2, y + s / 2; r = s * .34
    l.ell(cx, cy, r + 1.5, r + 1.5, cols[0]); l.ell(cx, cy, r, r, '#34286c'); l.ell(cx, cy, r * .68, r * .68, cols[3]); l.ell(cx, cy, r * .34, r * .34, cols[1]); l.put(cx - 1, cy - 2, '#ffffff')

def cube_tree(l, x, y, s, leaf, seed=1):
    """a tree of voxels standing on y; s: size of the crown"""
    r = np.random.RandomState(seed); th = int(s * .75); tw = max(4, int(s * .22))
    block(l, x - tw / 2, y, tw, th, max(2, tw // 2), ('#d8c8ff', '#9c84d8', '#6c54ac', '#c4b0f4'))
    for dx, by, w in ((0, y - th, s), (s * .1, y - th - s, s * .62)):
        w = int(w); cube(l, x - w / 2 + dx, by - w, w, leaf)
        for i in range(int(w / 6)): l.rect(x - w / 2 + dx + r.randint(3, max(4, w - 5)), by - w + r.randint(3, max(4, w - 5)), 3, 3, leaf[1] if i % 2 else leaf[3])

def shape_cloud(l, x, y, u, art, cols=('#ffffff', '#f4ecff', '#cfc0f4')):
    """a cloud of little squares in the shape of a music sign"""
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch != '#': continue
            l.rect(x + i * u, y + j * u, u, u, cols[1])
            if j == 0 or art[j - 1][i] != '#': l.rect(x + i * u, y + j * u, u, 2, cols[0])
            if j == len(art) - 1 or art[j + 1][i] != '#': l.rect(x + i * u, y + (j + 1) * u - 2, u, 2, cols[2])
NOTES = ['...#######', '...#######', '...#.....#', '...#.....#', '...#.....#', '.###...###', '####..####', '.##....##.']
EIGHTH = ['...##..', '...###.', '...#.##', '...#..#', '...#...', '.###...', '####...', '.##....']
REST = ['.##..', '..##.', '...##', '..###', '.###.', '.##..', '..##.', '.####', '##...', '##...', '.##..']

def vinyl_sun(l, cx, cy, r):
    """a record of warm light: grooves, a label with a hole, and slats cut across its lower half"""
    m = l.ellmask(cx, cy, r, r); d = np.hypot(XX - cx, YY - cy)
    grad(l, m, ['#fffbd8', '#ffe9a0', '#ffc880', '#ffa078', '#f87890'], (YY - cy + r) / (2 * r), .5)
    for k in (.52, .68, .84): l.tint(m & (np.abs(d - r * k) < .8), '#d85878', .4)
    l.ell(cx, cy, r * .34, r * .34, '#fc7c98'); l.ell(cx, cy, r * .28, r * .28, '#ff9cb4'); quaver(l, cx - 3, cy + 5, '#fff4f8', 1); l.ell(cx + 4, cy, 2, 2, '#6c3c7c')
    l.tint(m & (np.abs((XX - cx) + (YY - cy)) < 5) & (d > r * .4), '#ffffff', .4)
    for i, yy in enumerate(range(int(cy + r * .45), int(cy + r), 5)): l.p[m & (YY >= yy) & (YY < yy + 1 + i)] = 0

def key_slab(l, x, y, n, kw=9, h=10, pattern=0):
    """a floating stretch of keyboard: white keys seen from above with the black keys, a deep front edge"""
    w = n * kw; dp = 12
    l.poly([(x, y), (x + 7, y - dp), (x + w + 7, y - dp), (x + w, y)], '#fbf8ff')
    l.poly([(x + w, y), (x + w + 7, y - dp), (x + w + 7, y - dp + h), (x + w, y + h)], '#8c7cc4')
    l.rect(x, y, w, h, '#d4caf4'); l.rect(x, y, w, 2, '#ffffff'); l.rect(x, y + h - 3, w, 3, '#9c8cd4')
    for i in range(n):
        kx = x + i * kw
        if i: l.line(kx, y, kx + 7, y - dp, '#a498d0', 1); l.rect(kx, y + 2, 1, h - 2, '#a498d0')
        if i and (i + pattern) % 7 not in (0, 3):
            l.poly([(kx - 1, y - 4), (kx + 3, y - dp), (kx + 8, y - dp), (kx + 4, y - 4)], '#40307c'); l.rect(kx - 1, y - 4, 5, 3, '#2c2060')
    for i, c in enumerate((TEAL, CORAL, PINK)): l.rect(x + w / 2 - 10 + i * 8, y + h, 4, 3, c[2]); l.light(x + w / 2 - 8 + i * 8, y + h + 4, 9, c[1], .5, 3)

def arcade1():
    sky = Layer(); sky.sky([(0, '#5458c8'), (.3, '#7c84e4'), (.55, '#a8c0f8'), (.78, '#e8c0ec'), (1, '#f8dce4')], 0, 180, 1.0, 22)
    sky.stars(5, 26, 40, ('#ffffff', '#d4d0ff', '#a8a4f0')); sky.light(82, 62, 60, '#ffe0b0', .5, 5)
    far = Layer(); air = '#a4a4e4'
    vinyl_sun(far, 82, 62, 27)
    shape_cloud(far, 140, 22, 5, NOTES); shape_cloud(far, 396, 18, 6, EIGHTH); shape_cloud(far, 344, 46, 4, REST); shape_cloud(far, 206, 62, 3, EIGHTH); shape_cloud(far, 12, 112, 3, NOTES)
    bars(far, -6, 490, 190, lambda x: 58 + 26 * math.sin(x / 47.0 + 1) + 10 * math.sin(x / 19.0), 10, 4, 7, air, .55, 3)
    bars(far, -2, 490, 196, lambda x: 32 + 16 * math.sin(x / 33.0 + 4) + 6 * math.sin(x / 13.0), 9, 3, 6, air, .3, 8)
    mid = Layer()
    bars(mid, -10, 96, 198, lambda x: 92 - x * .7, 17, 6, 10, None, 0, 4, False)
    mid.tint(rectm(0, 150, W, 50), '#4c3c88', .08)
    bars(mid, 402, 490, 198, lambda x: 22 + (x - 402) * .85, 17, 6, 10, None, 0, 6, False)
    cube_tree(mid, 14, 107, 22, PINK, 1); cube_tree(mid, 62, 146, 17, AQUA, 2); cube_tree(mid, 455, 130, 22, AQUA, 3); cube_tree(mid, 411, 172, 15, PINK, 4)
    # the landmark: a floating keyboard that carries a great speaker cube and pours light
    ix, iy = 238, 100
    for dx, s_, c in ((18, 20, TEAL), (42, 26, MINT), (72, 18, CORAL)): cube(mid, ix + dx, iy + 10, s_, c, 5)
    key_slab(mid, ix - 6, iy, 12, 9, 10)
    speaker_cube(mid, ix + 34, iy - 36, 30, CORAL); speaker_cube(mid, ix + 6, iy - 24, 18, TEAL); speaker_cube(mid, ix + 76, iy - 26, 20, AQUA)
    for x, y in ((284, 46), (268, 58), (312, 56)): quaver(mid, x, y, '#ffffff', 1, x > 300)
    # the fall: small cubes of light blue tumbling into a pool
    wx = ix + 4; r = np.random.RandomState(31)
    mid.rect(wx - 2, iy + 10, 22, 190 - iy - 10, '#a8ecfc')
    for y in range(iy + 8, 190, 6):
        for k in range(3):
            c = AQUA if r.rand() < .7 else TEAL; x = wx - 1 + k * 7 + int(r.randint(-1, 2))
            cube(mid, x, y + int(r.randint(-1, 2)), 5, (c[0], c[0] if r.rand() < .4 else c[1], c[1] if r.rand() < .5 else c[2], c[3]), 2)
    mid.ell(wx + 9, 192, 42, 5, '#70d4f0'); mid.ell(wx + 7, 191, 32, 3, '#d8fcff')
    for dx, dy, q in ((-14, 183, 8), (-4, 186, 6), (18, 182, 9), (30, 187, 6), (-24, 189, 5), (10, 189, 5)): cube(mid, wx + dx, dy, q, AQUA, 3)
    # smaller keyboards to hop along, and speakers on the ground
    key_slab(mid, 112, 124, 5, 8, 8, 2); key_slab(mid, 344, 134, 5, 8, 8, 4); key_slab(mid, 176, 78, 3, 8, 7, 1)
    cube_tree(mid, 132, 112, 11, AQUA, 7); speaker_cube(mid, 356, 108, 16, PINK); cube(mid, 186, 58, 10, MINT)
    for x, y, s_, c in ((108, 178, 18, AQUA), (127, 184, 12, PINK), (352, 176, 20, TEAL), (374, 183, 13, CORAL)): speaker_cube(mid, x, y, s_, c)
    near = Layer()
    # the walkway: large smooth tiles of pale cyan and lilac
    A_ = ('#b4e4ec', '#9cd0e0', '#7cb0cc'); L_ = ('#ccc0f0', '#b8acE4', '#9488c8')
    near.rect(0, 196, W, 34, A_[1])
    for j, (y, h, w) in enumerate(((196, 14, 44), (210, 20, 56))):
        for i, x in enumerate(range(-j * 30 - 8, W, w)):
            c = A_ if (i + j) % 2 else L_; near.rect(x, y, w, h, c[1]); near.rect(x + 1, y + 1, w - 2, 1, c[0]); near.rect(x + 1, y + 1, 1, h - 2, c[0]); near.rect(x, y + h - 1, w, 1, c[2]); near.rect(x + w - 1, y, 1, h, c[2])
    near.rect(0, 196, W, 1, '#f4ffff')
    # the front edge, lit from inside, and the deep below with its own quiet equaliser
    near.rect(0, 230, W, 7, '#8074c0'); near.rect(0, 230, W, 2, '#e8e0ff'); near.rect(0, 237, W, 33, '#3c3480')
    for i, x in enumerate(range(6, W, 24)):
        c = (TEAL, MINT, CORAL, PINK)[i % 4]; near.rect(x, 233, 12, 2, c[1]); near.light(x + 6, 235, 10, c[1], .4, 2, 6)
    r = np.random.RandomState(9)
    for i, x in enumerate(range(2, W, 14)):
        c = (TEAL, MINT, CORAL, PINK)[(i // 3) % 4]; n = int(2 + 2 * abs(math.sin(i * .7)) + r.randint(0, 2))
        for k in range(n): y = 264 - k * 5; near.rect(x, y, 10, 4, mix(c[2], '#3c3480', .25 + k * .06)); near.rect(x, y, 10, 1, mix(c[1], '#3c3480', .3))
    fg = Layer()
    D = ('#8c70c8', '#6c54a8', '#4c3c88', '#342868')
    for x, y, s_ in ((-12, 244, 32), (20, 256, 22), (-6, 222, 16), (450, 246, 36), (430, 260, 20), (470, 224, 16)): speaker_cube(fg, x, y, s_, D)
    for x, y, s_, c in ((-8, -8, 30, PINK), (22, -10, 18, AQUA), (-6, 24, 14, TEAL), (456, -8, 32, AQUA), (440, -8, 16, PINK)): cube(fg, x, y, s_, tuple(mix(k, '#4c3c88', .42) for k in c))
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
