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

ALL = {'bamboo1': bamboo1}
META = {'bamboo1': dict(ambient='petals', glow='#ffc48a')}
if __name__ == '__main__': run(ALL, META)
