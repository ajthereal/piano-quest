"""Coral Coast: 1 Sunset Beach, 2 Market Plaza (noon), 3 Coral Reef.   python3 tools/pixel/scenes/coast.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
from extra import *

def frond(l, x, y, ex, ey, lift, cols, seed, width=9):
    """one palm leaf from the crown (x, y) to its tip, arching up by `lift`, with leaflets hanging from the rib"""
    r = np.random.RandomState(seed); pts = bez([(x, y), ((x + ex) / 2, min(y, ey) - lift), (ex, ey)], 26)
    for i in range(1, 26):
        a, b = pts[i]; dx = pts[i + 1][0] - pts[i - 1][0]; dy = pts[i + 1][1] - pts[i - 1][1]; k = math.hypot(dx, dy) or 1; dx, dy = dx / k, dy / k
        w = width * math.sin(math.pi * (i + 2) / 30.0) * r.uniform(.85, 1.15)
        for s_ in (-1, 1):
            nx, ny = -dy * s_, dx * s_; tx, ty = a + nx * w * .7 + dx * w * .55, b + ny * w * .7 + dy * w * .55 + w * .5
            c = cols[1] if ny < 0 else cols[2]; l.line(a, b, tx, ty, c, 2); l.line(a, b - 1, a + (tx - a) * .6, b - 1 + (ty - b) * .6, cols[0] if ny < 0 else cols[1])
    stroke(l, pts, cols[3]); stroke(l, [(a, b - 1) for a, b in pts[:18]], cols[0])

def palm(l, base, spine, cols, seed, reach=46):
    TK = ['#f0b878', '#b87850', '#80483c', '#502c34', '#30182a']; x, y = base
    shadow(l, x - 6, y + 1, 24, 4, '#4a2450', .55)
    pts = bez(spine, 40); trunk(l, sorted([(a, b, 12 - 6 * i / 40.0) for i, (a, b) in enumerate(pts)], key=lambda p: p[1]), TK, 1, seed, .3)
    for i in range(1, 40, 3):
        a, b = pts[i]; w = 12 - 6 * i / 40.0; l.line(a - w / 2, b, a + w / 2, b + 1, TK[3]); l.line(a - w / 2, b - 1, a + w / 2, b, TK[0])
    cx, cy = spine[-1]
    for k, (dx, dy, lift) in enumerate(((-1.0, .28, 20), (-.82, -.34, 16), (-.2, -.56, 10), (.46, -.48, 14), (.96, -.12, 20), (.9, .46, 24), (-.58, .6, 26))):
        frond(l, cx, cy, cx + dx * reach, cy + dy * reach, lift, cols, seed * 9 + k)
    for dx, dy in ((-4, 3), (4, 4), (0, 7)): l.ell(cx + dx, cy + dy, 4, 4, '#80483c'); l.ell(cx + dx + 1, cy + dy - 1, 2, 2, '#c88858')

def mountain(l, cx, base, hw, h, cols, seed, light=1, power=1.6):
    """a steep, round-shouldered green mountain with gullies running down it. cols: 5, light to dark"""
    yy, xx = grid(); n = noise1(seed, W, 22, 3); u = (np.arange(W) - cx) / hw
    top = base - h * np.clip(1 - np.abs(u) ** power, 0, 1) ** .85 - n * 4 * (np.abs(u) < 1)
    m = (yy >= top[None, :]) & (yy <= base) & (np.abs(xx - cx) < hw)
    d = yy - top[None, :]; flow = (xx - cx) / (18 + np.clip(yy - (base - h), 0, h) * .9) + noise2(seed + 1, W, H, 9, 22) * .14
    gully = np.sin(flow * 11); v = .5 - np.clip((xx - cx) / hw, -1, 1) * light * .34 - gully * .2 * light + d / h * .16
    l.shade(m, np.clip(v + noise2(seed + 2, W, H, 5, 4) * .12, 0, .999), cols)
    l.mask(m & (d < 2) & ((xx - cx) * light > -hw * .25), cols[0])

def surfboard(l, x, yb, h, lean, c, c2):
    pts = bez([(x, yb), (x - 11 + lean * .4, yb - h * .35), (x - 8 + lean * .9, yb - h * .85), (x + lean, yb - h)], 20) + bez([(x + lean, yb - h), (x + 8 + lean * .9, yb - h * .85), (x + 11 + lean * .4, yb - h * .35), (x + 3, yb)], 20)
    m = l.polymask(pts); l.mask(m, c); yy, xx = grid(); mid_ = x + lean * (yb - yy) / h
    l.mask(m & (xx < mid_ - 3), mix(c, '#3a1c50', .35)); l.mask(m & (np.abs(xx - mid_) < 1.5), c2); l.mask(m & (np.abs(yy - (yb - h * .62) - (xx - mid_) * .4) < 3), c2); stroke(l, pts[20:], mix(c, '#ffffff', .6))

def conga(l, x, yb, w, h, body, band='#f0c860'):
    shadow(l, x - 3, yb, w, 3, '#4a2450', .6)
    for y in range(int(yb - h), int(yb)):
        t = (y - (yb - h)) / h; hw = w / 2 * (.86 + .28 * math.sin(math.pi * min(1, t * 1.15)) - .25 * max(0, t - .5))
        l.rect(x - hw, y, hw * 2, 1, body[1]); l.rect(x + hw * .2, y, hw * .5, 1, body[0]); l.rect(x - hw, y, hw * .45, 1, body[2])
    l.rect(x - w * .48, yb - h + 3, w * .96, 2, band); l.rect(x - w * .44, yb - h * .3, w * .88, 2, band)
    l.ell(x, yb - h, w * .46, 3, body[2]); l.ell(x, yb - h - 1, w * .42, 2.5, '#fff0d8')
    for d in (-.3, .05, .34): l.line(x + d * w, yb - h + 2, x + d * w * 1.15, yb - h * .5, '#f8e8c0')

def coast1():
    L = 1
    yy, xx = grid(); HOR = 160
    sky = Layer(); sky.sky([(0, '#2f4c9c'), (.3, '#6468b4'), (.52, '#c67aa4'), (.72, '#f8957c'), (.88, '#ffbd68'), (1, '#ffeaa0')], 0, HOR, 1.0, 26)
    sx, sy = 222, 140; sky.sun(sx, sy, 19, '#fffad0', '#ffe080', 96, 5, .6)
    CL = ['#ffe0a0', '#ffa486', '#d4709c', '#96609c', '#705494']
    for x, y, w, h, k in ((66, 40, 100, 17, 3), (194, 62, 88, 9, 5), (320, 30, 120, 20, 9), (442, 66, 90, 12, 4), (240, 112, 120, 7, 6), (120, 94, 64, 7, 11), (384, 110, 70, 6, 12)): sky.cloud(x, y, w, h, CL, k, L if x < sx else -L)
    far = Layer(); G = ramp('#c8cc68', '#243c58', 5, '#4c8468'); air = '#e89aa0'
    mountain(far, 372, HOR + 1, 66, 62, fade(G, air, .5), 8, -1); mountain(far, 64, HOR + 1, 74, 54, fade(G, air, .5), 9)
    mountain(far, 434, HOR + 1, 72, 108, fade(G, air, .2), 3, -1); mountain(far, 26, HOR + 1, 66, 96, fade(G, air, .22), 4, 1); mountain(far, 108, HOR + 1, 46, 60, fade(G, air, .28), 5, 1)
    mountain(far, 318, HOR + 1, 34, 34, fade(G, air, .34), 6, -1)
    r = np.random.RandomState(5)
    for x in list(range(6, 150, 9)) + list(range(300, 476, 9)): far.clump(x + r.randint(-3, 4), HOR - 2, r.randint(5, 9), r.randint(3, 6), fade(G[1:], air, .22), x, L, 2)
    # ---- mid: the bay
    mid = Layer(); sea = (yy >= HOR) & (yy < 199)
    vgrad(mid, sea, ['#ffdc94', '#ec9c8c', '#8c88a8', '#3c90a8', '#2c7498', '#24587c'], HOR, 198, .5, .1, 15)
    r = np.random.RandomState(16)
    for i in range(340):
        y = HOR + 1 + int(r.rand() ** 1.2 * 34); d = (y - HOR) / 35; x = r.randint(-10, W); w = int(3 + d * 14 * r.uniform(.5, 1.2))
        mid.rect(x, y, w, 1, mix('#ffe8b4', '#6cd4c8', d) if r.rand() < .55 else mix('#c87890', '#1c4a70', d))
    for y in range(HOR, 196):
        d = y - HOR; half = 13 + d * 1.0
        for i in range(int(3 + half / 6)):
            x = int(sx + r.normal() * half * .45); w = r.randint(2, 5 + d // 4)
            if (y + i) % 3: mid.rect(x - w // 2, y, w, 1, '#fff6b0' if abs(x - sx) < half * .45 else '#ffbc6c')
    mid.rect(0, HOR, W, 1, '#f8b898'); mid.rect(sx - 22, HOR, 44, 1, '#fff8c8')
    for bx, by, s_ in ((134, 170, 1), (278, 168, .9)):   # little sailing boats
        mid.poly([(bx - 13 * s_, by), (bx + 14 * s_, by), (bx + 9 * s_, by + 4 * s_), (bx - 9 * s_, by + 4 * s_)], '#5a2c50'); mid.rect(bx - 13 * s_, by, 27 * s_, 1, '#ffc090'); mid.line(bx, by, bx, by - 24 * s_, '#4a2448')
        mid.poly([(bx + 2, by - 23 * s_), (bx + 14 * s_, by - 3), (bx + 2, by - 3)], '#ffe0c0'); mid.poly([(bx - 2, by - 18 * s_), (bx - 11 * s_, by - 3), (bx - 2, by - 3)], '#d8849c'); mid.rect(bx - 10 * s_, by + 6 * s_, 20 * s_, 1, '#704468')
    # a palm islet in the middle of the bay, and gulls heading home
    mid.ell(178, 172, 26, 4, '#4c3460'); mid.ell(176, 170, 19, 4, '#6c4c70'); mid.rect(156, 175, 44, 1, '#f8c8a0')
    for px, h, lean in ((172, 22, -6), (184, 16, 7)):
        stroke(mid, bez([(px, 169), (px - lean * .2, 169 - h * .6), (px + lean, 169 - h)], 10), '#4a2448', 2)
        for k, (dx, dy) in enumerate(((-11, 3), (-7, -5), (2, -7), (10, -3), (11, 5))): stroke(mid, bez([(px + lean, 169 - h), (px + lean + dx * .6, 169 - h + dy - 4), (px + lean + dx, 169 - h + dy)], 8), '#3c2c54', 2)
    for gx_, gy_, q_ in ((150, 92, 6), (166, 100, 4), (282, 80, 5), (297, 87, 3)):
        stroke(mid, bez([(gx_ - q_, gy_), (gx_ - q_ * .5, gy_ - q_ * .6), (gx_, gy_)], 6), '#4a2c5c'); stroke(mid, bez([(gx_, gy_), (gx_ + q_ * .5, gy_ - q_ * .6), (gx_ + q_, gy_)], 6), '#4a2c5c'); mid.rect(gx_ - 1, gy_, 3, 2, '#4a2c5c')
    # ---- near: sand, bar, drums, boards and palms
    near = Layer(); SA = ['#ffe6a8', '#f4bc80', '#d8946c', '#b47064', '#8c5460', '#603c56']
    edge = 196 + noise1(17, W, 70) * 2.4; m = yy >= edge[None, :]
    near.shade(m, np.clip(.17 + np.clip((yy - 222) / 52.0, 0, 1) * .5 + noise2(18, W, H, 64, 6) * .14, 0, .999), SA, .3)
    near.mask(m & (yy < edge[None, :] + 4), '#a86c6c'); near.mask((yy >= edge[None, :] - 2) & (yy < edge[None, :]), '#fff4e0'); near.mask((yy >= edge[None, :] - 5) & (yy < edge[None, :] - 3) & (noise2(19, W, H, 16, 3) > .05), '#d8e4d8')
    for i in range(420):
        y = 202 + int(r.rand() ** .9 * 66); x = r.randint(0, W); w = r.randint(2, 4 + (y - 196) // 10); c = 1 if y < 224 else 2
        near.rect(x, y, w, 1, SA[c + 1 + (y > 244)]); near.rect(x, y - 1, max(1, w - 1), 1, SA[c - 1 + (y > 244)])
    LF = ['#d8d858', '#6ca048', '#2c6448', '#1c3c40']
    palm(near, (22, 202), [(22, 202), (4, 150), (26, 108)], LF, 2, 52)
    palm(near, (446, 202), [(446, 202), (470, 140), (436, 82)], LF, 3, 56)
    palm(near, (478, 204), [(478, 204), (484, 170), (470, 134)], LF, 5, 34)
    # the straw-roofed bar
    WD = ['#f0b478', '#c07c4c', '#8c503c', '#5c3038', '#3a1c2e']
    bx = 96; shadow(near, bx - 8, 201, 66, 5, '#4a2450', .55)
    near.rect(bx - 40, 134, 80, 44, '#4c2438'); 
    for y in (150, 166): near.rect(bx - 38, y, 76, 2, WD[1])
    for i, x in enumerate(range(bx - 34, bx + 32, 8)):
        c = ['#60d0a8', '#ff9060', '#ffd060', '#ff6890', '#80b0ff'][i % 5]
        for y, k in ((150, i), (166, i + 2)): h = 7 + k * 3 % 5; near.rect(x, y - h, 5, h, c); near.rect(x + 1, y - h - 3, 2, 3, c); near.rect(x, y - h, 1, h, '#fff0d8')
    for x in (bx - 46, bx + 41):
        near.rect(x, 122, 6, 80, WD[2]); near.rect(x + 4, 122, 2, 80, WD[0]); near.rect(x, 122, 1, 80, WD[4]); [near.rect(x, y, 6, 1, WD[3]) for y in range(130, 200, 13)]
    near.rect(bx - 44, 172, 89, 29, WD[2])
    for x in range(bx - 44, bx + 44, 6): near.rect(x, 172, 4, 29, WD[1]); near.rect(x + 3, 172, 1, 29, WD[0]); near.rect(x + 4, 172, 2, 29, WD[3])
    near.rect(bx - 50, 168, 101, 6, WD[1]); near.rect(bx - 50, 168, 101, 2, WD[0]); near.rect(bx - 50, 174, 101, 2, WD[4])
    # the thatch: three shaggy tiers
    TH = ['#fff0a8', '#e8bc60', '#b8843c', '#805430', '#50302c']; q = np.random.RandomState(20)
    for y0, y1, w0, w1 in ((86, 108, 14, 46), (102, 122, 36, 60), (115, 134, 50, 72)):
        for x in range(bx - w1, bx + w1 + 1):
            u = (x - bx) / float(w1); top = y0 + max(0, abs(x - bx) - w0) / max(1.0, w1 - w0) * (y1 - y0) * .75; bot = y1 + q.randint(-2, 5)
            for y in range(int(top), int(bot)):
                k = (y - top) / max(1, bot - top); v = .42 - u * .3 + k * .34 + (.2 if (x * 7 + y // 5 * 3) % 9 < 2 else -.14 if (x * 5 + y // 4) % 11 == 0 else 0)
                near.put(x, y, TH[max(0, min(4, int(v * 5)))])
    near.rect(bx - 16, 84, 33, 5, WD[3]); near.rect(bx - 16, 84, 33, 1, WD[0])
    near.rect(bx - 22, 72, 45, 13, WD[2]); near.rect(bx - 22, 72, 45, 2, WD[0]); near.rect(bx - 22, 83, 45, 2, WD[4]); note(near, bx - 11, 74, '#fff6c0', 1); note(near, bx - 1, 76, '#8fe9ff', 1); note(near, bx + 10, 74, '#ff9ec0', 1)
    near.line(bx - 12, 85, bx - 12, 88, WD[4], 2); near.line(bx + 12, 85, bx + 12, 88, WD[4], 2)
    pts = [(bx - 66 + i * 4.4, 136 + math.sin(math.pi * (i % 15) / 15) * 9) for i in range(31)]; stroke(near, pts, '#3a1c2e')
    for i, (a, b) in enumerate(pts[2::3]):
        c = ['#ff6c8c', '#ffd050', '#58e0c0', '#90a8ff'][i % 4]; near.light(a, b + 5, 11, c, .55, 3); near.ell(a, b + 4, 3, 3.4, c); near.rect(a - 1, b + 1, 3, 1, '#3a1c2e'); near.put(a + 1, b + 3, '#fffff0')
    for x in (bx - 26, bx + 2, bx + 28):   # stools
        near.rect(x - 1, 188, 3, 15, WD[4]); near.ell(x, 187, 8, 2.5, WD[3]); near.ell(x, 185, 8, 2.5, WD[0]); near.rect(x - 5, 196, 11, 2, WD[3])
    # drums and surfboards
    BD = [('#ff8860', '#d04c4c', '#802c48'), ('#ffd060', '#d0903c', '#80482c')]
    conga(near, 320, 201, 24, 38, BD[0]); conga(near, 342, 199, 20, 30, BD[1])
    for x, h, lean, c, c2 in ((376, 74, -8, '#40c8c0', '#fff4d0'), (394, 82, 3, '#ff7c88', '#ffe080'), (413, 68, 10, '#ffd054', '#e8607c')):
        shadow(near, x - 4, 202, 12, 3, '#4a2450', .6); surfboard(near, x, 201, h, lean, c, c2); near.ell(x, 202, 9, 3, SA[2]); near.rect(x - 6, 200, 12, 1, SA[0])
    for x, y, h, s_ in ((60, 202, 9, 1), (162, 201, 7, 2), (298, 202, 8, 3), (432, 204, 11, 4), (12, 206, 12, 5)): near.tuft(x, y, h, LF, s_, 10)
    for x, y, s_ in ((150, 234, 4), (262, 246, 3), (352, 232, 3), (70, 250, 4), (208, 262, 3)):
        near.ell(x, y, s_, s_ * .7, '#ffd8c8'); near.rect(x - s_, y + 1, s_ * 2 + 1, 1, '#b86c80'); [near.line(x, y + s_ * .6, x + d, y - s_ * .6, '#e89898') for d in (-s_ + 1, 0, s_ - 1)]
    for x, y in ((300, 240), (122, 252)):
        for a in range(5): ang = a / 5 * 2 * math.pi - math.pi / 2; near.line(x, y, x + math.cos(ang) * 7, y + math.sin(ang) * 4.5, '#e8605c', 2)
        near.rect(x - 1, y - 1, 2, 2, '#ffc0a0')
    near.light(96, 196, 80, '#ffb060', .28, 4, 26); near.light(230, 206, 80, '#ffe090', .26, 4, 20)
    # ---- fg
    fg = Layer(); D = ['#5c7c48', '#2c5048', '#1c3440', '#122434']
    for k, (ex, ey, lift) in enumerate(((104, 20, 16), (90, 54, 34), (52, 80, 40), (16, 96, 20), (78, -6, 4))): frond(fg, -6, -4, ex, ey, lift, D, 30 + k, 13)
    for k, (ex, ey, lift) in enumerate(((380, 18, 16), (394, 52, 32), (434, 76, 36), (470, 90, 18), (408, -8, 4))): frond(fg, 486, -4, ex, ey, lift, D, 40 + k, 13)
    for side, x0 in ((1, -4), (-1, 484)):
        for k, (dx, ey, lift) in enumerate(((56, 252, 30), (34, 228, 16), (64, 272, 22))): frond(fg, x0, 278, x0 + side * dx, ey, lift, D, 50 + k + side, 11)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def house(l, x, yb, w, h, wall, roof, seed, shutter='#3c8c90', balcony=True, awn=None):
    """a painted town house, sun from the upper left"""
    r = np.random.RandomState(seed); lit, face, sh = wall
    l.rect(x, yb - h, w, h, face); l.rect(x, yb - h, 3, h, lit); l.rect(x + w - 4, yb - h, 4, h, sh)
    for i in range(int(w * h / 90)): a, b = r.randint(x + 3, x + w - 9), r.randint(yb - h + 6, yb - 4); l.rect(a, b, r.randint(3, 7), 1, mix(face, lit if i % 2 else sh, .5))
    # tiled roof with its eave shadow
    l.poly([(x - 4, yb - h), (x + w + 4, yb - h), (x + w - 3, yb - h - 10), (x + 3, yb - h - 10)], roof[1]); l.rect(x + 3, yb - h - 11, w - 6, 2, roof[0])
    for a in range(x - 2, x + w + 2, 5): l.line(a, yb - h - 1, a + (3 if a < x + w / 2 else -1), yb - h - 9, roof[2]); l.rect(a, yb - h - 1, 3, 2, roof[0])
    l.rect(x, yb - h + 1, w, 3, sh)
    n = max(2, w // 22); floors = max(1, int((h - 34) // 26))
    for f in range(floors):
        wy = yb - h + 11 + f * 26
        for i in range(n):
            wx = x + int((i + .5) * w / n) - 4
            l.rect(wx - 1, wy - 1, 11, 16, '#fff4d8'); l.rect(wx, wy, 9, 14, '#38486c'); l.rect(wx, wy, 9, 3, '#24304c'); l.line(wx + 1, wy + 11, wx + 7, wy + 4, '#7ca8c8'); l.rect(wx + 4, wy, 1, 14, '#fff4d8')
            for a in (wx - 5, wx + 10): l.rect(a, wy - 1, 4, 16, shutter); l.rect(a, wy - 1, 1, 16, mix(shutter, '#ffffff', .35)); [l.rect(a + 1, b, 3, 1, mix(shutter, '#101830', .35)) for b in range(wy + 2, wy + 14, 3)]
            l.rect(wx - 2, wy + 15, 13, 2, lit); l.rect(wx - 1, wy + 17, 13, 1, sh)
            if balcony and f == 0:
                l.rect(wx - 7, wy + 16, 23, 3, '#fff0d0'); l.rect(wx - 6, wy + 19, 23, 2, sh); l.rect(wx - 7, wy + 9, 23, 1, '#4c3450'); [l.rect(a, wy + 10, 1, 6, '#4c3450') for a in range(wx - 7, wx + 17, 3)]
                for a in (wx - 6, wx + 11): l.rect(a, wy + 7, 5, 3, '#4c8848'); l.rect(a + 1, wy + 6, 2, 2, '#ff5c70'); l.put(a + 3, wy + 7, '#ffb0c0')
            elif r.rand() < .7: l.rect(wx - 2, wy + 13, 13, 4, '#a85040'); [l.rect(wx - 1 + k * 3, wy + 11, 2, 2, ['#ff6078', '#ffd050', '#ff90c0', '#60a850'][r.randint(4)]) for k in range(4)]
    # ground floor: an arched door and a shop window
    dx = x + (6 if seed % 2 else w - 19)
    l.ell(dx + 6, yb - 17, 8, 8, '#fff0d0'); l.rect(dx - 2, yb - 17, 17, 17, '#fff0d0'); l.ell(dx + 6, yb - 17, 6, 6, '#6c3c44'); l.rect(dx, yb - 17, 13, 17, '#8c5048'); l.rect(dx + 6, yb - 22, 1, 22, '#5c2c3c'); l.rect(dx + 9, yb - 10, 2, 2, '#ffd860')
    sx_ = x + (w - 24 if seed % 2 else 5); sw = min(19, w - 28)
    if sw > 8:
        l.rect(sx_ - 1, yb - 21, sw + 2, 17, '#fff0d0'); l.rect(sx_, yb - 20, sw, 15, '#4c6488'); l.rect(sx_, yb - 20, sw, 4, '#38486c'); [l.rect(sx_ + 2 + k * 6, yb - 11, 4, 6, ['#ffb850', '#e86878', '#70c0a0'][k % 3]) for k in range(max(1, sw // 6))]
        if awn:
            for a in range(sx_ - 4, sx_ + sw + 4, 4): c = awn if (a // 4) % 2 else '#fff4e0'; l.rect(a, yb - 27, 4, 7, c); l.rect(a + 1, yb - 20, 2, 2, c)
            l.rect(sx_ - 4, yb - 27, sw + 8, 1, '#ffffff'); l.rect(sx_ - 3, yb - 18, sw + 6, 2, mix(wall[2], '#2c1c40', .4))

def stall(l, x, yb, c, goods, seed):
    """a fruit stall with a striped awning"""
    r = np.random.RandomState(seed); WD = ['#f0b870', '#b87844', '#80483c', '#543040']
    shadow(l, x + 4, yb + 1, 38, 5, '#806070', .55)
    for a in (x - 28, x + 26): l.rect(a, yb - 52, 3, 52, WD[2]); l.rect(a, yb - 52, 1, 52, WD[0])
    l.rect(x - 30, yb - 20, 61, 20, WD[1]); l.rect(x - 30, yb - 20, 61, 2, WD[0]); [l.rect(a, yb - 18, 1, 18, WD[2]) for a in range(x - 22, x + 30, 10)]; l.rect(x - 30, yb - 3, 61, 3, WD[2])
    for i, col in enumerate(goods):
        cx_ = x - 19 + i * 19; l.poly([(cx_ - 9, yb - 20), (cx_ + 9, yb - 20), (cx_ + 8, yb - 27), (cx_ - 8, yb - 27)], WD[2]); l.rect(cx_ - 9, yb - 27, 18, 1, WD[0])
        for row, n in ((0, 4), (1, 3), (2, 2)):
            for k in range(n): a = cx_ - (n - 1) * 2 + k * 4; b = yb - 27 - row * 3; l.ell(a, b, 2.2, 2.2, col[1]); l.put(a - 1, b - 1, col[0]); l.put(a + 1, b + 1, col[2])
    l.poly([(x - 36, yb - 50), (x + 36, yb - 50), (x + 28, yb - 66), (x - 28, yb - 66)], '#fff4e0')
    for k in range(-4, 4):
        if k % 2 == 0: l.poly([(x + k * 9, yb - 50), (x + k * 9 + 9, yb - 50), (x + (k + 1) * 7, yb - 66), (x + k * 7, yb - 66)], c)
    for k in range(-4, 4): col = c if k % 2 == 0 else '#fff4e0'; l.ell(x + k * 9 + 4.5, yb - 50, 4.5, 4, col); l.rect(x + k * 9, yb - 52, 9, 2, col)
    l.rect(x - 28, yb - 67, 57, 2, mix(c, '#ffffff', .4)); l.rect(x - 35, yb - 46, 71, 2, mix(c, '#3c2048', .55)) if False else None
    note(l, x, yb - 14, '#fff0d0')

def coast2():
    L = -1   # high sun, a little to the left
    yy, xx = grid()
    sky = Layer(); sky.sky([(0, '#2c74d0'), (.3, '#4c9ce4'), (.55, '#88cbf0'), (.72, '#c4ecf4'), (1, '#f4f4dc')], 0, 176, 1.0, 24); sky.sun(52, 34, 11, '#fffff0', '#fff8c0', 70, 4, .45)
    C = ['#ffffff', '#f0f8ff', '#cce4fa', '#a4c8f0', '#88acdc']
    for x, y, w, h, k in ((128, 52, 96, 28, 3), (336, 34, 110, 26, 9), (440, 84, 70, 20, 4), (20, 100, 80, 22, 6)): sky.cloud(x, y, w, h, C, k, L)
    # ---- far: the hill town behind the square
    far = Layer(); air = '#b8dcee'
    far.hill(132, 14, 110, 6, fade(ramp('#b8d870', '#3c7860', 5, '#70a868'), air, .42), L, .3)
    r = np.random.RandomState(7)
    for i in range(70):
        x = r.randint(-5, W); y = r.randint(132, 178); w = r.randint(11, 22); h = r.randint(10, 20); c = ['#f8e4c4', '#f4c4ac', '#fff0d8', '#e8d0e0', '#f8d890'][r.randint(5)]
        far.rect(x, y - h, w, h + 14, mix(c, air, .34)); far.rect(x + w - 3, y - h, 3, h + 14, mix(mix(c, '#806090', .3), air, .34)); far.poly([(x - 2, y - h), (x + w + 2, y - h), (x + w - 2, y - h - 6), (x + 2, y - h - 6)], mix(['#d8684c', '#c85850', '#e08850'][r.randint(3)], air, .34))
        for a in range(x + 2, x + w - 3, 5): far.rect(a, y - h + 3, 2, 3, mix('#506088', air, .35))
        if i % 9 == 0: far.clump(x + w + 3, y - 4, 6, 9, fade(ramp('#90c060', '#24584c', 4), air, .3), i, L, 2)
    # ---- mid: the church tower, the painted houses, the flags
    mid = Layer()
    tx = 258; S = ['#fff4dc', '#ecd6b8', '#c4a8a8', '#8c7490']; RT = ['#ffa070', '#dc6448', '#a03c48']
    mid.rect(tx - 21, 62, 43, 134, S[1]); mid.rect(tx - 21, 62, 6, 134, S[0]); mid.rect(tx + 14, 62, 8, 134, S[2])
    for y in range(70, 190, 7):
        for x in range(tx - 14 + (y % 2) * 5, tx + 12, 11): mid.rect(x, y, 5, 1, S[2])
    for y in (62, 102, 148): mid.rect(tx - 25, y, 51, 5, S[0]); mid.rect(tx - 25, y + 5, 51, 2, S[3])
    mid.rect(tx - 12, 74, 25, 26, S[3]); mid.ell(tx, 76, 12, 10, S[3]); mid.rect(tx - 9, 78, 19, 22, '#3c2c50'); mid.ell(tx, 78, 9, 8, '#3c2c50')
    mid.poly([(tx - 7, 92), (tx - 5, 82), (tx - 1, 78), (tx + 2, 78), (tx + 6, 82), (tx + 8, 92)], '#d8a040'); mid.rect(tx - 8, 91, 17, 3, '#ffd870'); mid.rect(tx - 4, 82, 2, 9, '#fff0a8'); mid.ell(tx, 95, 2, 2, '#7a5030'); mid.rect(tx - 9, 78, 19, 2, '#7a5030')
    mid.ell(tx, 125, 14, 14, S[3]); mid.ell(tx, 125, 12, 12, '#d8a040'); mid.ell(tx, 125, 10, 10, '#fffdf0'); mid.line(tx, 125, tx, 117, '#3c2c50'); mid.line(tx, 125, tx + 6, 128, '#3c2c50', 2); [mid.rect(tx + math.cos(a) * 8, 125 + math.sin(a) * 8, 1, 1, '#8c7490') for a in np.linspace(0, 6.28, 9)]
    mid.poly([(tx - 25, 62), (tx, 26), (tx + 26, 62)], RT[1]); mid.poly([(tx - 25, 62), (tx, 26), (tx - 5, 62)], RT[0]); mid.poly([(tx + 9, 62), (tx, 26), (tx + 26, 62)], RT[2])
    for y in range(36, 62, 6): k = (y - 26) / 36.0; mid.rect(tx - 25 * k + 2, y, 50 * k - 3, 1, RT[2])
    mid.line(tx, 26, tx, 14, '#c89030', 2); mid.ell(tx, 24, 3, 3, '#ffd860'); note(mid, tx + 1, 10, '#e8b040', 1)
    wall = lambda a, b, c: (a, b, c)
    house(mid, -10, 194, 62, 116, ('#ffd8b0', '#f4a080', '#c06870'), ('#f08860', '#d06048', '#9c3c48'), 1, '#3c8c90', True, '#3c90c0')
    house(mid, 56, 194, 56, 92, ('#fff0b0', '#f8cc68', '#cc8c54'), ('#e87858', '#c45448', '#903848'), 2, '#4c78b0', True, '#e05860')
    house(mid, 116, 194, 58, 106, ('#c8f0e4', '#88cfc4', '#5c94a0'), ('#f09868', '#d06850', '#984048'), 3, '#f08c5c', True, '#e0a030')
    house(mid, 178, 194, 52, 76, ('#ffd8e0', '#f0a0b4', '#b86c94'), ('#d87858', '#b05048', '#803848'), 4, '#6c5c98', False, '#50a070')
    house(mid, 288, 194, 54, 84, ('#d4e0ff', '#a0b4ec', '#7078b4'), ('#f08860', '#d06048', '#9c3c48'), 5, '#e06c78', False, '#d86090')
    house(mid, 348, 194, 62, 112, ('#fff4d8', '#f0dcb0', '#bc9c8c'), ('#e87858', '#c45448', '#903848'), 6, '#5c9c68', True, '#8c60c0')
    house(mid, 416, 194, 68, 96, ('#ffc8b0', '#e88070', '#ac5468'), ('#f09868', '#d06850', '#984048'), 7, '#3c8c90', True, '#3c90c0')
    mid.rect(0, 193, W, 6, '#c4a8a0'); mid.rect(0, 193, W, 1, '#fff0d8')
    def flags(x0, y0, x1, y1, sag, off):
        pts = [(x0 + (x1 - x0) * i / 60, y0 + (y1 - y0) * i / 60 + math.sin(math.pi * i / 60) * sag) for i in range(61)]; stroke(mid, pts, '#6c4860')
        k = off; d = 0
        for (a, b), (c, e) in zip(pts, pts[1:]):
            d += math.hypot(c - a, e - b)
            if d > 11: d = 0; col = ['#f04c5c', '#ffc838', '#30b0a0', '#4c7ce0', '#ff88b0', '#fff8ec'][k % 6]; k += 1; mid.poly([(a - 3, b + 1), (a + 4, b + 1), (a + 1, b + 10)], col); mid.line(a + 2, b + 2, a + 1, b + 8, mix(col, '#3c2050', .3))
    flags(40, 80, 240, 66, 30, 0); flags(276, 66, 430, 84, 28, 2); flags(-8, 56, 130, 92, 20, 4); flags(352, 92, 490, 58, 20, 1)
    # ---- near: the paving, stalls, fountain and bandstand
    near = Layer(); PV = ['#fff0d0', '#f0d4ac', '#dcb894', '#c09a88', '#a07c7c', '#7c5c6c']
    m = yy >= 198
    near.shade(m, np.clip(.22 + np.clip((yy - 222) / 55.0, 0, 1) * .3 + noise2(71, W, H, 50, 8) * .09, 0, .999), PV, .25); near.rect(0, 198, W, 1, PV[4])
    q = np.random.RandomState(72)
    for j, y in enumerate((203, 210, 219, 230, 244, 261)):
        h = 6 + j * 3; calm = y < 222; near.rect(0, y + h - 1, W, 1, PV[2] if calm else PV[3])
        for x in range(-30 + (j % 2) * 16, W + 30, 30 + j * 9):
            sl = (x - 240) * h / 150.0; near.line(x, y, x + sl, y + h - 2, PV[2] if calm else PV[3]); near.rect(x + 3, y, 9 + j * 3, 1, PV[0])
            if q.rand() < .18: near.rect(x + 6, y + 2, 12 + j * 2, max(2, h - 5), PV[2] if calm else PV[3])
    # the bandstand
    bx = 372; shadow(near, bx + 4, 202, 48, 5, '#806070', .55)
    near.rect(bx - 36, 186, 73, 15, '#e8d0b0'); near.rect(bx - 40, 183, 81, 4, '#fff4dc'); near.rect(bx - 36, 198, 73, 3, '#a88888'); [near.rect(a, 188, 8, 9, '#c4a494') for a in range(bx - 30, bx + 30, 14)]
    for i, x in enumerate((bx - 33, bx - 12, bx + 9, bx + 30)): near.rect(x, 130, 4, 53, '#5c3c70'); near.rect(x, 130, 1, 53, '#a884b8')
    for x in range(bx - 33, bx + 32, 5): near.rect(x, 170, 1, 13, '#5c3c70')
    near.rect(bx - 34, 169, 68, 2, '#a884b8')
    near.poly([(bx - 46, 134), (bx + 47, 134), (bx + 27, 116), (bx + 8, 106), (bx - 7, 106), (bx - 26, 116)], '#30a098'); near.poly([(bx - 46, 134), (bx - 26, 116), (bx - 7, 106), (bx - 2, 106), (bx - 16, 134)], '#68d0b8'); near.poly([(bx + 16, 134), (bx + 3, 106), (bx + 8, 106), (bx + 27, 116), (bx + 47, 134)], '#207080')
    near.rect(bx - 47, 134, 95, 3, '#ffd860'); [near.ell(x, 137, 4, 3, '#ffd860') for x in range(bx - 42, bx + 45, 9)]; near.rect(bx, 98, 2, 9, '#c89030'); near.ell(bx + 1, 97, 3, 3, '#ffd860')
    near.ell(bx - 3, 168, 9, 9, '#c04858'); near.ell(bx - 3, 168, 6, 6, '#fff0d8'); note(near, bx - 3, 164, '#5c2c48'); near.rect(bx - 10, 177, 2, 6, '#5c3c70'); near.rect(bx + 3, 177, 2, 6, '#5c3c70')
    near.ell(bx + 17, 172, 4, 4, '#d89040'); near.line(bx + 17, 168, bx + 21, 152, '#80483c', 2); near.ell(bx + 17, 178, 6, 6, '#d89040'); near.ell(bx + 18, 176, 2, 2, '#80483c')
    stall(near, 46, 200, '#e8505c', [('#ffc0a0', '#f06040', '#a83040'), ('#fff0a0', '#ffc830', '#c88020'), ('#d8f890', '#80c040', '#408030')], 3)
    stall(near, 128, 199, '#3088c8', [('#ffd8a0', '#ff9830', '#c05c20'), ('#f0b0d8', '#a050a0', '#602c70'), ('#ffb0b0', '#e83c50', '#901c40')], 4)
    # the tiled fountain
    fx = 240; shadow(near, fx + 4, 203, 52, 5, '#806070', .55); T = ['#f0fcff', '#70d0d8', '#3090b0', '#245c88']
    near.rect(fx - 42, 184, 85, 17, T[2]); near.rect(fx - 42, 184, 16, 17, T[1]); near.rect(fx + 28, 184, 15, 17, T[3])
    for x in range(fx - 40, fx + 40, 9): near.rect(x, 188, 7, 9, '#fff4dc'); near.poly([(x + 3, 189), (x + 6, 192), (x + 3, 196), (x, 192)], '#e8a040' if (x // 9) % 2 else '#3070b0')
    near.rect(fx - 46, 180, 93, 5, '#fff4dc'); near.rect(fx - 46, 185, 93, 1, '#a88888'); near.rect(fx - 40, 180, 81, 2, T[1]); near.rect(fx - 44, 200, 89, 3, '#e8d0b0')
    near.rect(fx - 5, 150, 11, 30, '#ecd6b8'); near.rect(fx - 5, 150, 3, 30, '#fff4dc'); near.rect(fx + 3, 150, 3, 30, '#c4a8a8')
    near.poly([(fx - 22, 150), (fx + 23, 150), (fx + 12, 158), (fx - 11, 158)], '#e8d0b0'); near.rect(fx - 24, 147, 49, 4, '#fff4dc'); near.rect(fx - 20, 147, 41, 1, T[1])
    near.rect(fx - 2, 134, 5, 13, '#ecd6b8'); near.ell(fx, 134, 8, 3, '#fff4dc')
    for s_ in (-1, 1):
        a = bez([(fx, 131), (fx + s_ * 14, 120), (fx + s_ * 22, 146)], 16); stroke(near, a, T[1], 2); stroke(near, a[:11], T[0])
        b = bez([(fx + s_ * 23, 150), (fx + s_ * 33, 154), (fx + s_ * 34, 180)], 12); stroke(near, b, T[1], 2); stroke(near, b[::2], T[0])
        near.rect(fx + s_ * 34 - 4, 179, 9, 1, T[0])
    near.line(fx, 131, fx, 124, T[0], 2); [near.rect(fx + a, b, 1, 2, T[0]) for a, b in ((-4, 122), (5, 124), (-8, 126), (9, 122), (2, 119), (-27, 165), (29, 168))]
    for x, h, s_ in ((176, 20, 1), (304, 22, 2), (438, 26, 3), (470, 18, 4)):
        shadow(near, x + 3, 202, 12, 3, '#806070', .55); near.poly([(x - 8, 188), (x + 9, 188), (x + 6, 201), (x - 5, 201)], '#c86048'); near.rect(x - 9, 186, 19, 3, '#f09068'); near.rect(x + 3, 189, 3, 12, '#984048')
        near.clump(x, 186 - h * .5, 10, h * .55, ['#b8e060', '#78b848', '#3c8844', '#245c48'], s_, L, 2); [near.rect(x + a, 186 - h * .5 + b, 2, 2, c) for a, b, c in ((-5, -3, '#ff6078'), (4, -6, '#ffd050'), (1, 3, '#ff6078'), (-3, 5, '#fff0f0'))]
    r = np.random.RandomState(73)
    for i in range(70): x = r.randint(0, W); y = 226 + int(r.rand() * 42); near.rect(x, y, 2, 1, ['#f04c5c', '#ffc838', '#30b0a0', '#4c7ce0', '#ff88b0'][i % 5])
    # ---- fg
    fg = Layer(); G = ['#6ca448', '#3c7444', '#24503c', '#163430']
    for x0, s_ in ((0, 1), (479, -1)):
        x = x0 + s_ * 20; fg.poly([(x - 18, 240), (x + 20, 240), (x + 13, 272), (x - 11, 272)], '#8c4048'); fg.rect(x - 21, 236, 45, 6, '#b05850'); fg.rect(x - 21, 236, 45, 1, '#e08868'); fg.rect(x + 6, 242, 8, 28, '#6c2c44')
        fg.clump(x, 222, 24, 20, G, 8 + s_, L, 3); r = np.random.RandomState(20 + s_)
        for i in range(12): a, b = x + r.randint(-20, 20), r.randint(206, 232); fg.rect(a, b, 4, 3, '#e83c60'); fg.rect(a + 1, b - 1, 2, 2, '#ff90a0')
    for x0, s_ in ((0, 1), (479, -1)):
        r = np.random.RandomState(40 + s_)   # a flowering vine over each corner
        stroke(fg, bez([(x0, 30), (x0 + s_ * 30, 30), (x0 + s_ * 80, -4)], 20), G[2], 3)
        for i, (a_, b_, rx, ry) in enumerate(((6, 6, 30, 18), (40, -2, 28, 14), (68, -4, 18, 10), (2, 32, 18, 16), (28, 20, 16, 11))): fg.clump(x0 + s_ * a_, b_, rx, ry, G, 60 + i + s_, L, 3)
        for i in range(22):
            u = r.rand(); a_, b_ = int(x0 + s_ * u * 70), int(r.rand() * (1 - u) * 40 + 2); c = ['#d83c98', '#f060b0'][i % 2]; fg.rect(a_, b_, 4, 3, c); fg.rect(a_ + 1, b_ - 1, 2, 2, '#ffa0d8'); fg.put(a_ + 1, b_ + 1, '#fff0c0')
        for a_, ln in ((14, 30), (44, 16)): x = x0 + s_ * a_; fg.line(x, 20, x, 20 + ln, G[2]); [fg.rect(x - 2 + (k % 2) * 3, 24 + k * 6, 3, 3, G[1]) for k in range(ln // 6)]; fg.rect(x - 2, 20 + ln, 4, 4, '#d83c98')
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def coral(l, x, y, ln, ang, cols, seed, t=5, depth=0):
    """a branching coral growing up from (x, y). cols: light, mid, dark"""
    r = np.random.RandomState(seed); ex, ey = x + math.sin(ang) * ln, y - math.cos(ang) * ln
    l.line(x, y, ex, ey, cols[1], t); l.line(x + t * .3, y, ex + t * .3, ey, cols[2], max(1, t // 3)); l.line(x - t * .3, y, ex - t * .3, ey, cols[0], max(1, t // 3))
    if depth >= 2 or ln < 6: l.ell(ex, ey, t * .55 + .6, t * .55 + .6, cols[1]); l.rect(ex - 1, ey - 1, 2, 2, cols[0]); return
    for i, a in enumerate((-.62, .6, 0) if depth == 0 else (-.5, .52)):
        k = 1.0 if a else .55; bx, by = x + (ex - x) * k, y + (ey - y) * k
        coral(l, bx, by, ln * r.uniform(.62, .8), ang * .5 + a + r.uniform(-.15, .15), cols, seed * 3 + i + 1, max(2, t - 1), depth + 1)

def brain(l, x, y, rx, ry, cols, seed):
    yy, xx = grid(); m = l.ellmask(x, y, rx, ry) & (yy <= y)
    v = .5 + (xx - x) / rx * .32 + (yy - (y - ry)) / ry * .4 - .2; l.shade(m, np.clip(v, 0, .999), cols)
    w = np.sin(xx / 2.3 + noise2(seed, W, H, 7, 5) * 5) + np.sin(yy / 2.1 + noise2(seed + 1, W, H, 6, 6) * 5); l.shade(m & (np.abs(w) < .42), np.clip(v + .28, 0, .999), cols)

def tubes(l, x, y, cols, seed, s=1.0):
    r = np.random.RandomState(seed)
    for dx, h in ((-11, 20), (10, 16), (-3, 34), (4, 25), (-7, 11)):
        h *= s * r.uniform(.85, 1.1); w = max(5, int(7 * s)); a = x + dx * s
        l.rect(a - w / 2, y - h, w, h, cols[1]); l.rect(a - w / 2, y - h, 2, h, cols[0]); l.rect(a + w / 2 - 2, y - h, 2, h, cols[2]); l.ell(a, y - h, w / 2 + .5, 2, cols[0]); l.ell(a, y - h, w / 2 - 1.5, 1, cols[3])

def harpfan(l, x, y, h, cols, seed, flip=1):
    """a sea fan grown in the shape of a harp: pillar, curved neck, soundboard and strings of weed"""
    f = flip; a = (x - 16 * f, y - 6); top = (x - 19 * f, y - h); tip = (x + 22 * f, y - h * .84)
    neck = bez([top, (x - 2 * f, y - h - 10), (x + 6 * f, y - h * .7), tip], 30); board = bez([a, (x + 14 * f, y - h * .34), tip], 30)
    for i in range(2, 29, 4):
        px, py = neck[i]
        lo = min(board, key=lambda p: abs(p[0] - px))
        if lo[1] > py: l.line(px, py, px, lo[1], cols[0])
    for i, k in enumerate((.3, .55, .8)): l.line(a[0], y - h * k, a[0] + 30 * f * (1 - k), y - h * k - 8, cols[2])
    stroke(l, [a, top], cols[2], 5); stroke(l, [(a[0] - 1, a[1]), (top[0] - 1, top[1])], cols[1], 2)
    stroke(l, neck, cols[2], 4); stroke(l, [(p, q - 1) for p, q in neck], cols[1], 2); stroke(l, board, cols[2], 6); stroke(l, [(p - f, q - 2) for p, q in board], cols[1], 2)
    l.ell(top[0], top[1], 4, 4, cols[1]); l.ell(top[0] - 1, top[1] - 1, 2, 2, cols[0])
    l.line(a[0], a[1], x - 8 * f, y + 3, cols[2], 5); l.line(a[0], a[1], x - 23 * f, y + 3, cols[2], 3)

def fish(l, x, y, s, face, c, c2=None):
    f = face; l.ell(x, y, 3 * s, 1.7 * s, c); l.poly([(x - 2.4 * s * f, y), (x - 4.8 * s * f, y - 2 * s), (x - 4.8 * s * f, y + 2 * s)], c)
    if s >= 2: l.rect(x - .4 * s, y - 1.6 * s, max(1, s * .6), 3.2 * s, c2 or c); l.put(x + 1.8 * s * f, y - .4 * s, '#101830'); l.rect(x - s, y - 2 * s, 2 * s, 1, c)

def coast3():
    L = -1   # light from the surface, a little to the left
    yy, xx = grid()
    sky = Layer(); sky.sky([(0, '#9ff4e4'), (.1, '#58d4dc'), (.3, '#2c9ccc'), (.52, '#1c68ac'), (.72, '#184488'), (1, '#172c64')], 0, H, 1.0, 30)
    w = np.sin(xx / 9.0 + noise2(2, W, H, 34, 8) * 5 + yy / 3.0) + np.sin(xx / 13.0 - noise2(3, W, H, 30, 9) * 5 - yy / 4.0)
    sky.mask((yy < 30) & (w > 1.25 + yy / 40.0), '#c8fff0'); sky.mask((yy < 14) & (w > .7 + yy / 14.0) & (w <= 1.25 + yy / 40.0), '#9cf0e4')
    sky.light(150, -30, 190, '#c0fff0', .6, 7, 150); sky.rays(150, -90, '#c8fff0', 8, 10, 1.25, 380, math.pi * .5, .42)
    # ---- far: blue reef shapes and shoals
    far = Layer()
    def reef(base, amp, scale, seed, col, rim):
        top = base - crag1(seed, W, scale, 4) * amp - np.abs(noise1(seed + 1, W, 7)) * 7; m = yy >= top[None, :]; far.mask(m, col); far.mask(m & (yy < top[None, :] + 2), rim)
    reef(168, 78, 96, 41, '#1f6098', '#2c7cac')
    for x, h in ((24, 44), (44, 30), (330, 36), (452, 50)): far.ell(x, 150 - h, 6, 8, '#1f6098'); far.line(x, 150 - h, x, 170, '#1f6098', 4)
    reef(184, 42, 52, 43, '#1c4c84', '#2a6898')
    r = np.random.RandomState(44)
    for cx_, cy_, n, face, c in ((90, 74, 30, 1, '#1c588c'), (356, 56, 40, -1, '#1f6498'), (268, 116, 18, 1, '#24609c'), (434, 108, 14, -1, '#2c74a8')):
        for i in range(n):
            x = int(cx_ + r.normal() * 22); y = int(cy_ + r.normal() * 9 + (x - cx_) * .12 * face)
            if i % 3 == 0: fish(far, x, y, 1.5, face, c); far.rect(x - 2, y - 2, 4, 1, '#58accc')
            else: far.rect(x - 2, y, 4, 1 + i % 2, c); far.put(x - 3 * face, y - 1, c); far.put(x - 3 * face, y + 1, c); far.put(x + face, y - 1, '#4ca0c4')
    # ---- mid: the sunken ship and its drum, the harp fans
    mid = Layer(); HL = ['#8cc0b0', '#5c8c90', '#3f6478', '#2c4664', '#1e2e4c', '#141f3a']
    def deck(x): return 138 + (x - 268) * .16 - (max(0, x - 330) / 56.0) ** 2 * 28 - (max(0, 210 - x) / 40.0) ** 2 * 16
    # masts and torn sail first, behind the hull
    mid.line(244, 140, 228, 42, HL[4], 5); mid.line(243, 140, 227, 42, HL[2], 1); mid.line(196, 72, 268, 60, HL[4], 3); mid.line(196, 71, 268, 59, HL[2])
    sail = mid.polymask([(202, 72), (262, 62), (266, 96), (254, 90), (250, 110), (238, 96), (226, 118), (222, 100), (208, 108), (206, 90)]); mid.shade(sail, np.clip(.4 + (xx - 200) / 130.0 + np.sin(xx / 5.0) * .14, 0, .999), ['#b8e0d0', '#84b8bc', '#5c8ca4', '#40688c'])
    for a, b, q in ((222, 84, 4), (246, 76, 5), (236, 92, 3)): hole = mid.ellmask(a, b, q, q * 1.3); mid.p[hole] = 0
    mid.line(228, 44, 180, deck(184), HL[3]); mid.line(228, 44, 326, deck(326), HL[3])
    mid.line(322, 148, 334, 94, HL[4], 4); mid.line(321, 148, 333, 94, HL[2]); mid.line(316, 104, 350, 110, HL[4], 2)
    hull = [(x, deck(x)) for x in range(176, 387, 3)] + [(380, 140), (366, 170), (344, 188), (222, 190), (196, 176), (180, 150)]
    hm = mid.polymask(hull); v = .28 + (yy - np.vectorize(deck)(xx)) / 76.0 + np.clip((xx - 280) / 320.0, -.1, .25) + noise2(46, W, H, 24, 3) * .14; mid.shade(hm, np.clip(v, 0, .999), HL)
    for off in (7, 17, 29, 41):
        for x in range(180, 382):
            y = int(deck(x) + off + (x - 280) ** 2 / 2600.0)
            if 0 <= y < H and hm[y, x]: mid.put(x, y, HL[4]); mid.put(x, y + 1, HL[1] if off < 24 else HL[2])
    for x in range(178, 387): y = int(deck(x)); mid.rect(x, y - 2, 1, 4, HL[1]); mid.put(x, y - 2, HL[0])
    for x in range(184, 380, 13): y = int(deck(x)); mid.rect(x, y - 9, 3, 8, HL[3]); mid.rect(x, y - 9, 1, 8, HL[1])
    stroke(mid, [(x, deck(x) - 10) for x in range(184, 381, 4)], HL[2], 2)
    for x in (214, 240, 320, 346): y = int(deck(x)) + 21; mid.ell(x, y, 7, 7, HL[1]); mid.ell(x, y, 5, 5, HL[5]); mid.rect(x - 3, y - 3, 2, 2, '#70d8d0')
    hole = mid.polymask([(270, 160), (282, 154), (294, 164), (304, 160), (300, 178), (286, 184), (272, 176)]); mid.mask(hole, '#0c1430'); mid.mask(hole & ~np.roll(hole, 1, 0), HL[4])
    for x in (278, 288, 297): mid.line(x, 164, x - 2, 180, HL[3], 2)
    # the great drum, still on deck
    dx, dy = 282, int(deck(282)) - 4
    mid.rect(dx - 22, dy - 30, 44, 30, '#a8486c'); mid.rect(dx - 22, dy - 30, 12, 30, '#e07888'); mid.rect(dx + 10, dy - 30, 12, 30, '#682c5c')
    for a in range(-18, 19, 9): mid.line(dx + a, dy - 28, dx + a + 4, dy - 4, '#ffd880'); mid.line(dx + a + 8, dy - 28, dx + a + 4, dy - 4, '#c89048')
    for y in (dy - 30, dy - 3): mid.rect(dx - 24, y, 48, 4, '#d8a850'); mid.rect(dx - 24, y, 48, 1, '#fff0a8')
    mid.ell(dx, dy - 31, 23, 6, '#d8a850'); mid.ell(dx, dy - 32, 21, 5, '#f4e8d0'); mid.ell(dx - 5, dy - 33, 11, 2.5, '#fffcf0'); note(mid, dx + 6, dy - 34, '#a86878', 1)
    mid.line(dx + 24, dy - 2, dx + 38, dy - 36, '#e8c080', 2); mid.ell(dx + 39, dy - 38, 3, 3, '#fff0d0')
    for a, b, rx in ((188, 140, 9), (256, 136, 7), (372, 134, 10), (338, 186, 16), (206, 182, 14)): mid.clump(a, b, rx, rx * .45, ['#90d0a0', '#50a088', '#307070', '#204c60'], a, L, 2)
    mid.tint(mid.p[..., 3] > 0, '#1c5c9c', .2)
    # sand bank under the ship
    bank = 183 + noise1(47, W, 80) * 6; bm = yy >= bank[None, :]; mid.shade(bm, np.clip(.2 + (yy - bank[None, :]) / 40.0, 0, .999), ['#8cb8b8', '#6894a8', '#4c7498', '#3a5884']); 
    for a, b, w_, s_ in ((174, 192, 20, 1), (196, 197, 30, 2), (300, 196, 24, 3), (330, 193, 14, 4), (250, 198, 12, 5)): mid.rock(a, b, w_, w_ * .5, ['#84b4c0', '#5c84a4', '#406490', '#2c4874'], s_, L, ['#90c8b0', '#58989c', '#38707c'])
    harpfan(mid, 148, 190, 78, ['#f0c8ff', '#c070d8', '#7c3ca4'], 3, 1); harpfan(mid, 408, 190, 92, ['#ffd0c0', '#ff7c88', '#b83c70'], 4, -1); harpfan(mid, 44, 186, 58, ['#ffe4a0', '#ff9c50', '#c05058'], 5, 1)
    def weed(l, x, y, h, cols, seed, w=3):
        r = np.random.RandomState(seed); ph = r.uniform(0, 6)
        for j in range(int(h)):
            a = x + math.sin(j / 9.0 + ph) * (3 + j * .05); ww = max(1, int(w * (1 - j / h) + 1)); l.rect(a, y - j, ww, 1, cols[1]); l.put(a, y - j, cols[0])
            if j % 9 == 4: s_ = 1 if (j // 9) % 2 else -1; l.line(a, y - j, a + s_ * 6, y - j - 6, cols[1], 2); l.line(a, y - j - 1, a + s_ * 5, y - j - 6, cols[0])
    for x, h, s_ in ((10, 96, 1), (78, 54, 2), (110, 34, 3), (378, 44, 4), (446, 110, 5), (468, 66, 6)): weed(mid, x, 194, h, ['#68d0a0', '#2c8880'], s_)
    brain(mid, 108, 192, 22, 18, ['#ffc8d8', '#e07cb0', '#9c4c98', '#603880'], 5); brain(mid, 366, 192, 18, 14, ['#fff0a8', '#e8b060', '#a8686c', '#704870'], 6)
    mid.light(282, 110, 100, '#a0f8e8', .24, 4, 70)
    # ---- near: the sand floor and the coral gardens
    near = Layer(); SA = ['#f4ecc8', '#d4c8b0', '#a8a4a8', '#7c80a0', '#586090', '#3c4478']
    edge = 196 + noise1(48, W, 50) * 2.4; m = yy >= edge[None, :]
    near.shade(m, np.clip(.3 + np.clip((yy - 222) / 50.0, 0, 1) * .34 + noise2(49, W, H, 70, 7) * .12, 0, .999), SA, .3); near.mask(m & (yy < edge[None, :] + 1.5), SA[0])
    r = np.random.RandomState(50)
    for j, y in enumerate((204, 212, 222, 233, 246, 261)):   # ripples in the sand
        x = r.randint(-20, 20)
        while x < W:
            wd = r.randint(16 + j * 4, 40 + j * 8); c = 1 if y < 224 else 2
            for i in range(wd): yw = y + int(round(math.sin(i / wd * math.pi) * -(1 + j * .5))) + r.randint(0, 1) * 0; near.put(x + i, yw, SA[c + 1 + (j > 3)]); near.put(x + i, yw - 1, SA[c - 1 + (j > 3)])
            x += wd + r.randint(12, 40)
    # light dancing on the floor
    cw = np.sin(xx / 8.0 + noise2(51, W, H, 30, 9) * 6) + np.sin(yy / 3.4 + noise2(52, W, H, 26, 8) * 6)
    near.tint((np.abs(cw) < .14) & (yy > 199), '#b8fff0', .3)
    OR = ['#ffd890', '#ff8c50', '#c04858']; PI = ['#ffd0e0', '#ff6c9c', '#b03478']; VI = ['#e0c8ff', '#a870e0', '#5c3c9c']; YE = ['#fff8b0', '#f0c848', '#b07840']
    for x, y, rx in ((24, 204, 38), (452, 204, 44), (76, 202, 20), (398, 202, 18)): shadow(near, x, y, rx, 5, '#182050', .55)
    coral(near, 30, 202, 28, -.12, PI, 3, 6); coral(near, 462, 202, 30, .1, OR, 5, 6); coral(near, 4, 204, 20, .2, VI, 7, 5); coral(near, 424, 202, 19, -.2, VI, 9, 4)
    tubes(near, 66, 204, ['#fff8b0', '#f0b848', '#b06848', '#60304c'], 2, 1.0); tubes(near, 444, 207, ['#e0c8ff', '#a060d8', '#60389c', '#2c1c5c'], 4, .9)
    brain(near, 14, 214, 25, 18, ['#c8ffd0', '#68c8a0', '#388888', '#285070'], 8); brain(near, 476, 218, 22, 19, ['#ffc8d8', '#e8688c', '#a83c78', '#60286c'], 9)
    coral(near, 98, 202, 13, .1, OR, 11, 3); coral(near, 400, 204, 12, -.1, PI, 13, 3)
    for x, y, c in ((150, 232, '#ff8c70'), (330, 248, '#f0c060')):
        for a in range(5): ang = a / 5 * 2 * math.pi - math.pi / 2; near.line(x, y, x + math.cos(ang) * 9, y + math.sin(ang) * 6, c, 3); near.put(x + math.cos(ang) * 5, y + math.sin(ang) * 3, '#fff0d0')
    for x, y, s_ in ((88, 240, 6), (268, 236, 4), (400, 232, 5), (228, 258, 5)):
        near.ell(x, y, s_, s_ * .75, '#f8d8d0'); near.rect(x - s_, y + 2, s_ * 2 + 1, 2, '#8c6c98'); [near.line(x, y + s_ * .7, x + d, y - s_ * .6, '#c890a8') for d in (-s_ + 1, -s_ // 3, s_ // 3, s_ - 1)]
    near.rock(56, 244, 40, 19, ['#a8c0d0', '#6c80a8', '#465488', '#2c3466'], 3, L); near.rock(424, 242, 48, 22, ['#a8c0d0', '#6c80a8', '#465488', '#2c3466'], 4, L)
    tubes(near, 46, 232, ['#ffd0e0', '#ff6c9c', '#b03478', '#5c1c58'], 6, .7); coral(near, 434, 224, 14, .1, YE, 15, 4)
    fish(near, 58, 98, 3, 1, '#ffb438', '#fff4e0'); fish(near, 80, 114, 2, 1, '#ff8438', '#fff4e0'); fish(near, 432, 76, 3, -1, '#ffd83c', '#283870'); fish(near, 454, 92, 2, -1, '#ffd83c', '#283870')
    for x, y, q_ in ((120, 130, 3), (116, 116, 2), (122, 104, 1), (356, 100, 3), (361, 84, 2), (357, 72, 1), (30, 56, 2), (466, 44, 3)):
        near.ell(x, y, q_ + 1, q_ + 1, '#a8f0f0'); hole = near.ellmask(x, y, q_, q_); near.p[hole] = 0; near.put(x - 1, y - q_, '#ffffff')
    # ---- fg: dark coral and weed
    fg = Layer(); DK = ['#3c4c84', '#24305c', '#1a2248', '#101834']
    for x, h, s_ in ((6, 150, 21), (26, 92, 22), (474, 166, 23), (452, 80, 24)): weed(fg, x, 272, h, ['#2c6078', '#163458'], s_, 5)
    coral(fg, 34, 276, 26, .2, [DK[0], DK[1], DK[2]], 31, 7); coral(fg, 448, 278, 28, -.2, ['#5c3c7c', '#382458', '#24163c'], 33, 7)
    for pts, s_ in (([(-4, 270), (-4, 236), (18, 232), (34, 248), (56, 254), (70, 270)], 71), ([(484, 270), (484, 228), (462, 236), (448, 252), (424, 256), (410, 270)], 72)):
        m = fg.polymask(pts); facets(fg, m, ['#3c4c84', '#2c3868', '#202850', '#171d3e', '#0f1430'], s_, 16, 1.0); fg.mask(m & ~np.roll(m, 1, 0), '#5c8cb0')
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'coast1': coast1, 'coast2': coast2, 'coast3': coast3}
META = {'coast1': dict(ambient=None, glow='#ffd08a'), 'coast2': dict(ambient='confetti', glow='#fff2c0'), 'coast3': dict(ambient='bubbles', glow='#90f8e8')}
if __name__ == '__main__': run(ALL, META)
