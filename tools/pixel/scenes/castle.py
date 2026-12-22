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
    # two eyes of windows above a gate like a mouth
    for side in (-1, 1):
        ex = cx + side * 22; mid.poly([(ex - 9 * side - 0, 96), (ex + 9 * side, 92), (ex + 7 * side, 101), (ex - 6 * side, 102)], '#140c28'); mid.poly([(ex - 6 * side, 97), (ex + 7 * side, 94), (ex + 5 * side, 100), (ex - 5 * side, 100)], '#ff70c0'); mid.light(ex, 98, 17, '#ff50b0', .5, 3)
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

ALL = {'castle1': castle1}
META = {'castle1': dict(ambient='rain', glow='#e070d0')}
if __name__ == '__main__': run(ALL)
