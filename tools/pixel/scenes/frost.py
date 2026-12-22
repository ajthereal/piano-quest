"""Frost Cathedral: 1 Snow Steps (pale day), 2 Organ Hall, 3 Bell Tower (night).   python3 tools/pixel/scenes/frost.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from kit2 import *

def snowpine(l, x, y, h, cols, snow, seed, light=-1):
    """a fir in tiers, each with a cap of snow on the lit side. cols: needles light, mid, dark. snow: light, mid, shade"""
    r = np.random.RandomState(seed); l.rect(x - 1, y - h * .14, 3, h * .14 + 1, '#4a4468'); n = max(3, int(h / 11)); base = y - h * .1; top = y - h
    for i in range(n):
        t = (i + 1) / n                      # widest tier first, so upper tiers lie over lower ones
        k = n - i; w = h * .3 * k / n + 3; yb = base - (base - top) * i / (n + .45); yt = yb - (base - top) / (n + .45) * 2.0
        if i == n - 1: yt = top
        jag = [(x - w, yb + 1), (x - w * .62, yb - 2), (x - w * .3, yb + 2), (x, yb - 1), (x + w * .34, yb + 2), (x + w * .66, yb - 2), (x + w, yb + 1)]
        l.poly([(x, yt)] + jag, cols[1])
        l.poly([(x, yt)] + [p for p in jag if (p[0] - x) * light >= 0], cols[0] if light else cols[1])
        l.poly([(x, yt + (yb - yt) * .25), (x - light * w, yb + 1), (x - light * w * .5, yb)], cols[2])
        sm = [(x, yt), (x + light * w * .86, yb - 2), (x + light * w * .55, yb - (yb - yt) * .2), (x + light * w * .3, yb - 3), (x, yb - (yb - yt) * .42), (x - light * w * .28, yb - (yb - yt) * .34), (x - light * w * .52, yb - (yb - yt) * .34)]
        l.poly(sm, snow[1]); l.line(x, yt, x + light * w * .86, yb - 2, snow[0], 2); l.line(x, yt + 2, x - light * w * .5, yb - (yb - yt) * .36, snow[2], 1)

def icicles(l, x0, x1, y, seed, cols=('#ffffff', '#c4e4f8', '#80b0e0'), big=8):
    r = np.random.RandomState(seed); x = x0
    while x < x1:
        h = r.randint(2, big); l.poly([(x, y), (x + 3, y), (x + 1, y + h)], cols[1]); l.line(x, y, x + 1, y + h - 1, cols[0]); l.put(x + 2, y + 1, cols[2]); x += r.randint(3, 7)

def cathedral(l, x, y, s, cols, win):
    """the cathedral far away. x, y: middle of its foot. cols: light, mid, shade, roof light, roof shade"""
    hi, md, dk, rl, rd = cols
    def tower(dx, w, h, spire):
        a = x + dx * s - w * s / 2; ww = w * s
        l.rect(a, y - h * s, ww, h * s, md); l.rect(a, y - h * s, ww * .36, h * s, hi); l.rect(a + ww * .72, y - h * s, ww * .28 + 1, h * s, dk)
        l.poly([(a - 1, y - h * s), (a + ww / 2, y - (h + spire) * s), (a + ww / 2, y - h * s)], rl); l.poly([(a + ww / 2, y - h * s), (a + ww / 2, y - (h + spire) * s), (a + ww + 1, y - h * s)], rd)
        l.rect(a + ww / 2, y - (h + spire) * s - 4 * s, 1, 4 * s, hi); l.rect(a + ww / 2 - 1, y - (h + spire) * s - 3 * s, 3, 1, hi)
        for j in (.82, .58):
            for u in (.24, .6): l.rect(a + ww * u, y - h * s * j, max(1, 2 * s), max(2, 7 * s), win); l.put(a + ww * u, y - h * s * j - 1, win)
    # nave roof and body
    l.rect(x - 26 * s, y - 32 * s, 52 * s, 32 * s, md)
    l.poly([(x - 28 * s, y - 32 * s), (x, y - 56 * s), (x, y - 32 * s)], rl); l.poly([(x, y - 32 * s), (x, y - 56 * s), (x + 28 * s, y - 32 * s)], rd)
    l.poly([(x - 13 * s, y - 34 * s), (x, y - 50 * s), (x + 13 * s, y - 34 * s)], md); l.line(x - 13 * s, y - 34 * s, x, y - 50 * s, hi)
    l.ell(x, y - 30 * s, 7 * s, 7 * s, dk); l.ell(x, y - 30 * s, 5.4 * s, 5.4 * s, win)
    for a in range(4): l.line(x - math.cos(a * .785) * 5 * s, y - 30 * s - math.sin(a * .785) * 5 * s, x + math.cos(a * .785) * 5 * s, y - 30 * s + math.sin(a * .785) * 5 * s, md)
    l.rect(x - 5 * s, y - 14 * s, 10 * s, 14 * s, dk); l.ell(x, y - 14 * s, 5 * s, 5 * s, dk)
    tower(-34, 16, 62, 34); tower(34, 16, 62, 34); tower(-19, 8, 40, 18); tower(19, 8, 40, 18)

def frost1():
    L = -1
    sky = Layer(); sky.sky([(0, '#6488c8'), (.34, '#90b4e2'), (.62, '#c2dcf2'), (1, '#f2eef6')], 0, 166, 1.0, 22); sky.sun(64, 44, 11, '#fffdf2', '#fff2d8', 66, 4, .5)
    C = ['#ffffff', '#eef2fc', '#d4def4', '#b4c4e8', '#9cb0de']
    for x, y, w, h, sd in ((150, 40, 80, 17, 4), (404, 34, 112, 25, 9), (356, 78, 58, 11, 15), (20, 98, 76, 13, 22), (112, 86, 40, 8, 27)): sky.cloud(x, y, w, h, C, sd, L)
    far = Layer(); air = '#c4daf2'
    far.ridge(150, 80, 96, 33, fade(ramp('#eef2fc', '#6274b8', 5, '#9cb2e2'), air, .42), L, snow=['#ffffff', '#cbd8f4'], floor=196)
    far.ridge(170, 40, 60, 8, fade(ramp('#f4f6fd', '#6274b8', 5, '#a4bae6'), air, .24), L, floor=200)
    mid = Layer()
    SN = ['#ffffff', '#eaf0fc', '#cfdcf5', '#aebfe8', '#8d9fd4']
    # the white mountain the stairs climb
    hillm = mid.polymask([(132, 200), (164, 172), (186, 160), (208, 136), (232, 126), (250, 114), (306, 114), (322, 128), (346, 136), (368, 160), (398, 176), (430, 200)])
    v = .12 + np.where(XX > 286 + (YY - 112) * .3, .38, 0) + noise2(41, W, H, 22, 9) * .22 + (YY - 112) / 300
    grad(mid, hillm, SN, v, .12)
    cathedral(mid, 278, 118, .86, ('#e8ecfa', '#b6c2e6', '#8290c4', '#8aa4dc', '#5a6cac'), '#ffd890')
    mid.ell(278, 119, 56, 4, SN[0]); mid.ell(294, 120, 40, 3, SN[2]); mid.light(278, 92, 34, '#fff0c8', .22, 3)
    # the wide stone steps, narrower as they climb
    y = 197.0; i = 0
    while y > 122:
        t = (197 - y) / 75; h = max(3, int(round(7 - t * 4.5))); w = 74 - 62 * t ** .85; cx = 258 + 20 * t ** 1.1
        mid.rect(cx - w, y - h, w * 2, h, '#8e9cc8'); mid.rect(cx - w, y - h, w * 2, 1, '#ffffff'); mid.rect(cx - w, y - h + 1, w * 2, max(1, h - 4), '#bccaec')
        mid.rect(cx + w * .55, y - h + 1, w * .45, h - 1, '#6878b0'); mid.rect(cx - w, y - 1, w * 2, 1, '#5c6aa2')
        for side in (-1, 1): mid.rect(cx + side * (w + 3) - 3, y - h - 3, 6, h + 3, '#aab8e0' if side < 0 else '#7c8abc'); mid.rect(cx + side * (w + 3) - 4, y - h - 5, 8, 2, '#ffffff')
        y -= h; i += 1
    for side, x in ((-1, 176), (1, 342)):
        mid.rect(x - 6, 166, 12, 32, '#9aaad8'); mid.rect(x - 6, 166, 4, 32, '#c8d4f0'); mid.rect(x + 3, 166, 3, 32, '#6e7cb0'); mid.rect(x - 8, 163, 16, 4, '#d8e2f8'); mid.ell(x, 160, 6, 5, '#ffd478'); mid.ell(x - 1, 159, 3, 2.5, '#fff6d0'); mid.rect(x - 4, 154, 9, 3, '#6e7cb0'); mid.rect(x - 2, 152, 5, 2, '#ffffff'); mid.light(x, 160, 20, '#ffcc70', .45, 4)
    top = mid.hill(178, 7, 110, 12, fade(SN, air, .06), L, texture=.14) if False else None
    for cx, cy, rx, ry in ((150, 200, 44, 14), (392, 201, 50, 16), (20, 196, 74, 24), (470, 194, 76, 28), (96, 204, 60, 10)):
        m = mid.ellmask(cx, cy, rx, ry) & (YY <= cy + 4); grad(mid, m, SN[:4], .5 + (XX - cx) / rx * .36 + (YY - cy) / ry * .55, .15)
    T = ('#5c8cb0', '#3f6894', '#2c4c7a'); TF = fade(T, air, .3); SC = ('#ffffff', '#e4ecfc', '#b4c6ee')
    for x, y, h in ((146, 176, 30), (164, 182, 22), (374, 172, 34), (356, 186, 24), (136, 190, 20)): snowpine(mid, x, y, h, TF, SC, x, L)
    for x, y, h in ((18, 190, 88), (48, 197, 58), (434, 190, 80), (464, 196, 100), (404, 198, 46)):
        shadow(mid, x + h * .22, y, h * .3, 4, '#7c8cd0', .45); snowpine(mid, x, y, h, T, SC, x + 5, L)
    near = Layer()
    G = ['#f8faff', '#e2eaf9', '#c6d3ee', '#a9b9e0', '#8c9ccc']
    m = YY >= 196 + noise1(5, W, 50)[None, :] * 1.2; grad(near, m, G, .2 + np.clip((YY - 226) / 44, 0, 1) * .3 + noise2(6, W, H, 90, 10) * .2, .2)
    # the paved way: big worn slabs with snow in the joints
    P = ['#a6b0d4', '#959fc6', '#848db6', '#6c74a0']
    near.rect(0, 199, W, 25, P[1]); r = np.random.RandomState(7); y = 199
    for j, h in enumerate((6, 8, 11)):
        x = -int(r.randint(0, 30))
        while x < W:
            w = int(r.randint(30, 50)) + j * 8; near.rect(x, y, w, h, P[int(r.randint(0, 3))]); near.rect(x, y, w, 1, '#c4cee8'); near.rect(x, y + h - 1, w, 1, P[3]); near.rect(x + w - 1, y, 1, h, P[3]); near.rect(x, y, 1, h, '#b4bedc'); x += w
        y += h
    for y0, sd in ((198, 3), (224, 4)):
        e = y0 + noise1(sd, W, 26)[None, :] * 3; near.mask((YY >= e - 1) & (YY < e + (2 if y0 < 210 else 5)), G[0]); near.mask((YY >= e + (2 if y0 < 210 else 5)) & (YY < e + (3 if y0 < 210 else 7)), G[3] if y0 > 210 else P[3])
    # soft drifts and footprints below
    for x, y, w, h in ((40, 258, 88, 9), (170, 247, 60, 6), (330, 264, 110, 10), (448, 244, 70, 7), (252, 276, 80, 10)):
        xx = np.arange(W); t = np.clip((xx - (x - w)) / (2 * w), 0, 1); crest = y - np.sin(t * math.pi) ** 1.2 * h + noise1(x, W, 30) * 1.2; k = ((t > 0) & (t < 1))[None, :]
        near.tint(k & (YY >= crest[None, :]) & (YY < crest[None, :] + 1.6), '#ffffff', .9)
        deep = (np.clip((t - .3) / .7, 0, 1) * math.pi); deep = np.sin(deep) * h * 1.1; near.tint(k & (YY >= crest[None, :] + 2) & (YY < crest[None, :] + 2 + deep[None, :]), '#8c9cd8', .34)
    for i in range(12):
        x, y = 190 + i * 11 + i * i // 8, 233 + (i % 2) * 5 + i * 1.6; near.ell(x, y, 2.6, 1.6, '#93a4d8'); near.rect(x - 2, y + 2, 5, 1, '#ffffff')
    # the frozen fountain
    fx, fy = 96, 195
    ST = ('#d8e0f6', '#a6b2da', '#6e7aaa')
    shadow(near, fx + 14, fy + 1, 38, 5, '#6c7cc0', .5)
    near.poly([(fx - 30, fy - 12), (fx + 30, fy - 12), (fx + 24, fy), (fx - 24, fy)], ST[1]); near.poly([(fx - 30, fy - 12), (fx - 14, fy - 12), (fx - 12, fy), (fx - 24, fy)], ST[0]); near.poly([(fx + 14, fy - 12), (fx + 30, fy - 12), (fx + 24, fy), (fx + 11, fy)], ST[2])
    near.ell(fx, fy - 13, 32, 5, ST[0]); near.ell(fx, fy - 13, 28, 3.4, '#8fd0f0'); near.ell(fx - 8, fy - 14, 12, 1.4, '#e8fbff')
    cyl(near, fx - 5, fy - 13, 10, 22, ['#e8eefc', ST[0], ST[1], ST[2]], L)
    near.poly([(fx - 17, fy - 39), (fx + 17, fy - 39), (fx + 8, fy - 32), (fx - 8, fy - 32)], ST[1]); near.poly([(fx - 17, fy - 39), (fx - 6, fy - 39), (fx - 4, fy - 32), (fx - 8, fy - 32)], ST[0]); near.ell(fx, fy - 40, 19, 3, '#eaf6ff'); near.ell(fx + 2, fy - 39, 15, 1.6, '#90c8f0')
    cyl(near, fx - 2, fy - 40, 5, 14, ['#e8eefc', ST[0], ST[2]], L)
    # water caught in the cold
    for side in (-1, 1):
        curve_pts = [(fx + side * t * 13, fy - 62 + (t * 1.9 - .75) ** 2 * 15 - 6) for t in np.linspace(0, 1, 12)]
        for (a, b), (c, d) in zip(curve_pts, curve_pts[1:]): near.line(a, b, c, d, '#a8dcf8', 3); near.line(a - 1, b - 1, c - 1, d - 1, '#f4fdff', 1)
    near.poly([(fx - 3, fy - 54), (fx, fy - 70), (fx + 3, fy - 54)], '#c8ecfc'); near.line(fx - 2, fy - 55, fx, fy - 68, '#ffffff')
    icicles(near, fx - 16, fx + 16, fy - 37, 3, big=11); icicles(near, fx - 30, fx + 28, fy - 10, 4, big=8)
    fg = Layer()
    for x, y, h, sd in ((2, 274, 104, 1), (32, 282, 62, 2), (478, 276, 92, 3), (450, 286, 56, 4)): snowpine(fg, x, y, h, ('#3c5c88', '#2a4068', '#1c2a4c'), ('#c8d8f8', '#9cb0e0', '#6c7cb4'), sd, L)
    for x, w in ((24, 80), (462, 90)): fg.ell(x, 274, w / 2 + 6, 13, '#aebce6'); fg.ell(x - 6, 273, w / 2 - 4, 9, '#cdd9f4')
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'frost1': frost1}
META = {'frost1': dict(ambient='snow', glow='#d8ecff')}
if __name__ == '__main__': run(ALL)
