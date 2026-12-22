"""Bamboo Coast: 1 Lantern Shore (sunset), 2 Bamboo Grove, 3 Moonlit Shrine.   python3 tools/pixel/scenes/bamboo.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
from extra import *

def lantern(l, x, y, r, glow=16, cap=.55):
    """a round paper lantern hanging from (x, y)"""
    if glow: l.light(x, y + r + 1, glow, '#ff9a50', cap, 4)
    rx, ry = r * .9, r; cy = y + r + 1
    l.line(x, y - 2, x, y, '#2a1830'); l.ell(x, cy, rx, ry, '#c22f3c'); l.ell(x + rx * .12, cy, rx * .74, ry * .88, '#f2603c'); l.ell(x + rx * .14, cy, rx * .5, ry * .68, '#ffa04a'); l.ell(x + rx * .14, cy + ry * .06, rx * .24, ry * .42, '#ffe08a')
    for k in (-.45, .45): l.rect(x - rx * .86, cy + ry * k, rx * 1.72 + 1, 1, '#b8303c')
    l.rect(x - r * .5, y, r + 1, 2, '#2a1830'); l.rect(x - r * .5, cy + ry, r + 1, 2, '#2a1830'); l.line(x, cy + ry + 2, x, cy + ry + 2 + max(2, r // 2), '#ffc060')

def pinepad(l, x, y, rx, cols, seed, light=1):
    """one flat cloud of pine needles: domed top, ragged flat underside"""
    r = np.random.RandomState(seed); ry = max(4, int(rx * .36))
    for i in range(int(-rx), int(rx) + 1):
        q = i / rx; top = y - ry * math.sqrt(max(0, 1 - q * q)) - r.randint(0, 3); bot = y + 2 + r.randint(0, 3) - abs(q) * 2
        if bot <= top: continue
        for yy_ in range(int(top), int(bot) + 1):
            k = (yy_ - top) / max(1, bot - top); v = k * .85 + (.1 if q * light < -.4 else -.08 if q * light > .2 else 0) + ((i * 5 + yy_ * 3) % 7 == 0) * .22 - ((i * 3 + yy_ * 5) % 11 == 0) * .2
            l.put(x + i, yy_, cols[max(0, min(len(cols) - 1, int(v * len(cols))))])
        if i % 3 == 0: l.line(x + i, bot, x + i + light, bot + 2, cols[-1]); l.line(x + i, top, x + i + light * 2, top - 2, cols[0] if q * light > -.3 else cols[1])

def bamboo1():
    L = 1   # the low sun is on the right
    yy, xx = grid(); HOR = 162
    sky = Layer(); sky.sky([(0, '#2b2a6c'), (.3, '#6a4692'), (.55, '#c65f90'), (.75, '#f7896e'), (.9, '#ffbc6c'), (1, '#ffe8a4')], 0, HOR, 1.0, 26); sky.stars(2, 30, 40, ('#e8d8ff', '#a890d8')); sky.sun(330, 150, 17, '#fff6c8', '#ffd878', 80, 5, .55)
    CL = ['#ffd49a', '#f7938c', '#b9669a', '#7a4f92', '#564084']
    for x, y, w, h, k in ((60, 44, 110, 14, 3), (262, 58, 84, 11, 5), (420, 36, 120, 18, 9), (396, 108, 96, 8, 4), (38, 112, 80, 7, 6), (210, 24, 60, 8, 11)): sky.cloud(x, y, w, h, CL, k, L)
    # ---- far: the snow mountain and islands
    far = Layer()
    pts = bez([(34, HOR + 2), (100, 148), (128, 108), (143, 74)], 30) + [(149, 77), (154, 73), (160, 76)] + bez([(163, 74), (180, 112), (214, 146), (282, HOR + 2)], 30)
    m = far.polymask(pts); vgrad(far, m, ['#8a68a8', '#735e9e', '#5f5592', '#655f9a', '#8a76a6'], 74, HOR)
    ridge = 152 + (yy - 74) * .18 + noise2(4, W, H, 6, 12) * 7; lit = m & (xx > ridge); vgrad(far, lit, ['#d9809c', '#b8709c', '#98689c', '#9c74a0', '#c08c9c'], 74, HOR)
    far.mask(m & (np.abs(xx - ridge - 16 - (yy - 74) * .3) < 2 + (yy - 80) * .02) & (yy > 112) & (yy < 150), '#7f619a')
    snow = m & (yy < 101 + noise2(6, W, H, 7, 40) * 10 + np.abs(((xx * 1.0) % 14) - 7) * 1.4 - 5)
    far.mask(snow, '#b3a8e0'); far.mask(snow & (xx > ridge - 4), '#ffdcd0'); far.mask(snow & (xx > ridge + 9), '#fff2dc'); far.mask(snow & (xx < ridge - 20), '#9a92d2')
    def island(cx, w, h, seed):
        n = noise1(seed, W, 9, 2); top = HOR + 1 - h * np.clip(1 - ((np.arange(W) - cx) / (w / 2)) ** 2, 0, 1) ** .7 - n * 2; k = (yy >= top[None, :]) & (yy <= HOR + 1) & (np.abs(xx - cx) < w / 2)
        far.mask(k, '#57447e'); far.mask(k & (yy < top[None, :] + 4) & (xx > cx - w * .1), '#9c5e8c'); far.mask(k & (yy > HOR - 2), '#3f3668')
        r = np.random.RandomState(seed)
        for i in range(int(w / 9)):
            x = int(cx + r.uniform(-.4, .4) * w); y = int(top[max(0, min(W - 1, x))]) + 2; far.line(x, y, x, y - 6, '#3f3668'); pinepad(far, x, y - 6, r.randint(3, 7), ['#8a5a8a', '#57447e', '#3f3668'], i + seed)
    island(46, 80, 15, 3); island(402, 108, 20, 7); island(466, 44, 10, 9); island(252, 34, 7, 8)
    # ---- mid: the sea, the red gate and the boat
    mid = Layer(); sea = (yy >= HOR) & (yy < 201)
    vgrad(mid, sea, ['#ffd29a', '#f19a86', '#b96f96', '#7f5a94', '#574c8a', '#3f4480'], HOR, 198, .5, .1, 5)
    r = np.random.RandomState(12)
    for i in range(330):
        y = HOR + 1 + int(r.rand() ** 1.2 * 35); d = (y - HOR) / 36; x = r.randint(-10, W); w = int(3 + d * 14 * r.uniform(.5, 1.2))
        c = mix('#ffdcb0', '#8a74b0', d) if r.rand() < .55 else mix('#a86890', '#27305e', d); mid.rect(x, y, w, 1, c)
    for y in range(HOR, 198):
        d = y - HOR; half = 15 + d * .9
        for i in range(int(3 + half / 7)):
            x = int(330 + r.normal() * half * .45); w = r.randint(2, 5 + d // 4)
            if (y + i) % 3: mid.rect(x - w // 2, y, w, 1, '#fff2b8' if abs(x - 330) < half * .45 else '#ffba78')
    mid.rect(0, HOR, W, 1, '#f6b8a0'); mid.rect(312, HOR, 38, 1, '#fff6cc')
    R = ['#ff9a5c', '#ee5340', '#c43040', '#86203e', '#521838']; K = ['#8a5a78', '#3c2448', '#221434']
    gx, gb = 262, 188
    def gate(l):
        for s in (-1, 1):
            x = gx + s * 29
            for y in range(106, gb + 1):
                px = x + s * (y - 106) * .045; l.rect(px - 4, y, 9, 1, R[2]); l.rect(px + 1, y, 4, 1, R[1]); l.rect(px + 3, y, 2, 1, R[0]); l.rect(px - 4, y, 2, 1, R[3])
                # small front and back props
            for off in (-9, 9):
                px = x + off + s * 4; l.rect(px - 2, 158, 4, gb - 157, R[3]); l.rect(px, 158, 2, gb - 157, R[2]); l.rect(px - 3, 156, 6, 3, K[1])
            l.rect(x + s * 4 - 12, 164, 25, 4, R[2]); l.rect(x + s * 4 - 12, 164, 25, 1, R[0]); l.rect(x + s * 4 - 12, 168, 25, 1, R[4])
        # lower beam
        l.rect(gx - 44, 123, 89, 7, R[2]); l.rect(gx - 44, 123, 89, 2, R[0]); l.rect(gx - 44, 130, 89, 1, R[4]); l.rect(gx - 30, 131, 5, 2, R[4]); l.rect(gx + 28, 131, 5, 2, R[4])
        # upper beam, ends swept up, and its dark cap
        for x in range(gx - 52, gx + 53):
            q = abs(x - gx) / 52; y = int(round(108 - 7 * q ** 2.6)); l.rect(x, y, 1, 7, R[2]); l.rect(x, y, 1, 2, R[1]); l.rect(x, y + 6, 1, 1, R[4]); l.rect(x, y - 5, 1, 5, K[1]); l.rect(x, y - 6, 1, 1, K[0] if x > gx - 20 else K[1]); l.rect(x, y - 1, 1, 1, K[2])
        for s in (-1, 1): l.poly([(gx + s * 52, 101), (gx + s * 58, 93), (gx + s * 56, 101)], K[1])
        l.rect(gx - 5, 112, 11, 12, K[1]); l.rect(gx - 3, 113, 7, 9, '#e0a050'); note(l, gx, 114, K[1])
    g = Layer(); gate(g)
    # reflection: the gate upside down, broken by ripples
    for y in range(gb + 1, 201):
        src = gb - int((y - gb) * 4.2)
        if src < 0: continue
        sh = int(round(math.sin(y * 2.1) * 2.5)); row = np.roll(g.p[src], sh, axis=0); k = (row[:, 3] > 0) & ((y % 3) != 0)
        mid.p[y, k, :3] = (row[k, :3] * .55 + np.array(rgb('#4a3a70')) * .45).astype(np.uint8)
    mid.over(g)
    for s in (-1, 1): x = gx + s * 33; mid.rect(x - 8, gb, 17, 1, '#ffd8c0'); mid.rect(x - 5, gb + 2, 11, 1, '#c898b0')
    # the fishing boat
    W_ = ['#f0b070', '#c07848', '#8a4c3c', '#5a2e38', '#361c34']; bx, by = 154, 184
    hull = bez([(bx - 42, by - 13), (bx - 36, by - 3), (bx - 26, by + 3)], 10) + [(bx + 22, by + 3)] + bez([(bx + 22, by + 3), (bx + 36, by - 4), (bx + 44, by - 17)], 10) + bez([(bx + 44, by - 17), (bx + 20, by - 7), (bx - 6, by - 7), (bx - 42, by - 13)], 16)
    hm = mid.polymask(hull); mid.shade(hm, np.clip(.25 + (yy - (by - 10)) / 17.0 - np.clip((xx - bx - 14) / 90, 0, .3), 0, .999), W_)
    stroke(mid, bez([(bx - 42, by - 13), (bx - 6, by - 7), (bx + 20, by - 7), (bx + 44, by - 17)], 40), W_[0], 2); stroke(mid, bez([(bx - 36, by - 5), (bx - 4, by - 1), (bx + 34, by - 8)], 30), W_[3])
    mid.line(bx - 8, by - 9, bx - 8, by - 54, W_[3], 2); mid.line(bx - 8, by - 9, bx - 8, by - 54, W_[2]); mid.line(bx - 8, by - 52, bx - 40, by - 14, '#4a2c48'); mid.line(bx - 8, by - 52, bx + 40, by - 17, '#4a2c48')
    mid.poly([(bx - 6, by - 50), (bx + 4, by - 46), (bx + 12, by - 30), (bx + 14, by - 16), (bx - 6, by - 16)], '#f4c49c'); mid.poly([(bx - 6, by - 50), (bx - 1, by - 46), (bx + 2, by - 30), (bx + 2, by - 16), (bx - 6, by - 16)], '#c8889c')
    for k in (38, 27): mid.line(bx - 6, by - k, bx + 4 + (38 - k) * .7, by - k, '#8a5478')
    mid.rect(bx - 7, by - 16, 23, 2, W_[3]); mid.rect(bx + 20, by - 13, 9, 5, '#7a4a6a'); mid.rect(bx + 20, by - 13, 9, 1, '#e0a080')
    lantern(mid, bx + 41, by - 23, 3, 13)
    for i in range(16): y = by + 4 + i % 9; w = r.randint(8, 26); mid.rect(bx - w // 2 + r.randint(-24, 24), y, w, 1, '#4a3468' if i % 3 else '#8a5478')
    mid.rect(bx - 32, by + 3, 60, 1, '#f0c0b0')
    # ---- near: the sand, the lanterns and the pines
    near = Layer(); SA = ['#ffe0ae', '#eeb98c', '#cc9480', '#a47278', '#7c566e', '#553e60']
    edge = 197 + noise1(14, W, 60) * 2; m = yy >= edge[None, :]
    near.shade(m, np.clip(.16 + np.clip((yy - 205) / 65.0, 0, 1) * .55 + noise2(15, W, H, 60, 6) * .15, 0, .999), SA, .3)
    near.mask(m & (yy < edge[None, :] + 4), '#8a6480'); near.mask((yy >= edge[None, :] - 2) & (yy < edge[None, :]), '#fff0e0'); near.mask((yy >= edge[None, :] - 4) & (yy < edge[None, :] - 2) & (noise2(16, W, H, 14, 3) > .1), '#e8c8d0')
    for i in range(420):
        y = 202 + int(r.rand() ** .9 * 66); x = r.randint(0, W); w = r.randint(2, 4 + (y - 196) // 10); c = 1 if y < 224 else 2
        near.rect(x, y, w, 1, SA[c + 1 + (y > 240)]); near.rect(x, y - 1, max(1, w - 1), 1, SA[c - 1 + (y > 240)])
    for x, y, s in ((64, 232, 4), (176, 244, 3), (318, 236, 3), (420, 250, 4), (250, 260, 3), (128, 258, 3)):
        near.ell(x, y, s, s * .7, '#ffd0c0'); near.rect(x - s, y + 1, s * 2 + 1, 1, '#a06080'); [near.line(x, y + s * .6, x + d, y - s * .6, '#d8909c') for d in (-s + 1, 0, s - 1)]
    PN = ['#7a8a5a', '#48684e', '#2e4a48', '#1f3040', '#181f34']; BK = ['#d0805c', '#8a4c4c', '#5c3044', '#3a1e36', '#241430']
    def limb(pts, w0, w1, seed):
        n = len(pts); trunk(near, sorted([(x, y, w0 + (w1 - w0) * i / (n - 1)) for i, (x, y) in enumerate(pts)], key=lambda p: p[1]), BK, L, seed, .8)
    def pine_tree(base, spine, pads, seed):
        x, y = base; shadow(near, x, y + 1, 30, 4, '#4a2c58', .55)
        for dx in (-18, -7, 9, 19): stroke(near, bez([(x + dx * .2, y - 11), (x + dx * .6, y - 3), (x + dx, y + 1)], 8), BK[2], 3); stroke(near, bez([(x + dx * .2, y - 12), (x + dx * .6, y - 4), (x + dx, y)], 8), BK[1], 1)
        pts = bez(spine, 30); limb(pts, 17, 5, seed)
        for px, py, rx in pads:
            near.line(px - (8 if px > x else -8), py + 9, px, py, BK[2], 2); pinepad(near, px, py, rx, PN, seed + px, L)
    pine_tree((34, 204), [(34, 204), (20, 150), (30, 108), (68, 74)], [(70, 68, 34), (30, 92, 28), (102, 88, 23), (6, 126, 24), (54, 120, 17)], 5)
    pine_tree((452, 203), [(452, 203), (470, 156), (446, 108), (408, 68)], [(408, 60, 36), (452, 84, 30), (372, 86, 24), (478, 120, 26), (426, 118, 18)], 9)
    # two rows of lanterns on their ropes
    def rope(x0, y0, x1, y1, sag, n, rad):
        pts = [(x0 + (x1 - x0) * i / 40, y0 + (y1 - y0) * i / 40 + math.sin(math.pi * i / 40) * sag) for i in range(41)]
        stroke(near, pts, '#2a1830')
        for i in range(n): x, y = pts[int((i + .6) * 40 / (n + .2))]; lantern(near, int(x), int(y) + 2, rad, rad * 3 + 2, .45)
    for x, top in ((8, 138), (116, 152), (370, 152), (474, 136)):
        shadow(near, x, 204, 12, 3, '#4a2c58', .5); near.rect(x - 2, top, 5, 204 - top, BK[3]); near.rect(x + 1, top, 2, 204 - top, BK[1]); near.rect(x - 3, top - 3, 7, 3, K[1]); near.rect(x - 4, 201, 9, 3, BK[3])
    rope(8, 139, 116, 153, 10, 5, 5); rope(370, 153, 474, 137, 10, 5, 5)
    for x in (8, 116, 370, 474): near.light(x, 206, 46, '#ff9a50', .3, 4, 9)
    # driftwood and a net float
    near.line(88, 242, 134, 236, BK[2], 5); near.line(88, 240, 134, 234, BK[1], 2); near.line(112, 238, 122, 228, BK[2], 2); shadow(near, 112, 245, 30, 3, '#4a2c58', .5)
    near.ell(356, 238, 7, 7, '#2e5a68'); near.ell(357, 237, 5, 5, '#4f8a8c'); near.ell(359, 235, 2, 2, '#c8f0e0'); near.line(349, 238, 363, 238, '#6a4a48'); shadow(near, 354, 245, 10, 3, '#4a2c58', .55)
    shadow(near, 389, 242, 11, 3, '#4a2c58', .6); near.rect(382, 240, 15, 2, '#3a1e36'); lantern(near, 389, 228, 5, 24, .5)
    # ---- fg
    fg = Layer(); DK = ['#6a4668', '#3c2a50', '#2a1c40', '#1b1230']
    for pts, s in (([(-4, 270), (-4, 232), (14, 228), (34, 244), (54, 250), (66, 270)], 21), ([(484, 270), (484, 226), (462, 234), (446, 250), (428, 254), (418, 270)], 22)):
        m = fg.polymask(pts); facets(fg, m, ['#6a4668', '#4a3158', '#35224a', '#261838', '#1b1028'], s, 16, 1.0, base=.55); fg.mask(m & ~np.roll(m, 1, 0), '#d07880')
    for x, y, h, s in ((20, 268, 34, 1), (56, 272, 24, 2), (462, 270, 36, 3), (430, 274, 22, 4), (86, 276, 16, 5)): fg.tuft(x, y, h, DK[1:], 30 + s, 14)
    for side, x0 in ((1, 0), (-1, 479)):   # boughs reaching in from the corners
        stroke(fg, bez([(x0 - side * 4, -2), (x0 + side * 30, 18), (x0 + side * 70, 8)], 20), DK[2], 4); stroke(fg, bez([(x0 + side * 14, 8), (x0 + side * 20, 30), (x0 + side * 14, 40)], 12), DK[2], 2)
        for px, py, rx in ((8, 4, 30), (50, 2, 26), (76, 10, 15), (26, 16, 24), (44, 24, 15), (12, 42, 21), (2, 28, 18)): pinepad(fg, x0 + side * px, py, rx, DK, 40 + px, L)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def stalk(l, x, yb, yt, w, cols, lean=0.0, seed=1, light=1):
    """a bamboo stalk from the ground up: jointed, round, a ring at every node. cols: 5, light to dark"""
    r = np.random.RandomState(seed); node = yb - r.randint(12, 30)
    for y in range(int(yb), int(yt) - 1, -1):
        cx = x + lean * ((yb - y) / 200.0) ** 1.6 * 200 / 200
        a = int(round(cx - w / 2))
        for i in range(int(w)):
            u = (i + .5) / w * 2 - 1; q = u * light
            c = 0 if .25 < q < .65 else 1 if q >= -.05 else 2 if q > -.55 else 3 if q > -.85 else 2
            if w <= 3: c = 1 if q > 0 else 3
            l.put(a + i, y, cols[c])
        if y == node:
            if w > 3: l.rect(a - 1, y, w + 2, 1, cols[4]); l.rect(a - 1, y - 1, w + 2, 1, cols[0]); l.rect(a, y + 1, w, 1, cols[3])
            else: l.rect(a, y, w, 1, cols[4])
            node -= r.randint(22, 34) if w > 6 else r.randint(14, 24)

def leaves(l, x, y, cols, seed, n=9, size=11):
    """a spray of long narrow leaves hanging from a twig"""
    r = np.random.RandomState(seed)
    for i in range(n):
        a = r.uniform(-.15, math.pi + .15); ln = size * r.uniform(.65, 1.15); sx, sy = x + r.randint(-5, 6), y + r.randint(-4, 4)
        ex, ey = sx + math.cos(a) * ln, sy + math.sin(a) * ln * .75; px, py = -(ey - sy), ex - sx; k = math.hypot(px, py) or 1; px, py = px / k * max(1, size * .17), py / k * max(1, size * .17)
        mx, my = sx + (ex - sx) * .4, sy + (ey - sy) * .4; c = int(r.randint(0, len(cols) - 1))
        l.poly([(sx, sy), (mx + px, my + py), (ex, ey), (mx - px, my - py)], cols[c]); l.line(sx, sy, ex, ey, cols[min(len(cols) - 1, c + 1)])

def stone_lantern(l, x, yb, s=1.0):
    ST = ['#e4ecd0', '#a8b8a0', '#758a80', '#4d6464', '#304450']; yy, xx = grid()
    def part(y, w, h, lit=True): l.rect(x - w / 2, y - h, w, h, ST[2]); l.rect(x + w / 2 - w * .34, y - h, w * .34, h, ST[1]); l.rect(x - w / 2, y - h, max(1, w * .2), h, ST[3]); l.rect(x - w / 2, y - h, w, 1, ST[0] if lit else ST[1]); l.rect(x - w / 2, y - 1, w, 1, ST[4])
    part(yb, 20 * s, 4 * s); part(yb - 4 * s, 8 * s, 15 * s); part(yb - 19 * s, 16 * s, 4 * s); part(yb - 23 * s, 13 * s, 11 * s)
    l.rect(x - 3 * s, yb - 32 * s, 7 * s, 7 * s, '#c8703a'); l.rect(x - 2 * s, yb - 31 * s, 5 * s, 5 * s, '#ffd878'); l.rect(x - 1, yb - 30 * s, 3, 3, '#fff6c0'); l.rect(x, yb - 32 * s, 1, 7 * s, ST[3])
    y = yb - 34 * s
    l.poly([(x - 14 * s, y), (x - 12 * s, y - 3 * s), (x - 4 * s, y - 9 * s), (x + 4 * s, y - 9 * s), (x + 12 * s, y - 3 * s), (x + 14 * s, y)], ST[2]); l.poly([(x + 2 * s, y - 9 * s), (x + 4 * s, y - 9 * s), (x + 12 * s, y - 3 * s), (x + 14 * s, y), (x + 5 * s, y)], ST[1]); l.poly([(x - 14 * s, y), (x - 12 * s, y - 3 * s), (x - 4 * s, y - 9 * s), (x - 5 * s, y)], ST[3]); l.rect(x - 14 * s, y, 28 * s + 1, 2, ST[4])
    l.rect(x - 2 * s, y - 13 * s, 5 * s, 4 * s, ST[1]); l.rect(x - 1, y - 15 * s, 3, 2 * s, ST[0])
    for dx in (-9, 6, -3): l.rect(x + dx * s, yb - 3, 5 * s, 2, '#6a9a48')
    l.rect(x - 8 * s, y - 4 * s, 6 * s, 2, '#7aaa50')

def chime(l, x, y, ln):
    l.line(x, y, x, y + ln, '#3a4a40'); y += ln
    l.ell(x, y + 4, 5, 4, '#2f6a80'); l.ell(x + 1, y + 3, 4, 3, '#6cc0c8'); l.rect(x + 1, y + 1, 2, 2, '#eafff8'); l.rect(x - 5, y + 6, 11, 1, '#2f5a6a'); l.line(x, y + 7, x, y + 13, '#3a4a40'); l.rect(x - 2, y + 13, 5, 11, '#f4ecd0'); l.rect(x - 2, y + 13, 1, 11, '#c8b898'); l.rect(x, y + 15, 1, 6, '#c8454a')

def bamboo2():
    L = 1
    yy, xx = grid()
    sky = Layer(); sky.sky([(0, '#5f9a78'), (.3, '#a4cf92'), (.56, '#e4f4bc'), (.72, '#f8fbd2'), (1, '#b4d59a')], 0, H, 1.0, 24); sky.light(262, 110, 190, '#fffbd8', .6, 7, 140)
    air = '#d4ecb4'
    BA = ramp('#eef49a', '#1e4640', 5, '#6fa84e')
    far = Layer(); r = np.random.RandomState(3)
    for d, gap, wd in ((.68, 9, 3), (.5, 17, 4)):
        x = r.randint(0, 9)
        while x < W:
            cols = fade(BA, air, d); ln = r.uniform(-16, 16); stalk(far, x, 190, -4, wd, cols, ln, x + 7, L)
            if r.rand() < .55: leaves(far, x + ln * .5, r.randint(8, 100), cols[1:4], x + 2, 6, 9)
            x += gap + r.randint(-3, 7)
    for i in range(24): leaves(far, i * 21 + r.randint(-8, 8), r.randint(-2, 26), fade(BA, air, .5)[1:4], 100 + i, 16, 14)
    far.hill(176, 4, 60, 8, fade(ramp('#cfe890', '#3a7058', 5, '#7fae60'), air, .45), L, .3)
    far.rays(360, -60, '#fffcd0', 4, 8, .9, 340, math.pi * .66, .4)
    mid = Layer(); G = ramp('#cde47c', '#1f5248', 6, '#66a04c')
    mid.hill(186, 3, 80, 19, G[1:], L, .25, G[0])
    for x, w, ln in ((22, 8, -10), (46, 7, 6), (92, 9, -4), (114, 6, 10), (138, 7, -6), (388, 7, 4), (412, 9, -8), (446, 7, 12), (462, 8, -3), (360, 5, 6)):
        cols = fade(BA, air, .2); stalk(mid, x, 193, -4, w, cols, ln, x, L)
        for k in range(2): leaves(mid, x + ln * .4 + (k * 14 - 7), 14 + (x * 7 + k * 51) % 80, cols[1:4], x * 3 + k, 9, 13)
        mid.tuft(x, 195, 9, cols[1:4], x, 8)
    for i, (x, y) in enumerate(((176, 14), (330, 8), (206, -2), (306, -4), (64, 6), (426, 12))): leaves(mid, x, y, fade(BA, air, .24)[1:4], 60 + i, 22, 16)
    # the little shrine
    sx, sb = 262, 193; WD = ['#e8b078', '#b87850', '#8a5040', '#5c303a', '#381e30']; RF = ['#a8d8b0', '#5e9c8c', '#3e6e70', '#2a4a58', '#1b2e40']
    shadow(mid, sx, sb, 58, 6, '#143028', .5)
    for k, (w, h) in enumerate(((96, 5), (80, 5))): y = sb - k * 5; mid.rect(sx - w / 2, y - h, w, h, '#98a890'); mid.rect(sx - w / 2, y - h, w, 1, '#dce8c4'); mid.rect(sx - w / 2, y - 1, w, 1, '#506858'); [mid.rect(a, y - h + 1, 1, h - 2, '#6a8070') for a in range(int(sx - w / 2) + 9, int(sx + w / 2) - 4, 17)]
    by = sb - 10
    mid.rect(sx - 28, by - 42, 57, 42, WD[3])
    for x in range(sx - 26, sx + 28, 5): mid.rect(x, by - 42, 3, 42, WD[2]); mid.rect(x + 2, by - 42, 1, 42, WD[1] if x > sx else WD[2])
    mid.rect(sx - 14, by - 32, 29, 32, WD[4]); mid.rect(sx - 12, by - 30, 12, 30, '#d8c89c'); mid.rect(sx + 1, by - 30, 12, 30, '#f0e2b0')
    for y in range(by - 30, by, 7): mid.rect(sx - 12, y, 25, 1, WD[2])
    for x in (sx - 8, sx - 4, sx + 5, sx + 9): mid.rect(x, by - 30, 1, 30, WD[2])
    mid.rect(sx, by - 30, 1, 30, WD[4])
    for x in (sx - 36, sx - 22, sx + 18, sx + 32): mid.rect(x, by - 44, 5, 44, WD[2]); mid.rect(x + 3, by - 44, 2, 44, WD[0]); mid.rect(x, by - 44, 1, 44, WD[4]); mid.rect(x - 1, by - 2, 7, 2, '#506858')
    mid.rect(sx - 40, by - 48, 81, 5, WD[2]); mid.rect(sx - 40, by - 48, 81, 1, WD[0]); mid.rect(sx - 40, by - 44, 81, 1, WD[4])
    shadow(mid, sx, by - 38, 44, 6, '#1a1030', .45)
    ry = by - 49
    roof = bez([(sx - 18, ry - 30), (sx - 34, ry - 6), (sx - 58, ry - 5)], 14) + [(sx - 54, ry + 1), (sx + 55, ry + 1)] + bez([(sx + 59, ry - 5), (sx + 35, ry - 6), (sx + 19, ry - 30)], 14)
    rm = mid.polymask(roof); mid.shade(rm, np.clip(.5 - (xx - sx) / 150.0 + (yy - (ry - 16)) / 90.0, 0, .999), RF)
    for x in range(sx - 48, sx + 52, 7):
        t = (x - sx) / 54.0; mid.mask(rm & (np.abs(xx - (sx + t * 20 + t * 36 * np.clip((yy - (ry - 30)) / 30.0, 0, 1))) < .7), RF[3])
    mid.rect(sx - 56, ry, 113, 3, RF[4]); mid.rect(sx - 54, ry - 1, 109, 1, RF[1])
    mid.rect(sx - 24, ry - 34, 49, 5, RF[3]); mid.rect(sx - 24, ry - 34, 49, 1, RF[0])
    for s_ in (-1, 1): mid.line(sx + s_ * 20, ry - 32, sx + s_ * 30, ry - 43, WD[3], 3); mid.line(sx + s_ * 20, ry - 33, sx + s_ * 30, ry - 44, WD[0])
    mid.ell(sx, ry - 17, 6, 6, '#c89040'); mid.ell(sx, ry - 17, 4, 4, '#ffe080'); note(mid, sx, ry - 20, WD[3])
    # the straw rope and its paper strips
    pts = [(sx - 34 + i * 70 / 30.0, by - 42 + math.sin(math.pi * i / 30) * 7) for i in range(31)]
    stroke(mid, pts, '#a8803c', 4); stroke(mid, [(x, y - 1) for x, y in pts], '#f0d488', 1)
    for i in range(2, 30, 3): mid.rect(pts[i][0], pts[i][1] - 1, 1, 3, '#6a4c28')
    for i in (5, 12, 19, 26):
        x, y = int(pts[i][0]), int(pts[i][1]) + 2
        for j, dx in enumerate((0, 3, 0)): mid.rect(x + dx - 2, y + j * 4, 5, 5, '#fffdf0'); mid.rect(x + dx - 2, y + j * 4, 2, 5, '#cfd8c8')
    mid.light(sx, by - 14, 30, '#ffd878', .4, 4, 24)
    chime(mid, sx - 46, ry + 2, 8); chime(mid, sx + 46, ry + 2, 14)
    # stone lanterns on either side
    for x, s_ in ((172, 1.15), (346, 1.0)):
        shadow(mid, x, 194, 18, 4, '#143028', .5); stone_lantern(mid, x, 194, s_); mid.light(x, 194 - 29 * s_, 25, '#ffe080', .5, 4)
    for x, s_ in ((148, 1), (206, 2), (316, 3), (368, 4)): mid.bush(x, 196, 22, 11, fade(G, air, .08), s_, L)
    near = Layer(); g = ramp('#d6e880', '#17403c', 7, '#5a9448'); near.ground(196, g, 41, L, .7)
    near.path([(-10, 210), (130, 208), (250, 208), (380, 210), (490, 209)], [36, 42, 48, 40, 36], ['#e8e4b0', '#cfc890', '#ada474', '#857e5e', '#5e5c4a'], 26)
    r = np.random.RandomState(44)
    for i in range(44): x = r.randint(0, W); y = r.choice([195, 196, 223, 230, 240, 250, 260]); near.tuft(x, y + 4, 4 + (y - 190) * .12, g[1:6], 500 + i)
    def stone(x, y, rx, ry_):
        near.ell(x, y + 2, rx + 1, ry_, '#6a6a54'); near.ell(x, y, rx, ry_, '#b4b898'); near.ell(x + 1, y - 1, rx - 3, ry_ - 2, '#c8ccaa'); near.rect(x - rx * .4, y - ry_ + 1, rx * .9, 1, '#e4e8c4')
    for x, y, rx, ry_ in ((160, 214, 15, 4), (208, 209, 14, 4), (262, 205, 15, 4), (312, 213, 14, 4), (240, 228, 19, 6), (284, 242, 23, 8), (236, 260, 27, 10)): stone(x, y, rx, ry_)
    for x, w, ln, s_ in ((14, 17, 8, 1), (40, 12, -12, 2), (68, 15, 5, 3), (430, 13, -6, 4), (458, 19, 4, 5), (400, 8, 10, 6)):
        shadow(near, x, 202, w, 4, '#10302e', .55); stalk(near, x, 201, -6, w, BA, ln, s_ * 13, L)
        for k in range(2): leaves(near, x + ln * .3 + (8 if k else -10), 22 + (x + k * 67) % 90, BA[1:4] + [BA[4]], x + k * 9, 8, 17)
        near.tuft(x - 6, 204, 13, g[2:6], x, 9); near.tuft(x + 7, 203, 10, g[1:5], x + 1, 7)
    chime(near, 96, 0, 56); near.line(96, 0, 70, -2, BA[3], 2)
    leaves(near, 96, 4, BA[1:], 7, 12, 17)
    near.light(250, 206, 110, '#fffbc0', .28, 4, 24)
    near.rock(98, 238, 34, 17, ['#dce8c8', '#a4b49c', '#6e827c', '#465a5c'], 3, L, ['#d6e880', '#8cb850', '#4a8444']); near.rock(392, 242, 40, 20, ['#dce8c8', '#a4b49c', '#6e827c', '#465a5c'], 4, L, ['#d6e880', '#8cb850', '#4a8444']); near.rock(118, 242, 16, 8, ['#dce8c8', '#a4b49c', '#6e827c', '#465a5c'], 6, L)
    fg = Layer(); D = ['#4c8450', '#2a5c48', '#184040', '#0e2a34']
    for x, w, s_ in ((-4, 26, 1), (482, 24, 2), (26, 7, 3)):
        stalk(fg, x, 272, -6, w, [D[0], D[1], D[2], D[3], '#081c28'], 3 if x < 100 else -3, s_, L)
    for i, (x, y, n, sz) in enumerate(((16, 8, 20, 22), (52, -2, 16, 20), (4, 40, 10, 18), (466, 6, 22, 23), (428, -4, 14, 20), (476, 44, 10, 18), (100, -8, 10, 17))): leaves(fg, x, y, D, 900 + i, n, sz)
    for i in range(16): r = np.random.RandomState(700 + i); s_ = r.choice([-1, 1]); x = (r.uniform(-4, 66) if s_ < 0 else r.uniform(414, 486)); leaves(fg, x, r.uniform(262, 272), D[1:], 800 + i, 7, 17); fg.tuft(x, 274, 20, D[1:], 820 + i, 8)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def cherry(l, base, spine, limbs, pads, seed, light=1, cols=('#fff0f6', '#ffc2dc', '#ea8cbc', '#b45c9c', '#73407e', '#4a2c64')):
    """a cherry tree in bloom: dark twisting trunk, round heaps of blossom"""
    BK = ['#8a6a8a', '#57405e', '#382844', '#261a34', '#181026']; x, y = base
    shadow(l, x, y + 1, 30, 4, '#0c0c28', .55)
    pts = bez(spine, 30); trunk(l, sorted([(a, b, 14 - 8 * i / 30.0) for i, (a, b) in enumerate(pts)], key=lambda p: p[1]), BK, light, seed, .8)
    trunk(l, [(x, y - 8, 14), (x, y + 1, 24)], BK, light, seed + 1, .5)
    for lm in limbs: stroke(l, bez(lm, 16), BK[2], 3); stroke(l, bez(lm, 16), BK[1], 1)
    r = np.random.RandomState(seed)
    for i, (px, py, rx, ry) in enumerate(pads):
        l.clump(px, py, rx, ry, list(cols[1:]), seed * 3 + i, light, 3); l.clump(px + rx * .22 * light, py - ry * .28, rx * .6, ry * .55, list(cols[:4]), seed * 5 + i, light, 2)
        for k in range(int(rx)): a, b = px + r.randint(-int(rx) - 5, int(rx) + 6), py + r.randint(-int(ry) - 4, int(ry) + 9); l.rect(a, b, 2, 1, cols[1 + r.randint(0, 3)])

def fox(l, x, yb, face=1):
    """a stone fox sitting on a pedestal, looking towards `face` (+1 right)"""
    ST = ['#dfe4ff', '#a9aed8', '#777ba8', '#50527c', '#333456']; f = face
    l.rect(x - 14, yb - 5, 28, 5, ST[3]); l.rect(x - 14, yb - 5, 28, 1, ST[1]); l.rect(x - 11, yb - 20, 22, 15, ST[2]); l.rect(x + 5, yb - 20, 6, 15, ST[1]); l.rect(x - 11, yb - 20, 4, 15, ST[3]); l.rect(x - 13, yb - 24, 26, 4, ST[2]); l.rect(x - 13, yb - 24, 26, 1, ST[0])
    note(l, x, yb - 17, ST[4])
    y = yb - 24
    def P(pts, c): l.poly([(x + a * f, y + b) for a, b in pts], c)
    P([(-9, 0), (-15, -5), (-16, -16), (-12, -25), (-8, -28), (-9, -20), (-7, -12), (-6, -4)], ST[2]); P([(-12, -25), (-8, -28), (-9, -21), (-12, -18)], ST[0])
    P([(-9, 0), (-9, -8), (-4, -15), (0, -23), (8, -23), (9, -14), (8, 0)], ST[2]); P([(3, -22), (8, -23), (9, -14), (7, -9), (4, -12)], ST[1]); P([(-9, 0), (-8, -9), (-2, -10), (2, -4), (2, 0)], ST[3]); P([(-7, -9), (-2, -11), (1, -7), (-3, -8)], ST[1])
    P([(3, -13), (5, -13), (5, 0), (3, 0)], ST[3]); P([(6, -13), (9, -13), (9, 0), (6, 0)], ST[1]); P([(5, -2), (11, -2), (11, 0), (5, 0)], ST[1])
    P([(-1, -23), (0, -31), (4, -34), (9, -32), (16, -27), (15, -25), (9, -24), (5, -21)], ST[1]); P([(0, -30), (1, -41), (5, -33)], ST[2]); P([(5, -33), (9, -41), (10, -31)], ST[1]); P([(7, -34), (8, -38), (9, -33)], ST[3])
    P([(9, -32), (16, -27), (12, -27), (8, -29)], ST[0]); l.rect(x + 8 * f, y - 29, 2, 1, ST[4]); l.rect(x + 15 * f, y - 27, 2, 2, ST[4])
    P([(-1, -23), (9, -24), (10, -19), (6, -15), (1, -19)], '#c8404c'); P([(1, -21), (9, -22), (7, -18)], '#ef6a5c')

def bamboo3():
    L = 1   # the moon is to the right
    yy, xx = grid()
    sky = Layer(); sky.sky([(0, '#0b1038'), (.3, '#1c2260'), (.55, '#3a3f86'), (.72, '#6a64a8'), (1, '#8a7cb8')], 0, 200, 1.0, 26); sky.stars(9, 130, 130)
    mx, my, mr = 278, 80, 52
    sky.light(mx, my, 124, '#9a9ae0', .7, 7); sky.ell(mx, my, mr, mr, '#fff4d0')
    d = np.hypot(xx - mx, yy - my); disc = d <= mr
    sky.mask(disc & (np.hypot(xx - mx - 7, yy - my + 6) > mr - 3), '#e8d4c4'); sky.mask(disc & (noise2(5, W, H, 22, 18) > .22) & (d < mr - 3), '#f2e2c0'); sky.mask(disc & (noise2(5, W, H, 22, 18) > .5) & (d < mr - 6), '#e4cfb8'); sky.mask(disc & (d > mr - 2) & (xx - mx + (my - yy) > 0), '#fffef4')
    for a, b, q in ((258, 62, 6), (300, 98, 8), (286, 50, 3), (250, 102, 4), (312, 74, 3)): sky.ell(a, b, q, q * .85, '#dcc6b4'); sky.ell(a + 1, b + 1, q - 1.5, q * .85 - 1.5, '#ecdabc')
    CL = ['#8a80bc', '#5c5898', '#44427e', '#32336a', '#282a5c']
    for x, y, w, h, k in ((70, 56, 100, 10, 5), (452, 44, 80, 9, 13)): sky.cloud(x, y, w, h, CL, k, L)
    for cy_, x0, x1, c in ((111, 292, 372, '#6a68a8'), (116, 318, 410, '#54569a'), (121, 300, 350, '#46488a'), (63, 196, 246, '#5c5a9c'), (67, 214, 262, '#4a4a8c')):   # thin clouds drifting across the moon
        for x in range(x0, x1):
            q = (x - x0) / (x1 - x0); th = int(round(math.sin(math.pi * q) * 3.4 + math.sin(x / 5.0) * .7))
            if th > 0: sky.rect(x, cy_ - th // 2, 1, th, c); sky.put(x, cy_ - th // 2, mix(c, '#fff4d0', .35))
    # ---- far: blue ridges with mist lying in the valley
    far = Layer()
    far.ridge(166, 62, 110, 31, ['#6f72b4', '#5a5ea2', '#484c8e', '#3a3e7a'], L, floor=200)
    far.ridge(178, 40, 66, 8, ['#4e5694', '#3e4682', '#323a70', '#283060'], L, floor=200)
    def mist(l, y, th, cols, seed):
        top = y + noise1(seed, W, 70) * 7; m = (yy >= top[None, :]) & (yy < top[None, :] + th + noise1(seed + 1, W, 40)[None, :] * 4)
        chk = (xx + yy) % 2 == 0; l.mask(m, cols[1]); l.mask(m & (yy < top[None, :] + 2), cols[0]); l.mask(m & (yy > top[None, :] + th * .55), cols[2])
        l.mask((yy >= top[None, :] - 2) & (yy < top[None, :]) & chk, cols[0]); l.mask(m & (yy >= top[None, :] + 2) & (yy < top[None, :] + 4) & chk, cols[0]); l.mask((yy >= top[None, :] + th) & (yy < top[None, :] + th + 5) & chk, cols[2])
    mist(far, 148, 9, ['#b4a8da', '#958cc6', '#7a76b4'], 3)
    for i in range(60): x = i * 8 + (i * 13) % 7; far.pine(x, 188 - (i * 29) % 13, 16 + (i * 7) % 12, ['#3a4880', '#2c3a6c', '#222c58'], ['#222c58'] * 3, i, L)
    mist(far, 176, 12, ['#a498cc', '#8880ba', '#6c68a6'], 11)
    far.rect(0, 186, W, 20, '#3a3a70')
    # ---- mid: the pagoda on its terrace
    mid = Layer(); RF = ['#8a92d0', '#565c9c', '#3a3e76', '#282a58', '#181a3c']; WL = ['#c8606c', '#984058', '#702c4c', '#4c1e40', '#2e1232']
    px, base = 204, 180
    def roof(cy, half):
        pts = [(px - half * .5, cy - 11), (px + half * .5, cy - 11)] + bez([(px + half * .52, cy - 10), (px + half * .68, cy - 1), (px + half + 5, cy - 5)], 10) + [(px + half + 2, cy), (px + half * .6, cy + 3), (px - half * .6, cy + 3), (px - half - 2, cy)] + bez([(px - half - 5, cy - 5), (px - half * .68, cy - 1), (px - half * .52, cy - 10)], 10)
        m = mid.polymask(pts); mid.shade(m, np.clip(.45 - (xx - px) / (half * 3.2) + (yy - (cy - 5)) / 26.0, 0, .999), RF)
        for x in range(int(px - half + 4), int(px + half - 2), 5): mid.mask(m & (xx == x) & (yy > cy - 8), RF[3])
        mid.mask(m & ~np.roll(m, 1, 0), RF[0]); mid.rect(px - half + 1, cy + 1, half * 2 - 1, 2, RF[4]); mid.rect(px - half * .5, cy - 12, half + 1, 2, RF[3]); mid.rect(px - half * .5, cy - 12, half + 1, 1, RF[1])
        for s_ in (-1, 1): mid.line(px + s_ * (half + 3), cy - 2, px + s_ * (half + 3), cy + 3, '#e0b060'); mid.rect(px + s_ * (half + 3) - 1, cy + 3, 3, 3, '#ffd880')
    y = base
    for i, (half, wall, hh) in enumerate(((56, 36, 21), (48, 30, 14), (41, 25, 13), (34, 20, 12), (27, 15, 11))):
        mid.rect(px - wall, y - hh, wall * 2 + 1, hh, WL[2]); mid.rect(px + wall - wall * .5, y - hh, wall * .5 + 1, hh, WL[1]); mid.rect(px - wall, y - hh, 3, hh, WL[3])
        for x in range(px - wall + 2, px + wall, max(7, wall // 3)): mid.rect(x, y - hh, 2, hh, WL[0] if x > px else WL[1]); mid.rect(x + 2, y - hh, 1, hh, WL[4])
        wh = hh - 7 if i else hh - 5
        for dx in ((-18, 0, 18) if i == 0 else (-11, 9) if i < 3 else (0,)):
            wx = px + dx - 4; mid.rect(wx - 1, y - wh - 1, 10, wh + 1, WL[4]); mid.rect(wx, y - wh, 8, wh, '#ffc868'); mid.rect(wx, y - wh, 8, 2, '#fff0b0'); mid.rect(wx + 3, y - wh, 1, wh, WL[3]); mid.light(wx + 4, y - wh // 2, 13, '#ffb050', .4, 3)
        if i: mid.rect(px - wall - 5, y - 4, wall * 2 + 11, 1, '#d0909c'); [mid.rect(x, y - 3, 1, 3, WL[1]) for x in range(px - wall - 5, px + wall + 7, 5)]
        y -= hh; mid.rect(px - wall, y, wall * 2 + 1, 3, WL[4]); roof(y - 1, half); y -= 11
    mid.rect(px - 1, y - 30, 3, 30, '#8a6838'); mid.rect(px, y - 30, 1, 30, '#ffe090')
    for k in range(5): w = 11 - k; mid.rect(px - w // 2, y - 5 - k * 4, w + 1, 2, '#e8b860'); mid.rect(px - w // 2, y - 4 - k * 4, w + 1, 1, '#7a5030')
    mid.ell(px, y - 32, 3, 3, '#fff0b0')
    # the terrace and its steps
    S = ['#b4b8e4', '#8488b8', '#60628e', '#44446c', '#2c2c4c']
    mid.rect(px - 72, base, 145, 17, S[3]); mid.rect(px - 72, base, 145, 2, S[0]); mid.rect(px - 72, base + 2, 145, 1, S[2])
    for j, row in enumerate(range(base + 3, base + 17, 7)):
        for x in range(px - 72 + j * 7, px + 72, 15): mid.rect(x, row, 1, 6, S[4]); mid.rect(x + 1, row, 12, 1, S[2])
    for k in range(6):
        w = 38 + k * 5; yk = base + k * 3; mid.rect(px - w / 2, yk, w, 3, S[2]); mid.rect(px - w / 2, yk, w, 1, S[0]); mid.rect(px - w / 2, yk + 2, w, 1, S[4]); mid.rect(px - w / 2 - 3, yk, 3, 3, S[3]); mid.rect(px + w / 2, yk, 3, 3, S[1])
    fox(mid, px - 66, 199, 1); fox(mid, px + 66, 199, -1)
    # cherry trees on both sides
    cherry(mid, (78, 199), [(78, 199), (68, 170), (88, 150), (76, 112)], [[(80, 148), (100, 136), (116, 118)], [(77, 130), (56, 122), (44, 104)]], [(76, 98, 30, 19), (46, 108, 23, 15), (108, 116, 23, 14), (64, 126, 19, 11), (96, 88, 20, 13), (122, 132, 14, 9)], 7)
    cherry(mid, (378, 199), [(378, 199), (390, 168), (366, 148), (380, 108)], [[(372, 146), (350, 136), (336, 118)], [(380, 128), (406, 120), (418, 102)]], [(380, 94, 32, 20), (416, 104, 25, 16), (342, 116, 24, 15), (398, 124, 18, 11), (356, 84, 19, 12), (326, 134, 13, 9)], 11)
    for x, y_ in ((112, 164), (298, 164)):
        mid.rect(x - 2, y_ - 8, 3, 199 - y_ + 8, '#2a1c38'); mid.rect(x, y_ - 8, 1, 199 - y_ + 8, '#6a5070'); ix = x + (7 if x < px else -7); mid.line(x, y_ - 7, ix, y_ - 7, '#2a1c38', 2); lantern(mid, ix, y_ - 5, 6, 22, .55)
    mid.rect(0, 197, W, 5, '#3c3c68')
    # ---- near: the paved court
    near = Layer(); G = ['#8a8cc0', '#6a6ca2', '#545688', '#424470', '#32345a', '#222444', '#16182e']
    m = yy >= 198
    near.shade(m, np.clip(.34 + np.clip((yy - 222) / 55.0, 0, 1) * .34 + noise2(51, W, H, 60, 8) * .1, 0, .999), G, .25); near.mask((yy >= 197) & (yy < 199), G[0])
    r = np.random.RandomState(52)
    for j, y in enumerate((203, 212, 223, 236, 251)):
        h = 8 + j * 3
        near.rect(0, y + h, W, 1, G[3] if y < 222 else G[5])
        for x in range(-20 + (j % 2) * 21, W, 40 + j * 9): sl = (x - 240) * h / 160.0; near.line(x, y + 1, x + sl, y + h, G[3] if y < 222 else G[5]); near.rect(x + 3, y + 1, 9 + j * 3 + r.randint(0, 8), 1, G[2])
    for i in range(200):
        x = r.randint(0, W); y = 224 + int(r.rand() * 44); near.rect(x, y, 2, 1, ['#f0a8cc', '#c880b4', '#8a5c98'][r.randint(3)])
    for x in (78, 378):
        for i in range(90): a = x + int(r.normal() * 22); b = 200 + int(abs(r.normal()) * 14); near.rect(a, b, 2, 1, ['#e0a0c8', '#a870ac'][r.randint(2)])
    near.light(112, 204, 60, '#ff9a50', .34, 4, 12); near.light(298, 204, 60, '#ff9a50', .34, 4, 12); near.light(204, 204, 70, '#ffc870', .26, 4, 16)
    for x, y in ((44, 228), (438, 232)):
        shadow(near, x, y + 1, 20, 4, '#0c0c28', .6); stone_lantern(near, x, y, 1.1); near.tint(near.ellmask(x, y - 20, 24, 30) & ~near.ellmask(x, y - 33, 5, 5), '#3a3c80', .35); near.light(x, y - 33, 30, '#ffc060', .6, 4)
    for x, y, h, s_ in ((22, 244, 18, 1), (66, 232, 10, 2), (458, 246, 20, 3), (414, 236, 11, 4), (150, 258, 9, 5), (330, 252, 10, 6)): near.tuft(x, y, h, ['#7a7cb4', '#565a92', '#3a3e70', '#282c54'], s_, 12)
    # ---- fg: blossom boughs overhead, dark rocks below
    fg = Layer(); PK = ['#c878ac', '#94528c', '#663a74', '#442a5c', '#2c1c46']
    for side, x0 in ((1, 0), (-1, 479)):
        stroke(fg, bez([(x0 - side * 4, 2), (x0 + side * 34, 26), (x0 + side * 80, 10)], 20), '#1c1030', 5); stroke(fg, bez([(x0 + side * 24, 16), (x0 + side * 22, 40), (x0 + side * 34, 48)], 12), '#1c1030', 2)
        for i, (a, b, rx, ry) in enumerate(((10, 8, 34, 18), (48, 0, 30, 14), (76, 8, 14, 9), (6, 34, 20, 16), (34, 50, 12, 9), (32, 24, 18, 11))): fg.clump(x0 + side * a, b, rx, ry, PK, 60 + i + side * 7, L, 3)
    for pts, s_ in (([(-4, 270), (-4, 236), (16, 240), (34, 254), (52, 258), (62, 270)], 71), ([(484, 270), (484, 232), (462, 242), (446, 256), (428, 260), (420, 270)], 72)):
        m = fg.polymask(pts); facets(fg, m, ['#54568a', '#38386a', '#28284e', '#1b1b38', '#111126'], s_, 15, 1.0); fg.mask(m & ~np.roll(m, 1, 0), '#8a8cc8')
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'bamboo1': bamboo1, 'bamboo2': bamboo2, 'bamboo3': bamboo3}
META = {'bamboo1': dict(ambient='petals', glow='#ffc48a'), 'bamboo2': dict(ambient='leaves', glow='#e4f7a8'), 'bamboo3': dict(ambient='petals', glow='#c8c4ff')}
if __name__ == '__main__': run(ALL, META)
