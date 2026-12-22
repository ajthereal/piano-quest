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

def pointed(x, y0, y1, w):
    """mask of a tall pointed window: x middle, y0 the tip, y1 the sill"""
    hh = w * .9; k = np.clip((YY - y0) / hh, 0, 1); half = w / 2 * np.sqrt(np.clip(1 - (1 - k) ** 2, 0, 1))
    return (np.abs(XX - x + .5) <= half) & (YY >= y0) & (YY < y1)

GLASS = ('#ff6a8a', '#ffb24a', '#ffe478', '#62d8a0', '#4cc4f4', '#7a7cf0', '#c070e8')

def stained(l, x, y0, y1, w, seed, bright=1.0):
    r = np.random.RandomState(seed)
    l.mask(pointed(x, y0 - 6, y1 + 3, w + 12), '#8c96cc'); l.mask(pointed(x, y0 - 4, y1 + 3, w + 8), '#4a4c86'); l.mask(pointed(x, y0 - 1, y1 + 1, w + 2), '#1c1a44')
    m = pointed(x, y0, y1, w)
    # panes: two lancets of diamonds under a round rose
    u = (XX - x + 64); v = (YY - y0); a = (u + v) // 7; b = (u - v + 700) // 7
    for i, c in enumerate(GLASS):
        cell = ((a * 3 + b * 5 + seed) % len(GLASS)) == i; l.mask(m & cell, c)
    l.mask(m & (((u + v) % 7 == 0) | ((u - v + 700) % 7 == 0)), '#2a2256')
    cy = y0 + w * .62; rr = w * .34
    l.ell(x, cy, rr + 2, rr + 2, '#1c1a44')
    for i in range(8):
        an = i * math.pi / 4; l.poly([(x, cy), (x + math.cos(an) * rr, cy + math.sin(an) * rr), (x + math.cos(an + .7) * rr, cy + math.sin(an + .7) * rr)], GLASS[(i + seed) % len(GLASS)])
    l.ell(x, cy, rr * .34, rr * .34, '#fff6d8')
    l.rect(x - 1, cy + rr + 2, 2, y1 - cy - rr - 2, '#1c1a44')
    for yy in range(int(cy + rr + 16), int(y1), 24): l.rect(x - w / 2, yy, w, 2, '#1c1a44')
    l.tint(m & (XX < x - w * .1) & ((XX - x) * .9 + (YY - y0) * .35 > -w * .1), '#ffffff', .22)
    l.rect(x - w / 2 - 7, y1 + 3, w + 14, 4, '#aab4e4'); l.rect(x - w / 2 - 7, y1 + 6, w + 14, 2, '#3c3c74'); icicles(l, x - w / 2 - 6, x + w / 2 + 4, y1 + 8, seed, big=7)

def column_stone(l, x, y0, y1, w, cols, light=-1):
    cyl(l, x - w / 2, y1, w, y1 - y0, cols, light)
    for yy, k in ((y0, 4), (y0 + 6, 2), (y1 - 10, 2), (y1 - 4, 4)): cyl(l, x - w / 2 - k, yy + 5, w + 2 * k, 5, cols, light); l.rect(x - w / 2 - k, yy + 5, w + 2 * k, 1, cols[-1])

def icepipe(l, x, ybot, h, w, cols=('#f4fdff', '#c4ecfc', '#8cc8f0', '#5c98d8', '#3c6cb4', '#2c4c90')):
    """one organ pipe of clear ice with a pointed foot, a mouth and a cap"""
    hi, a, b, c, d, e = cols; x, w = int(x), int(w); top = int(ybot - h)
    cyl(l, x, ybot - 10, w, h - 10, [hi, a, b, c, d], -1)
    l.poly([(x, ybot - 10), (x + w, ybot - 10), (x + w / 2 + 2, ybot), (x + w / 2 - 2, ybot)], c); l.poly([(x, ybot - 10), (x + w * .4, ybot - 10), (x + w / 2 - 1, ybot), (x + w / 2 - 2, ybot)], a)
    my = ybot - 24; l.rect(x, my - 1, w, 2, d); l.poly([(x + 2, my + 6), (x + w / 2, my), (x + w - 2, my + 6)], e); l.rect(x + 2, my + 6, w - 3, 1, hi)
    l.rect(x, top, w, 2, hi); l.rect(x - 1, top - 2, w + 2, 2, a); l.rect(x + w * .24, top + 6, 1, max(2, h * .4), '#ffffff')

def candles(l, x, y, hs, seed, glow_r=26):
    """a stand of candles; y is the floor"""
    n = len(hs); w = n * 6
    l.rect(x - w / 2 - 1, y - 4, w + 2, 2, '#c89a58'); l.rect(x - w / 2 - 1, y - 4, w + 2, 1, '#f0d088'); l.rect(x - 1, y - 4, 3, 5, '#8a6440'); l.rect(x - 5, y, 11, 2, '#6a4830')
    for i, h in enumerate(hs):
        cx = x - w / 2 + 2 + i * 6; l.rect(cx, y - 4 - h, 3, h, '#f4e8d8'); l.rect(cx + 2, y - 4 - h, 1, h, '#b8a0b8'); l.rect(cx, y - 4 - h, 3, 1, '#ffffff'); l.put(cx + 1, y - 5 - h, '#4a2a3a')
        l.ell(cx + 1, y - 8 - h, 2, 3, '#ffb040'); l.rect(cx + 1, y - 9 - h, 1, 3, '#fff6c0')
    l.light(x, y - 8 - max(hs), glow_r, '#ffb860', .5, 4)

def frost2():
    sky = Layer(); sky.sky([(0, '#0e0c2a'), (.4, '#1e1c4c'), (.75, '#34346c'), (1, '#484c84')], 0, 196, 1.0, 20)
    far = Layer()
    # the stone wall and its blind arches
    far.rect(0, 0, W, 198, '#3a3870')
    v = .3 + np.abs(XX - 240) / 560 + np.clip((120 - YY) / 240, 0, 1) * .8 + noise2(3, W, H, 26, 18) * .08; grad(far, rectm(0, 0, W, 198), ['#4c4c8c', '#423f7e', '#3a3670', '#2e2a60', '#222050', '#181640'], v, .2)
    r = np.random.RandomState(8)
    for j, y in enumerate(range(20, 198, 12)):
        for x in range(-20 + (j % 2) * 16, W, 32):
            if r.rand() < .55: far.tint(rectm(x, y, 31, 1), '#141238', .4); far.tint(rectm(x, y + 1, 1, 11), '#141238', .4)
    # the ribs of the vault
    for x0, x1 in ((-60, 90), (90, 390), (390, 540)):
        cx = (x0 + x1) / 2; half = (x1 - x0) / 2; rise = 70 if half > 100 else 46
        pts = [(cx - half + half * 2 * i / 80, 62 - rise * (1 - abs(i / 40 - 1) ** 1.7)) for i in range(81)]
        far.poly(pts + [(x, y + 7) for x, y in pts[::-1]], '#201e48'); far.poly([(x, y - 1) for x, y in pts] + [(x, y + 2) for x, y in pts[::-1]], '#646aac')
    far.rays(52, 80, '#b8a0ff', 3, 4, .5, 190, math.pi / 2 - .55, .2); far.rays(428, 80, '#90c8ff', 5, 4, .5, 190, math.pi / 2 + .55, .2)
    mid = Layer()
    for x, sd in ((52, 2), (428, 5)): stained(mid, x, 42, 152, 36, sd)
    for x, sd in ((112, 4), (368, 1)): stained(mid, x, 66, 138, 22, sd)
    for x in (52, 428): mid.light(x, 96, 56, '#c8b0ff', .2, 3, 80)
    # the organ: a case of dark wood and gold round pipes of ice
    WD = ('#8a78b0', '#5c4a8c', '#44346c', '#2e2250', '#1e1638'); GD = ('#fff0b0', '#e8c070', '#a87c4c')
    mid.poly([(146, 172), (146, 78), (168, 66), (190, 78), (190, 62), (216, 50), (240, 22), (264, 50), (290, 62), (290, 78), (312, 66), (334, 78), (334, 172)], WD[3])
    for x0, x1, top, base in ((148, 188, 80, 164), (192, 214, 66, 150), (218, 262, 48, 150), (266, 288, 66, 150), (292, 332, 80, 164)):
        mid.rect(x0, top, x1 - x0, base - top, WD[4])
    def group(x0, w, hs, base):
        for i, h in enumerate(hs): icepipe(mid, x0 + i * (w + 1), base, h, w)
    group(149, 7, (70, 78, 84, 78, 70), 160); group(293, 7, (70, 78, 84, 78, 70), 160)
    group(193, 6, (72, 66, 60), 146); group(267, 6, (60, 66, 72), 146)
    group(219, 8, (78, 90, 102, 90, 78), 148)
    # gold crests over each tower of pipes
    for cx, y, half in ((168, 72, 24), (312, 72, 24), (240, 40, 28)):
        mid.poly([(cx - half, y + 6), (cx, y - 12), (cx + half, y + 6), (cx + half - 7, y + 6), (cx, y - 5), (cx - half + 7, y + 6)], GD[1]); mid.line(cx - half, y + 5, cx, y - 12, GD[0], 2); mid.line(cx, y - 12, cx + half, y + 5, GD[2], 2)
        mid.ell(cx, y - 15, 3, 3, GD[1]); mid.ell(cx - 1, y - 16, 1.4, 1.4, '#ffffff')
    for x in (146, 190, 290, 334):
        mid.rect(x - 3, 74, 6, 98, WD[1]); mid.rect(x - 3, 74, 2, 98, WD[0]); mid.rect(x + 2, 74, 1, 98, WD[3]); mid.rect(x - 4, 70, 8, 4, GD[1]); mid.rect(x - 4, 70, 8, 1, GD[0]); mid.ell(x, 67, 3, 3, GD[1])
    # the keyboard loft
    mid.rect(142, 160, 196, 6, GD[1]); mid.rect(142, 160, 196, 1, GD[0]); mid.rect(142, 165, 196, 1, GD[2])
    mid.rect(146, 166, 188, 30, WD[2])
    for x in range(150, 330, 23): mid.rect(x, 170, 18, 22, WD[3]); mid.rect(x, 170, 18, 1, WD[4]); mid.rect(x, 191, 18, 1, WD[0]); mid.poly([(x + 3, 190), (x + 3, 178), (x + 9, 172), (x + 15, 178), (x + 15, 190)], WD[4])
    mid.rect(206, 164, 68, 22, WD[1]); mid.rect(206, 164, 68, 1, WD[0])
    for j, y in enumerate((168, 177)):
        mid.rect(210 + j * 0, y, 60, 6, '#eef4ff'); mid.rect(210, y + 5, 60, 1, '#8890c0')
        for i in range(29):
            x = 212 + i * 2
            if i % 7 not in (2, 6): mid.rect(x, y, 1, 4, '#241c48')
    mid.rect(144, 196, 192, 3, WD[4])
    icicles(mid, 143, 204, 166, 5, big=10); icicles(mid, 276, 336, 166, 6, big=10)
    mid.light(240, 104, 92, '#8cd8ff', .26, 4)
    # columns stand in front of the wall
    CO = ['#a8b0e0', '#8488c4', '#6a6cac', '#525294', '#3c3a78']
    for x in (84, 396):
        shadow(mid, x + 9, 120, 9, 90, '#14123a', .3); column_stone(mid, x, 40, 197, 17, CO)
        for yy in range(62, 182, 11): mid.tint(rectm(x - 8, yy, 17, 1), '#1c1a48', .3)
    for x in (10, 470): column_stone(mid, x, 26, 199, 24, CO)
    near = Layer()
    # floor of big tiles in perspective
    FL = ['#9498cc', '#8084ba', '#6c6ea8', '#585894', '#46447c', '#343262']
    vp, hz = 240, 150
    d = 1.0 / np.maximum(YY - hz, 1); u = (XX - vp) * d * 100; z = d * 1000
    cell = (np.floor(u / 44) + np.floor(z / 4.2)).astype(int) % 2
    fm = YY >= 196
    grad(near, fm, FL, .2 + cell * .2 + np.clip((YY - 214) / 56, 0, 1) * .34 + np.abs(XX - 240) / 900, .2)
    edge = (np.floor(u / 44) != np.roll(np.floor(u / 44), 1, 1)) | (np.floor(z / 4.2) != np.roll(np.floor(z / 4.2), 1, 0))
    near.tint(fm & edge, '#1c1a48', .34)
    near.rect(0, 196, W, 1, '#c4c8f0'); near.rect(0, 197, W, 1, '#54548c')
    # colour thrown from the windows across the floor: a slanted pane of light for each, in small coloured squares
    for x0, lean, sd, wd in ((34, 1.1, 2, 34), (126, .7, 4, 20), (354, -.7, 1, 20), (446, -1.1, 5, 34)):
        t = (YY - 201) / 46.0; u = XX - (x0 + lean * t * 52); half = wd / 2 * (1 + t * .5); m = (t >= 0) & (t < 1) & (np.abs(u) < half * np.clip((1 - t) * 3, 0, 1) ** .5)
        cell = (np.floor((u + 60) / 9) + np.floor(t * 4) * 2 + sd).astype(int) % 7
        for i, c in enumerate(GLASS): near.tint(m & (cell == i) & (np.abs((u + 60) % 9 - 4.5) < 3.6) & (np.abs((t * 4) % 1 - .5) < .41), c, .34)
    # the carpet to the keys
    cm = near.polymask([(212, 196), (268, 196), (330, 270), (150, 270)]); near.tint(cm, '#3c6cc0', .5); 
    for a, b in ((212, 150), (268, 330)): near.line(a, 196, b, 270, '#d8c080', 2); near.line(a + (6 if a < 240 else -6), 196, b + (14 if a < 240 else -14), 270, '#9a80a0', 1)
    for x in (130, 350):
        shadow(near, x + 6, 197, 14, 2.5, '#1a1844', .5); candles(near, x, 196, (12, 19, 25, 17, 10), x)
    # frost creeping in from the walls
    for cx, cy, rx, ry in ((0, 198, 46, 6), (480, 198, 50, 6), (84, 198, 18, 3), (396, 198, 18, 3)):
        k = near.ellmask(cx, cy, rx, ry) & (YY >= 195); near.tint(k & (noise2(cx + 5, W, H, 4) > -.2), '#e8f8ff', .75)
    fg = Layer()
    D = ['#54508c', '#35336a', '#232250', '#181640', '#100e2c']
    for x, s_ in ((12, 1), (468, -1)):
        # a pew end with a candle stand
        fg.rect(x - 24, 238, 48, 36, D[2]); fg.rect(x - 24, 238, 48, 3, D[0]); fg.ell(x, 238, 14, 8, D[2]); fg.ell(x, 236, 10, 5, D[1]); fg.rect(x - 18, 248, 36, 26, D[3])
        candles(fg, x + s_ * 34, 262, (14, 22, 16), 3, 30)
    for x, s_ in ((0, 1), (480, -1)):
        pts = [(x, -2), (x + s_ * 92, -2), (x + s_ * 66, 7), (x + s_ * 40, 13), (x + s_ * 20, 24), (x + s_ * 8, 46), (x, 52)]
        fg.poly(pts, D[3])
        for (a, b), (c, d) in zip(pts[1:], pts[2:]): fg.line(a, b, c, d, D[1], 2)
        for (a, b) in ((64, 7), (52, 10), (44, 11), (30, 17), (24, 21)): icicles(fg, x + s_ * a - 4, x + s_ * a + 4, b, a + 3, big=13 + a % 11)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'frost1': frost1, 'frost2': frost2}
META = {'frost1': dict(ambient='snow', glow='#d8ecff'), 'frost2': dict(ambient='dust', glow='#a8e0ff')}
if __name__ == '__main__': run(ALL)
