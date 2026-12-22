"""Noise King's Castle: 1 Castle Gate (storm night), 2 Hall of Echoes, 3 The Throne.   python3 tools/pixel/scenes/castle.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from kit2 import *

def broken_note(l, x, y, s, c, gap=None):
    """the Noise King's mark: a note snapped in two, the top half knocked aside. (x, y): the head"""
    w = max(2, round(2 * s))
    l.ell(x - 1.5 * s, y, 4.6 * s, 3.4 * s, c); l.poly([(x + 2 * s, y), (x + 2 * s, y - 6 * s), (x + 2 * s + w, y - 8 * s), (x + 2 * s + w, y)], c)
    P = lambda u, v: (x + u * s, y + v * s)
    l.poly([P(4.2, -10), P(6.6, -16), P(9, -15), P(6.4, -9)], c); l.poly([P(6.6, -16), P(13, -11), P(12, -6), P(10.5, -10), P(7, -12)], c)

def torn_banner(l, x, y, w, h, seed, s=1.0):
    r = np.random.RandomState(seed); n = 6
    low = [(x + w / 2 - w * i / n, y + h - (r.uniform(0, h * .16) if i % 2 else -r.uniform(0, h * .1))) for i in range(n + 1)]
    m = l.polymask([(x - w / 2, y), (x + w / 2, y)] + low); l.mask(m, '#8c2c74')
    l.mask(m & (XX < x - w * .24), '#b8449c'); l.mask(m & (XX > x + w * .2), '#5c1c58'); l.mask(m & (np.abs(XX - x + w * .02) < 1.5), '#6c2064')
    l.p[l.ellmask(x + r.uniform(-w * .2, w * .25), y + h * .76, 2.5, 3.5) & m] = 0
    l.rect(x - w / 2 - 3, y - 2, w + 6, 3, '#e0b060'); l.rect(x - w / 2 - 3, y - 2, w + 6, 1, '#ffe0a0'); l.ell(x - w / 2 - 3, y - 1, 2, 2, '#ffe0a0'); l.ell(x + w / 2 + 3, y - 1, 2, 2, '#c89048')
    l.ell(x, y + h * .42, w * .38, w * .38, '#2c0c34'); broken_note(l, x - 2 * s, y + h * .42 + 5.5 * s, s * .85, '#f8d8ff')

def torch(l, x, y, r=34, s=1.0):
    """a wall torch; (x, y) is the top of its bowl"""
    l.rect(x - 1, y, 3, 12 * s, '#2a1834'); l.rect(x - 1, y, 1, 12 * s, '#8c5c6c'); l.poly([(x - 5, y - 1), (x + 6, y - 1), (x + 3, y + 4), (x - 2, y + 4)], '#6c4858'); l.rect(x - 5, y - 2, 11, 2, '#c8906c')
    l.light(x, y - 6, r, '#ff9a40', .62, 5)
    for pts, c in (([(x - 5, y - 2), (x - 6, y - 8), (x - 2, y - 11), (x - 1, y - 18), (x + 3, y - 12), (x + 6, y - 9), (x + 5, y - 2)], '#f0602c'), ([(x - 3, y - 2), (x - 3, y - 8), (x + 1, y - 13), (x + 3, y - 7), (x + 3, y - 2)], '#ffa838'), ([(x - 1, y - 2), (x - 1, y - 6), (x + 1, y - 9), (x + 2, y - 2)], '#fff0a8')): l.poly(pts, c)

def bolt(l, pts, seed):
    r = np.random.RandomState(seed); path = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        for i in range(4): t = i / 4; path.append((a + (c - a) * t + (r.uniform(-5, 5) if i else 0), b + (d - b) * t + (r.uniform(-2, 2) if i else 0)))
    path.append(pts[-1])
    for x, y in path[::3]: l.light(x, y, 40, '#b890ff', .34, 4)
    for (a, b), (c, d) in zip(path, path[1:]): l.line(a, b, c, d, '#b090f8', 4)
    for (a, b), (c, d) in zip(path, path[1:]): l.line(a, b, c, d, '#f8f0ff', 2)
    for i in (5, 10):
        a, b = path[i]; c, d = a, b
        for k in range(4): e, f = c + (-1 if i == 5 else 1) * r.uniform(4, 11), d + r.uniform(5, 10); l.line(c, d, e, f, '#d0b8ff', 2 if k < 2 else 1); c, d = e, f

CS = ('#8064b0', '#4c3478', '#34225c', '#221640')   # castle stone: rim, lit, face, shade

def tower(l, x, y, w, h, roof, win=True, seed=1, lit='#ff9ad0'):
    """a round tower with a pointed roof. x: middle, y: foot"""
    cyl(l, x - w / 2, y, w, h, [CS[0], CS[1], CS[2], CS[2], CS[3]], -1)
    top = y - h; l.rect(x - w / 2 - 3, top - 4, w + 6, 6, CS[2]); l.rect(x - w / 2 - 3, top - 4, w * .45, 6, CS[1]); l.rect(x - w / 2 - 3, top - 4, w + 6, 1, CS[0])
    for i in range(int(x - w / 2 - 2), int(x + w / 2 + 1), 5): l.rect(i, top + 2, 2, 3, CS[3])
    l.poly([(x - w / 2 - 4, top - 4), (x - 1, top - roof), (x, top - 4)], '#6c3890'); l.poly([(x, top - 4), (x - 1, top - roof), (x + w / 2 + 4, top - 4)], '#341a54')
    l.line(x - w / 2 - 4, top - 5, x - 1, top - roof, '#b878d8'); l.rect(x - 1, top - roof - 7, 1, 8, CS[0]); l.poly([(x, top - roof - 7), (x + 9, top - roof - 5), (x + 5, top - roof - 4), (x + 8, top - roof - 2), (x, top - roof - 3)], '#c850a0')
    if win:
        r = np.random.RandomState(seed)
        for yy in range(int(top + 12), int(y - 22), 22):
            on = r.rand() < .65; c = lit if on else '#140c28'
            l.rect(x - 3, yy, 5, 10, '#140c28'); l.rect(x - 2, yy + 1, 3, 8, c); l.ell(x - 1, yy + 1, 1.8, 2, c)
            if on: l.light(x, yy + 4, 11, '#e060b0', .34, 3)

def castle1():
    sky = Layer(); sky.sky([(0, '#0b0720'), (.35, '#1c1042'), (.62, '#3a2068'), (.82, '#6a3888'), (1, '#9c5c9c')], 0, 190, 1.0, 22)
    # storm clouds in heaps, lit from within where the lightning is
    C1 = ['#5c3c8c', '#43286c', '#301c54', '#221240', '#180c30']; C2 = ['#8c60b4', '#64408c', '#482c70', '#341e58', '#261444']
    for x, y, w, h, sd, c in ((60, 40, 170, 40, 3, C1), (400, 46, 190, 46, 7, C1), (230, 20, 200, 30, 11, C1), (130, 88, 130, 26, 13, C2), (372, 100, 150, 28, 17, C2), (10, 120, 110, 22, 19, C2), (470, 124, 100, 22, 23, C2)): sky.cloud(x, y, w, h, c, sd, -1)
    bolt(sky, [(140, 52), (122, 80), (134, 100), (108, 128), (112, 156)], 5)
    for x, y, w, h, sd, c in ((150, 46, 90, 22, 29, C2), (96, 132, 70, 12, 31, C2)): sky.cloud(x, y, w, h, c, sd, -1)
    far = Layer(); air = '#7c4890'
    far.ridge(176, 70, 70, 61, fade(ramp('#5c3c80', '#1c0c34', 4), air, .3), -1, floor=200, rough=.2)
    far.ridge(188, 34, 44, 64, fade(ramp('#4c2c70', '#180a2c', 4), air, .14), -1, floor=205, rough=.2)
    mid = Layer()
    # the crag under the castle
    crag = mid.polymask([(150, 200), (162, 180), (178, 174), (190, 162), (352, 158), (366, 172), (388, 178), (404, 200)])
    grad(mid, crag, ['#4c3474', '#382458', '#281844', '#1c1032'], .4 + (XX - 270) / 400 + noise2(3, W, H, 9, 16) * .4, .15)
    cx = 276
    tower(mid, cx - 86, 180, 26, 74, 34, True, 2); tower(mid, cx + 88, 182, 28, 86, 38, True, 5)
    tower(mid, cx - 56, 166, 22, 112, 40, True, 9); tower(mid, cx + 58, 166, 22, 96, 36, True, 12)
    tower(mid, cx - 4, 110, 30, 62, 44, False); tower(mid, cx - 28, 112, 14, 36, 28, False); tower(mid, cx + 24, 112, 14, 44, 30, False)
    # the great wall and keep
    for x0, y0, w, h in ((cx - 74, 172, 148, 58), (cx - 42, 118, 84, 30)):
        mid.rect(x0, y0 - h, w, h, CS[2]); mid.rect(x0, y0 - h, w * .34, h, CS[1]); mid.rect(x0, y0 - h, w, 2, CS[0]); mid.rect(x0 + w - 8, y0 - h, 8, h, CS[3])
        for i in range(int(x0), int(x0 + w - 5), 11): mid.rect(i, y0 - h - 6, 7, 7, CS[2] if i > x0 + w * .34 else CS[1]); mid.rect(i, y0 - h - 6, 7, 1, CS[0])
    mid.bricks(cx - 74, 172, 148, 56, [CS[3], CS[1]], 10, 5, 4, .16)
    # two sound holes, as on a violin, glow above a gate like a mouth
    for side in (-1, 1):
        ex = cx + side * 24; pts = [(ex + side * 4, 87), (ex + side * 1, 86), (ex - side * 1, 90), (ex, 96), (ex + side * 1, 102), (ex - side * 1, 106), (ex - side * 4, 105)]
        mid.light(ex, 96, 15, '#ff50b0', .4, 3)
        for (a0, b0), (c0, d0) in zip(pts, pts[1:]): mid.line(a0, b0, c0, d0, '#ff8cd0', 2)
        mid.ell(*pts[0], 2, 2, '#ffc0e8'); mid.ell(*pts[-1], 2, 2, '#ffc0e8'); mid.rect(ex - 3, 96, 7, 1, '#ffc0e8')
    mid.ell(cx, 148, 38, 34, CS[0]); mid.rect(cx - 38, 148, 76, 26, CS[0])
    mid.ell(cx, 149, 34, 31, CS[3]); mid.rect(cx - 34, 149, 68, 25, CS[3])
    mouth = mid.ellmask(cx, 150, 30, 28) | rectm(cx - 30, 150, 61, 24)
    mid.shade(mouth, np.clip(np.hypot((XX - cx) / 34, (YY - 172) / 50), 0, .999), ['#ffc0e0', '#f060b0', '#b02c90', '#6c1868', '#340c44', '#1c0830'], .5)
    for i, x in enumerate(range(cx - 28, cx + 25, 9)):   # teeth of the portcullis, above and below
        h = [12, 18, 14, 20, 16, 10][i % 6]; y0 = 150 - 28 * math.sqrt(max(0, 1 - ((x + 4 - cx) / 31) ** 2))
        mid.poly([(x, y0), (x + 8, y0), (x + 4, y0 + h)], '#e8d8f4'); mid.poly([(x + 4, y0), (x + 8, y0), (x + 4, y0 + h)], '#a488c0')
        hb = [7, 11, 8, 8, 11, 7][i % 6]; mid.poly([(x + 1, 174), (x + 8, 174), (x + 4, 174 - hb)], '#c8b0dc'); mid.poly([(x + 4, 174), (x + 8, 174), (x + 4, 174 - hb)], '#8468a4')
    for x in (cx - 56, cx + 56): torn_banner(mid, x, 112, 18, 42, x, .8)
    torn_banner(mid, cx, 90, 16, 24, 3, .6)
    for x in (cx - 46, cx + 46): torch(mid, x, 154, 32)
    mid.light(cx, 168, 70, '#e050b0', .3, 4, 34)
    # the moat and its mist
    mid.rect(0, 180, W, 24, '#24123c')
    mm = rectm(0, 180, W, 22); mid.water(mm, ['#6c488c', '#4c2c70', '#34205a', '#20103c'], 9)
    r = np.random.RandomState(4)
    for i in range(30): y = 182 + r.randint(0, 17); ww = r.randint(3, 14); mid.rect(cx - 26 + r.randint(0, 46), y, ww, 1, '#f070c0' if i % 3 else '#ffc0e0')
    for x, y, w, h in ((40, 185, 120, 5), (150, 192, 90, 4), (430, 186, 140, 6), (356, 194, 80, 4), (16, 196, 90, 4)): m = mid.ellmask(x, y, w / 2, h); mid.tint(m, '#c8a0d8', .34); mid.tint(mid.ellmask(x + 8, y - 2, w / 3, h * .7), '#e8c8ec', .26)
    # the drawbridge, lowered from the mouth, and its chains
    br = mid.polymask([(cx - 30, 173), (cx + 31, 173), (cx + 50, 199), (cx - 50, 199)])
    grad(mid, br, ['#a07078', '#7c5064', '#5c3854', '#3c2440'], .34 + noise2(8, W, H, 30, 3) * .2 + (XX - cx) / 220, .2)
    for y in (176, 180, 185, 191): mid.tint(br & (YY == y), '#1c0c28', .65); mid.tint(br & (YY == y + 1), '#f0b0a0', .2)
    for side in (-1, 1):
        mid.line(cx + side * 30, 173, cx + side * 50, 198, '#c89088', 2)
        for i in range(17):
            t = i / 16; x = cx + side * (37 + t * 10); y = 122 + t * 70; mid.rect(x - 1, y, 3 if i % 2 else 2, 5 if i % 2 else 3, '#c0a8d8' if i % 2 else '#7c64a0')
    near = Layer()
    F = ['#a494bc', '#86749c', '#6a5a84', '#52446c', '#3a2e54', '#261c3c']
    near.rect(0, 197, W, 73, F[2])
    r = np.random.RandomState(14); y = 197
    for j, h in enumerate((7, 9, 11, 13, 16, 20)):
        x = -int(r.randint(0, 24))
        while x < W:
            w = int(r.randint(18, 34)) + j * 5; k = min(5, (1 if j < 3 else 2 if j < 4 else 3) + int(r.rand() < .4))
            near.rect(x, y, w, h, F[k]); near.rect(x + 1, y, w - 3, 1, F[max(0, k - 1)]); near.rect(x, y + h - 1, w, 1, F[min(5, k + 2)]); near.rect(x + w - 1, y, 1, h, F[min(5, k + 2)])
            x += w
        y += h
    near.rect(0, 196, W, 1, '#d8c0e8')
    for x, y_, rx in ((90, 236, 30), (318, 252, 44), (214, 228, 18)): k = near.ellmask(x, y_, rx, rx * .16) | near.ellmask(x + rx * .6, y_ + 2, rx * .55, rx * .1) | near.ellmask(x - rx * .7, y_ - 1, rx * .4, rx * .07); near.tint(k, '#c890e0', .34); near.tint(k & ~np.roll(k, 1, 0), '#f8e8ff', .55)
    near.light(cx, 198, 110, '#f060b0', .2, 4, 26)
    for x in (44, 436):   # standing braziers
        shadow(near, x + 5, 198, 14, 2.5, '#140824', .6)
        near.rect(x - 2, 160, 5, 36, '#2a1834'); near.rect(x - 2, 160, 1, 36, '#8c6c94'); near.poly([(x - 11, 198), (x + 12, 198), (x + 4, 190), (x - 3, 190)], '#3c2448'); near.rect(x - 11, 197, 23, 2, '#54346c')
        torch(near, x, 160, 44); near.poly([(x - 10, 156), (x + 11, 156), (x + 6, 164), (x - 5, 164)], '#54346c'); near.rect(x - 11, 155, 23, 2, '#c8906c')
        near.light(x, 204, 46, '#ff9050', .4, 4, 12)
    fg = Layer()
    for x, s_ in ((0, 1), (480, -1)):
        stroke(fg, [(x - s_ * 4, 274), (x + s_ * 12, 236), (x + s_ * 6, 204), (x + s_ * 20, 170)], [20, 11, 7, 2], '#120824')
        stroke(fg, [(x + s_ * 10, 232), (x + s_ * 30, 214), (x + s_ * 34, 196)], [6, 4, 1], '#120824'); stroke(fg, [(x + s_ * 7, 206), (x - s_ * 2, 188), (x + s_ * 2, 172)], [5, 3, 1], '#120824')
        fg.rock(x + s_ * 14, 276, 86, 34, ['#5c3c74', '#2c1844', '#1c0e30', '#120824'], x + 5, -1)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

VPX, VPY = 240, 134
def side_pt(side, d, h):
    """a point on a side wall of the hall. side -1 left, +1 right; d: 0 at the viewer .. 1 at the far wall; h: 0 floor .. 1 top of the picture"""
    X = 240 + side * (250 + (76 - 250) * d); yf = 244 + (182 - 244) * d; yt = -14 + (48 + 14) * d
    return (X, yf + (yt - yf) * h)

def quad(side, d0, d1, h0, h1): return [side_pt(side, d0, h0), side_pt(side, d1, h0), side_pt(side, d1, h1), side_pt(side, d0, h1)]

def mirror(l, side, d0, d1, seed):
    """a tall arched mirror on a side wall, in a gold frame, cracked from one blow"""
    def arch(g):
        pts = [side_pt(side, d0 - g, .26 - g), side_pt(side, d1 + g, .26 - g)]
        for i in range(13):
            t = i / 12; d = d1 + g - (d1 - d0 + 2 * g) * t; pts.append(side_pt(side, d, .66 + g + (.13 + g * .6) * math.sin(math.pi * t) ** .7))
        return pts
    l.poly(arch(.022), '#7c5448'); l.poly(arch(.014), '#e0a860'); l.poly(arch(.006), '#8c6048')
    m = l.polymask(arch(0)); x0 = side_pt(side, d0, 0)[0]; x1 = side_pt(side, d1, 0)[0]; u = (XX - x0) / (x1 - x0 + .01)
    l.shade(m, np.clip(.2 + (YY - 50) / 200 + noise2(seed, W, H, 14, 40) * .2 + u * .2, 0, .999), ['#a8b0f0', '#7c80cc', '#5c58a4', '#423c80', '#2c2860'], .2)
    l.mask(m & ((XX + YY * .6 + seed * 9) % 46 < 5), '#c4ccff'); l.mask(m & ((XX + YY * .6 + seed * 9) % 46 > 8) & ((XX + YY * .6 + seed * 9) % 46 < 10), '#a8b0f0')
    r = np.random.RandomState(seed); cx, cy = side_pt(side, d0 + (d1 - d0) * r.uniform(.35, .65), r.uniform(.45, .62))
    tmp = Layer()
    for i in range(7):
        a = i * .9 + r.uniform(-.3, .3); x, y = cx, cy
        for k in range(3):
            nx, ny = x + math.cos(a + r.uniform(-.4, .4)) * r.uniform(5, 14), y + math.sin(a + r.uniform(-.4, .4)) * r.uniform(7, 18); tmp.line(x, y, nx, ny, '#f4f0ff' if k < 2 else '#c4c0f0'); x, y = nx, ny
    tmp.ell(cx, cy, 3, 4, '#181440'); tmp.p[~m] = 0; l.over(tmp)
    top = side_pt(side, (d0 + d1) / 2, .83); l.ell(top[0], top[1], 4, 4, '#e0a860'); l.ell(top[0] - 1, top[1] - 1, 1.6, 1.6, '#ffe8b0')

def armour(l, x, y, h, face, horn=True):
    """a suit of armour on a plinth holding a long horn. x: middle, y: floor; face: +1 looks right"""
    k = h / 80.0; M = ('#d8d8f8', '#9c9cd0', '#6a68a4', '#45417a', '#282450')
    R = lambda u, v, w, hh, c: l.rect(x + u * k, y - (v + hh) * k, max(1, w * k), max(1, hh * k), c)
    shadow(l, x + 8 * k, y, 20 * k, 3 * k, '#140c2c', .55)
    R(-15, 0, 30, 9, '#3c2c58'); R(-15, 7, 30, 2, '#8c78a8'); R(-15, 0, 4, 9, '#54406c')
    for u in (-9, 2):
        R(u, 9, 7, 20, M[2]); R(u, 9, 2, 20, M[1]); R(u + 5, 9, 2, 20, M[3]); R(u - 1, 9, 9, 4, M[1]); R(u - 1, 21, 9, 4, M[0])
    R(-11, 27, 22, 7, M[3]); R(-11, 30, 22, 2, '#e0a860')
    l.poly([(x - 12 * k, y - 56 * k), (x + 12 * k, y - 56 * k), (x + 8 * k, y - 34 * k), (x - 8 * k, y - 34 * k)], M[2])
    l.poly([(x - 12 * k, y - 56 * k), (x - 3 * k, y - 56 * k), (x - 3 * k, y - 34 * k), (x - 8 * k, y - 34 * k)], M[1]); l.line(x, y - 55 * k, x, y - 36 * k, M[0])
    for u, c in ((-13, M[1]), (13, M[3])): l.ell(x + u * k, y - 53 * k, 6 * k, 5 * k, c); l.ell(x + (u - 2) * k, y - 55 * k, 3 * k, 2 * k, M[0] if u < 0 else M[2])
    R(-7, 57, 14, 14, M[2]); l.ell(x, y - 70 * k, 7 * k, 6 * k, M[2]); l.ell(x - 2 * k, y - 71 * k, 4 * k, 4 * k, M[1]); R(-6, 63, 12, 2, '#140c2c'); R(-1, 57, 2, 8, M[3])
    l.poly([(x - 2 * k, y - 75 * k), (x - face * 11 * k, y - 84 * k), (x - face * 8 * k, y - 74 * k), (x, y - 72 * k)], '#c04888')
    if horn:
        GD = ('#fff0b0', '#e8b860', '#a87840')
        a = (x + face * 3 * k, y - 62 * k); b = (x + face * 25 * k, y - 46 * k)
        stroke(l, [a, b], [2.5 * k, 4.5 * k], GD[1]); l.line(a[0], a[1] - 1, b[0], b[1] - 2 * k, GD[0]); l.ell(b[0] + face * 2 * k, b[1] + 1 * k, 4 * k, 7 * k, GD[1]); l.ell(b[0] + face * 3 * k, b[1] + 1 * k, 2.4 * k, 5 * k, GD[2]); l.ell(a[0], a[1], 2 * k, 2 * k, GD[0])
        stroke(l, [(x + face * 11 * k, y - 52 * k), (x + face * 14 * k, y - 55 * k)], [6 * k, 5 * k], M[1])
        stroke(l, [(x + face * 11 * k, y - 50 * k), (x + face * 6 * k, y - 43 * k), (x + face * 13 * k, y - 52 * k)], [5 * k, 5 * k, 4 * k], M[2])

def chandelier(l, x, y, w, k=1.0):
    """hanging from the ceiling; y: the height of its ring"""
    for yy in range(-2, int(y - 16 * k), 4): l.rect(x, yy, 2, 3, '#c89860' if (yy // 4) % 2 else '#8c6448')
    GD = ('#ffe8a8', '#d8a058', '#8c5c48')
    for side in (-1, 1):
        curve(l, x, y - 16 * k, x + side * w / 2, y, 9 * k, GD[1], 2); curve(l, x, y - 6 * k, x + side * w * .26, y + 2, 7 * k, GD[2], 1)
    l.rect(x - 2, y - 20 * k, 6, 22 * k, GD[1]); l.rect(x - 2, y - 20 * k, 2, 22 * k, GD[0]); l.ell(x + 1, y + 4 * k, 5 * k, 4 * k, GD[1]); l.ell(x, y + 3 * k, 2 * k, 2 * k, GD[0]); l.ell(x + 1, y - 20 * k, 5, 3, GD[2])
    xs = (-w / 2, -w * .26, w * .26, w / 2)
    for u in xs:
        cx = x + u; yy = y if abs(u) > w * .3 else y + 2
        l.rect(cx - 3, yy - 1, 7, 2, GD[0]); l.rect(cx - 1, yy - 7 * k, 3, 6 * k, '#f8ecd8'); l.ell(cx, yy - 10 * k, 2, 3, '#ffb848'); l.rect(cx, yy - 11 * k, 1, 3, '#fff8d0'); l.poly([(cx - 1, yy + 3), (cx + 3, yy + 3), (cx + 1, yy + 8 * k)], '#c8d0ff')
    for u in (-w * .38, -w * .13, w * .13, w * .38): l.rect(x + u, y + 8 * k, 2, 3, '#e8ecff')
    l.light(x, y - 8 * k, w * .9, '#ffc070', .46, 4, w * .6)

def castle2():
    sky = Layer(); sky.sky([(0, '#0e0920'), (.6, '#1c1238'), (1, '#2c1c4c')], 0, 190, 1.0, 16)
    far = Layer()
    # the far wall with its tall moonlit window
    far.rect(164, 48, 152, 136, '#3c2c64'); grad(far, rectm(164, 48, 152, 136), ['#5c4888', '#4a3874', '#3a2c60', '#2c2050', '#201840'], .3 + np.abs(XX - 240) / 190 + np.clip((100 - YY) / 160, 0, 1) * .5, .2)
    def arch(x, y0, y1, w):
        k = np.clip((YY - y0) / (w * .85), 0, 1); return (np.abs(XX - x + .5) <= w / 2 * np.sqrt(np.clip(1 - (1 - k) ** 1.9, 0, 1))) & (YY >= y0) & (YY < y1)
    far.mask(arch(240, 58, 170, 74), '#8c74b8'); far.mask(arch(240, 62, 170, 66), '#281c50'); w_ = arch(240, 65, 168, 60)
    grad(far, w_, ['#e8d8ff', '#c0a0f8', '#9c7ce8', '#785cc8', '#54409c'], (YY - 60) / 130 + .08, .5)
    far.ell(252, 96, 13, 13, '#fffaf0'); far.ell(248, 93, 3, 3, '#e8d8f8'); far.ell(256, 101, 2, 2, '#e8d8f8'); far.mask(w_ & far.ellmask(232, 114, 34, 4), '#b494f0'); far.mask(w_ & far.ellmask(262, 122, 26, 3), '#a484e4')
    for x in (225, 240, 255): far.mask(w_ & (XX >= x - 1) & (XX < x + 1), '#281c50')
    for y in (106, 138): far.mask(w_ & (YY >= y) & (YY < y + 2), '#281c50')
    for x in (184, 296):
        far.mask(arch(x, 80, 150, 24), '#8c74b8'); far.mask(arch(x, 83, 150, 18), '#281c50'); m2 = arch(x, 85, 148, 14); grad(far, m2, ['#c0a0f8', '#9c7ce8', '#785cc8'], (YY - 85) / 70, .5); far.mask(m2 & (XX == x), '#281c50')
    far.rect(164, 170, 152, 14, '#2c2050'); far.rect(164, 170, 152, 2, '#7c64a8')
    far.light(240, 112, 92, '#a080ff', .3, 4)
    mid = Layer()
    # side walls running towards the far wall
    for side, cols in ((-1, ['#6c5494', '#54407c', '#423064', '#30204c']), (1, ['#4c386c', '#3c2c5c', '#2e204a', '#201638'])):
        wall_ = mid.polymask(quad(side, -.06, 1, -.1, 1.02)); grad(mid, wall_, cols, .2 + np.clip((240 - np.abs(XX - 240)) / 200, 0, 1) * .5 + noise2(side + 5, W, H, 20, 26) * .14, .2)
        for h in (.12, .9): mid.poly(quad(side, -.06, 1, h, h + .025), '#8c70b4' if side < 0 else '#64508c')
        mid.poly(quad(side, -.06, 1, -.1, .1), '#2c1c48'); mid.poly(quad(side, -.06, 1, .095, .11), '#9c80bc' if side < 0 else '#6c5890')
        for d in (0, .27, .63, .99):   # half columns between the mirrors
            mid.poly(quad(side, d - .03, d + .025, 0, 1.02), '#7a62a4' if side < 0 else '#54407a'); mid.poly(quad(side, d - .03 if side < 0 else d, d - .012 if side < 0 else d + .025, 0, 1.02), '#a48cd0' if side < 0 else '#382a58'); mid.poly(quad(side, d - .038, d + .033, .85, .878), '#c09870'); mid.poly(quad(side, d - .033, d + .028, .878, .9), '#8c6c68'); mid.poly(quad(side, d - .036, d + .031, .1, .14), '#8c70b4' if side < 0 else '#64508c')
        mirror(mid, side, .07, .21, 3 + side); mirror(mid, side, .36, .56, 8 + side); mirror(mid, side, .72, .9, 13 + side)
    # beams of the ceiling
    for d in (.2, .55, .88):
        a, b = side_pt(-1, d, 1.0), side_pt(1, d, 1.0); mid.rect(a[0], a[1] - 9 + d * 5, b[0] - a[0], 8 - d * 4, '#1c1234'); mid.rect(a[0], a[1] - 2 + d * 2, b[0] - a[0], 1, '#6c5490')
    for side in (-1, 1):
        for d in (.27, .63):
            x, y = side_pt(side, d, .52); torch(mid, x - side * 3, y, 30 - d * 14, 1 - d * .4)
    chandelier(mid, 240, 50, 62, .9); chandelier(mid, 142, 46, 44, .75); chandelier(mid, 338, 46, 44, .75)
    near = Layer()
    # the checkered floor
    hz = VPY; floor = (YY >= 182) | ((YY >= hz) & near.polymask([(0, 244), (164, 182), (316, 182), (480, 244), (480, 270), (0, 270)]))
    floor = near.polymask([(-2, 244), (164, 182), (316, 182), (482, 244), (482, 272), (-2, 272)])
    d = 1.0 / np.maximum(YY - hz, 1); u = (XX - 240) * d; z = d
    cell = (np.floor(u / .5) + np.floor(z / .0024)).astype(int) % 2
    light_ = np.clip(1 - np.abs(XX - 240) / 250, 0, 1); v = np.clip(.75 - (YY - 182) / 60, 0, 1) * .3 + (1 - light_) * .35
    for k, cols in ((0, ['#a090c4', '#9280b8', '#806ea6', '#685890']), (1, ['#7a6aa2', '#6c5c94', '#5a4a7e', '#463868'])):
        grad(near, floor & (cell == k), cols, v, .2)
    ed = (cell != np.roll(cell, 1, 0)); near.tint(floor & ed, '#f0e0ff', .1)
    near.rect(164, 181, 152, 2, '#c8b0e8')
    # moonlight lies on the floor in a long pane
    pane = near.polymask([(212, 186), (268, 186), (312, 266), (168, 266)]); near.tint(pane, '#b8a0ff', .2)
    for y in (204, 236): near.tint(pane & (YY >= y) & (YY < y + 2 + (y > 220)), '#3c2c70', .25)
    near.tint(pane & (np.abs((XX - 240) * 50 / (YY - 160 + .1)) < 1.2), '#3c2c70', .25)
    for x in (140, 338): near.light(x, 196, 60, '#ffb060', .24, 4, 16)
    armour(near, 30, 232, 98, 1); armour(near, 450, 232, 98, -1); armour(near, 120, 197, 62, 1); armour(near, 360, 197, 62, -1)
    fg = Layer()
    # a fallen shard of mirror and heavy curtains at both edges
    for x, s_ in ((0, 1), (480, -1)):
        pts = [(x, -2), (x + s_ * 70, -2), (x + s_ * 52, 14), (x + s_ * 30, 30), (x + s_ * 20, 66), (x + s_ * 12, 104), (x + s_ * 6, 118), (x + s_ * 14, 150), (x + s_ * 18, 210), (x, 220)]
        m = fg.polymask(pts); fg.mask(m, '#3c1244')
        for o, c, ww in ((4, '#6c2464', 3), (14, '#2a0c34', 4), (24, '#541c58', 3), (38, '#2a0c34', 4), (52, '#541c58', 3)): fg.mask(m & (np.abs((XX - x) * s_ - o - np.sin(YY / 23.0) * 2) < ww / 2 + .5), c)
        stroke(fg, [(x - s_ * 2, 108), (x + s_ * 6, 118), (x + s_ * 13, 114)], [5, 5, 4], '#e0a860'); fg.line(x, 106, x + s_ * 12, 112, '#ffe0a0', 1); fg.rect(x + s_ * 7 - 1, 119, 3, 10, '#e0a860'); fg.ell(x + s_ * 7, 132, 3, 5, '#c89050')
    for pts in ([(52, 262), (70, 244), (78, 260)], [(78, 264), (90, 256), (88, 268)], [(404, 266), (428, 250), (424, 270)]):
        fg.poly(pts, '#8c90e0'); fg.line(*pts[0], *pts[1], '#f4f4ff', 1)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def pipe_organ(l, x, ybot, h, w):
    """a dark silver organ pipe with a pointed top"""
    cyl(l, x, ybot, w, h, ['#ecdcff', '#a890d0', '#7c64a8', '#54407c', '#34245a'], -1)
    l.poly([(x, ybot - h), (x + w / 2, ybot - h - w * .9), (x + w, ybot - h)], '#7c64a8'); l.poly([(x, ybot - h), (x + w / 2, ybot - h - w * .9), (x + w / 2, ybot - h)], '#b8a0e0')
    l.rect(x, ybot - h, w, 2, '#e0b060'); my = ybot - min(h - 8, 30); l.poly([(x + 1, my + 5), (x + w / 2, my), (x + w - 1, my + 5)], '#1c0c34'); l.rect(x + 1, my + 5, w - 2, 1, '#e0c8ff')

def spk(l, x, y, w, h, side):
    """a loudspeaker of the throne. x left, y bottom"""
    block(l, x, y, w, h, 6, ('#8c6ca8', '#3c2458', '#5c3c78' if side > 0 else '#24123c', '#b890d0'), side)
    cx, cy = x + w / 2, y - h / 2; r = min(w, h) * .38
    l.ell(cx, cy, r + 2, r + 2, '#e0b060'); l.ell(cx, cy, r + .5, r + .5, '#1c0c30'); l.ell(cx, cy, r * .72, r * .72, '#54347c'); l.ell(cx, cy, r * .34, r * .34, '#a888cc'); l.ell(cx - r * .1, cy - r * .12, r * .14, r * .14, '#f4e8ff')

def cage(l, x, y, c, seed, size=1.0):
    """a stolen song: a glowing orb in a hanging cage. (x, y): the middle of the orb"""
    w, h = int(15 * size), int(19 * size)
    for yy in range(-2, y - h - 8, 4): l.rect(x, yy, 2, 3, '#a890c8' if (yy // 4) % 2 else '#6c548c')
    l.light(x, y, 34 * size, c, .62, 5)
    m = l.ellmask(x, y, 7 * size, 7 * size); v = np.hypot(XX - x + 2 * size, YY - y + 2 * size) / (10 * size); grad(l, m, ['#ffffff', mix(c, '#ffffff', .6), c, mix(c, '#300860', .45)], v, .3)
    quaver(l, x - 1, y + 3 * size, mix(c, '#200448', .65), 1 if size <= 1 else 1, False)
    B = '#e0b060'; D = '#8c5c50'
    for u, col in ((-w * .8, B), (-w * .42, D), (w * .42, D), (w * .8, D)):
        pts = [(x + u * math.sin(math.pi * (.12 + .76 * t)) ** .6, y - h * .85 + h * 1.7 * t) for t in np.linspace(0, 1, 14)]
        for (a, b), (cc, d) in zip(pts, pts[1:]): l.line(a, b, cc, d, col, 1)
    l.rect(x - w * .5, y - h * .85 - 3, w + 1, 3, B); l.rect(x - w * .5, y - h * .85 - 3, w + 1, 1, '#ffe8a8'); l.rect(x - 2, y - h * .85 - 7, 5, 4, D)
    l.rect(x - w * .55, y + h * .8, w * 1.1 + 1, 3, B); l.rect(x - w * .55, y + h * .8, w * 1.1 + 1, 1, '#ffe8a8'); l.poly([(x - 3, y + h * .8 + 3), (x + 4, y + h * .8 + 3), (x, y + h * .8 + 9)], D)

def castle3():
    sky = Layer(); sky.sky([(0, '#08041c'), (.3, '#14103c'), (.6, '#2c2470'), (1, '#5c48a0')], 0, 150, 1.0, 20); sky.stars(17, 120, 130, ('#ffffff', '#c0b8ff', '#8078c8'))
    mx, my = 258, 58
    sky.light(mx, my, 70, '#a890ff', .55, 5); sky.ell(mx, my, 27, 27, '#f4ecff'); grad(sky, sky.ellmask(mx, my, 27, 27), ['#fffaff', '#e8dcff', '#c8b4f0'], .1 + ((XX - mx) + (YY - my)) / 80 + .3, .3)
    for x, y, r in ((250, 50, 6), (268, 68, 4), (247, 70, 3), (270, 48, 2)): sky.ell(x, y, r, r * .9, '#cdbcec'); sky.ell(x - 1, y - 1, r * .7, r * .6, '#dccff6')
    for cx, cy, w, h, sd in ((206, 92, 74, 11, 3), (292, 40, 54, 8, 8), (284, 100, 60, 9, 12)): sky.cloud(cx, cy, w, h, ['#8c70c0', '#64509c', '#46387c', '#342a64'], sd, -1)
    far = Layer()
    # the wall of the throne room with its huge round window, broken
    cx, cy, R = 240, 76, 66
    d = np.hypot(XX - cx, YY - cy); edge = R + 0 * XX
    hole = d <= edge
    wall_ = ~hole & (YY < 196)
    v = .34 + np.clip(np.abs(XX - 240) - 60, 0, 200) / 330 + noise2(9, W, H, 24, 18) * .1 + np.clip((60 - YY) / 200, 0, 1)
    grad(far, wall_, ['#54407c', '#46346c', '#38285c', '#2a1c4a', '#1e1238', '#160c2c'], v, .2)
    r = np.random.RandomState(6)
    for j, y in enumerate(range(0, 196, 13)):
        for x in range(-20 + (j % 2) * 16, W, 32):
            far.tint(wall_ & rectm(x, y, 31, 1), '#0c0420', .45); far.tint(wall_ & rectm(x, y + 1, 1, 12), '#0c0420', .45)
    ang = np.arctan2(YY - cy, XX - cx)
    far.mask((d > R) & (d <= R + 10), '#6c549c'); far.mask((d > R) & (d <= R + 10) & (XX + YY < cx + cy), '#4c3878'); far.mask((d > R + 7) & (d <= R + 10), '#34245c'); far.mask((d > R) & (d <= R + 2) & (XX + YY > cx + cy), '#d8c4ff')
    far.tint((d > R + 2) & (d < R + 10) & (((ang + math.pi) * 180 / math.pi) % 18 < 2), '#140830', .7)
    # tracery, with a hole smashed through the right half
    tr = Layer(); ST = '#241446'; LT = '#8c74c0'
    for i in range(12):
        a = i * math.pi / 6 + .08; tr.line(cx + math.cos(a) * 26, cy + math.sin(a) * 26, cx + math.cos(a) * R, cy + math.sin(a) * R, ST, 4); tr.line(cx + math.cos(a) * 26, cy + math.sin(a) * 26 - 1, cx + math.cos(a) * R, cy + math.sin(a) * R - 1, LT, 1)
    for rr in (26, 47): tr.mask((d > rr - 2) & (d <= rr + 2), ST); tr.mask((d > rr + 1) & (d <= rr + 2) & (XX + YY > cx + cy), LT)
    broken = tr.polymask([(232, 40), (248, 24), (262, 34), (280, 28), (290, 50), (306, 58), (288, 72), (298, 92), (270, 84), (260, 94), (250, 76), (230, 72), (240, 58)])
    tr.p[broken] = 0; far.over(tr)
    for pts in ([(232, 40), (222, 32), (214, 34)], [(298, 92), (302, 104), (296, 114)], [(250, 76), (240, 88), (228, 90)], [(290, 50), (302, 42)]):
        for (a, b), (c, e) in zip(pts, pts[1:]): far.line(a, b, c, e, '#e8dcff', 1)
    for x, y, s_ in ((306, 118, 5), (212, 128, 4), (290, 132, 3)): far.poly([(x, y - s_), (x + s_, y + s_ * .4), (x - s_ * .6, y + s_)], '#b0a0f0'); far.line(x, y - s_, x + s_, y + s_ * .4, '#ffffff')
    far.light(240, 80, 130, '#9078f0', .2, 4)
    mid = Layer()
    # pillars at the sides
    CO = ['#a088cc', '#7c64a8', '#604c8c', '#48386c', '#2c2048']
    for x, w_ in ((112, 20), (368, 20), (20, 30), (460, 30)):
        cyl(mid, x - w_ / 2, 197, w_, 197, CO, -1)
        for yy in (28, 186): cyl(mid, x - w_ / 2 - 4, yy + 8, w_ + 8, 8, CO, -1); mid.rect(x - w_ / 2 - 4, yy + 8, w_ + 8, 2, '#1c1034'); mid.rect(x - w_ / 2 - 4, yy, w_ + 8, 2, '#e0b060')
    for x in (66, 414): torn_banner(mid, x, 72, 30, 88, x, 1.3)
    # pipes fan out behind the seat
    for i, h in enumerate((74, 92, 110, 124)):
        pipe_organ(mid, 170 + i * 11, 180, h, 10); pipe_organ(mid, 300 - i * 11, 180, h, 10)
    # the high back of the throne
    mid.poly([(214, 176), (214, 106), (222, 96), (228, 100), (240, 82), (252, 100), (258, 96), (266, 106), (266, 176)], '#e0b060')
    mid.poly([(217, 176), (217, 108), (222, 101), (229, 105), (240, 88), (251, 105), (258, 101), (263, 108), (263, 176)], '#2c1248')
    mid.rect(222, 110, 36, 56, '#8c2464'); mid.rect(222, 110, 8, 56, '#b83c7c'); mid.rect(250, 110, 8, 56, '#5c1450'); mid.rect(222, 110, 36, 2, '#e0649c')
    for y in range(118, 148, 10):
        for x in range(228, 256, 10): mid.rect(x + (y // 10 % 2) * 4, y, 2, 2, '#5c1450'); mid.put(x + (y // 10 % 2) * 4, y - 1, '#f080b0')
    mid.ell(240, 100, 8, 8, '#e0b060'); mid.ell(240, 100, 6, 6, '#1c0830'); broken_note(mid, 238, 104, .55, '#ff90d8')
    # speakers: the arms and the shoulders
    spk(mid, 176, 180, 30, 30, -1); spk(mid, 274, 180, 30, 30, 1); spk(mid, 182, 150, 24, 24, -1); spk(mid, 274, 150, 24, 24, 1); spk(mid, 193, 126, 18, 18, -1); spk(mid, 269, 126, 18, 18, 1)
    # seat and arm rests
    mid.rect(212, 154, 56, 8, '#b83c7c'); mid.rect(212, 154, 56, 2, '#f080b0'); mid.rect(212, 162, 56, 18, '#3c1c58'); mid.rect(212, 162, 56, 2, '#e0b060')
    for x in (206, 266): mid.rect(x, 144, 8, 36, '#54347c'); mid.rect(x, 144, 2, 36, '#a888cc'); mid.rect(x - 2, 140, 12, 6, '#e0b060'); mid.rect(x - 2, 140, 12, 2, '#ffe8a8'); mid.ell(x + 4, 137, 4, 4, '#e0b060'); mid.ell(x + 3, 136, 1.6, 1.6, '#fff0c0')
    quaver(mid, 235, 175, '#e0b060', 1, True)
    # the steps up to the seat
    for i, (w_, y) in enumerate(((84, 186), (100, 192), (118, 198))):
        mid.rect(240 - w_, y - 6, w_ * 2, 6, '#46346c'); mid.rect(240 - w_, y - 6, w_ * 2, 2, '#b8a0e0'); mid.rect(240 - w_, y - 6, 3, 6, '#7c64a8'); mid.rect(240 + w_ - 14, y - 4, 14, 4, '#2c1c4c')
        cw = 26 + i * 4; mid.rect(240 - cw, y - 6, cw * 2, 6, '#8c1c54'); mid.rect(240 - cw, y - 6, cw * 2, 2, '#d8447c'); mid.rect(240 - cw, y - 6, 2, 6, '#e0b060'); mid.rect(238 + cw, y - 6, 2, 6, '#e0b060')
    cage(mid, 66 + 80, 62, '#50e8ff', 2); cage(mid, 334, 62, '#ff70c0', 3); cage(mid, 66, 44, '#ffd860', 4, 1.0); cage(mid, 414, 44, '#80ff9c', 5, 1.0); cage(mid, 96, 112, '#c080ff', 6, .8); cage(mid, 386, 106, '#50e8ff', 7, .8)
    near = Layer()
    F = ['#8c7cb4', '#74649c', '#5c4c84', '#48386c', '#342654', '#20163c']
    v = .3 + np.clip((YY - 220) / 50, 0, 1) * .44 + np.abs(XX - 240) / 800 + noise2(12, W, H, 70, 9) * .09; grad(near, rectm(0, 196, W, 74), F, v, .2)
    near.rect(0, 196, W, 1, '#c8b4ec')
    for y in (206, 219, 236, 257): near.rect(0, y, W, 1, F[4]); near.rect(0, y + 1, W, 1, F[1])
    vp, hz = 240, 150
    for i in range(-10, 11): near.line(vp + i * 36 + 18, 197, vp + (i * 36 + 18) * 2.6, 270, F[4])
    # the red carpet
    cm = near.polymask([(206, 196), (274, 196), (330, 272), (150, 272)])
    grad(near, cm, ['#b02c68', '#94205c', '#781850', '#5c1044'], .2 + np.clip((YY - 224) / 46, 0, 1) * .6 + np.abs(XX - 240) / 320, .3)
    for a, b, i_a, i_b in ((206, 150, 212, 164), (273, 329, 267, 315)): near.line(a, 196, b, 271, '#e0b060', 3); near.line(i_a, 196, i_b, 271, '#c87c80', 1)
    for x0, c in ((146, '#50e8ff'), (334, '#ff70c0'), (66, '#ffd860'), (414, '#80ff9c')):
        k = near.ellmask(x0, 224 if x0 in (146, 334) else 238, 34, 6); near.tint(k, c, .2); near.light(x0, 224 if x0 in (146, 334) else 238, 40, c, .16, 3, 10)
    for x in (130, 350):   # tall candle stands beside the steps
        shadow(near, x + 5, 198, 12, 2.5, '#100428', .6); near.rect(x - 1, 170, 3, 27, '#e0b060'); near.rect(x + 1, 170, 1, 27, '#8c5c50'); near.poly([(x - 8, 198), (x + 9, 198), (x + 3, 192), (x - 2, 192)], '#c89050'); near.rect(x - 9, 169, 19, 3, '#e0b060')
        for u, hh in ((-7, 8), (0, 13), (7, 8)): near.rect(x + u - 1, 169 - hh, 3, hh, '#f4e8d8'); near.ell(x + u, 165 - hh, 2, 3, '#ffa838'); near.rect(x + u, 164 - hh, 1, 3, '#fff6c0')
        near.light(x, 154, 30, '#ffb060', .5, 4)
    fg = Layer()
    for x, s_ in ((-8, 1), (488, -1)):
        spk(fg, x if s_ > 0 else x - 40, 272, 40, 44, s_); spk(fg, x + 4 if s_ > 0 else x - 34, 228, 28, 24, s_)
    fg.tint(fg.p[..., 3] > 0, '#10062c', .55)
    curve(fg, -4, 4, 96, -4, 18, '#140828', 3); curve(fg, 384, -4, 486, 8, 20, '#140828', 3)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'castle1': castle1, 'castle2': castle2, 'castle3': castle3}
META = {'castle1': dict(ambient='rain', glow='#e070d0'), 'castle2': dict(ambient='dust', glow='#c0a0ff'), 'castle3': dict(ambient='stars', glow='#b890ff')}
if __name__ == '__main__': run(ALL)
