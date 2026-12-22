"""Ember Peaks: 1 Ash Road (red dusk), 2 Lava Falls, 3 Crater Stage.   python3 tools/pixel/scenes/volcano.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from kit2 import *

def lava_line(l, pts, c=('#fff0a8', '#ff9a2e', '#d8421c'), t=2):
    for (a, b), (cc, d) in zip(pts, pts[1:]): l.line(a, b + 1, cc, d + 1, c[2], t)
    for (a, b), (cc, d) in zip(pts, pts[1:]): l.line(a, b, cc, d, c[1], max(1, t - 1))
    for i, ((a, b), (cc, d)) in enumerate(zip(pts, pts[1:])):
        if i % 2 == 0: l.line(a, b, (a + cc) / 2, (b + d) / 2, c[0], 1)

def crack(l, x, y, length, seed):
    """a fissure in the ground: a jagged molten line, widest in the middle, with thin side splits"""
    r = np.random.RandomState(seed); n = max(6, int(length / 6)); xs = x + np.linspace(0, length, n); ys = y + np.cumsum(r.choice([-1, 1], n) * r.uniform(1, 3.4, n)) * .8; w = np.sin(np.linspace(.1, math.pi - .1, n))
    l.light(x + length / 2, y, length * .6, '#ff6a2a', .3, 4, 9)
    pts = list(zip(xs, ys))
    for i, ((a, b), (c, d)) in enumerate(zip(pts, pts[1:])):
        t = int(2 + w[i] * 2.4); l.line(a, b, c, d, '#4a1c3c', t + 1)
    for i, ((a, b), (c, d)) in enumerate(zip(pts, pts[1:])): l.line(a, b, c, d, '#e2521e', 1 + int(w[i] > .6))
    for i, ((a, b), (c, d)) in enumerate(zip(pts, pts[1:])):
        if w[i] > .55: l.line(a, b, c, d, '#ffb050', 1)
    for i in range(2, n - 2, 3):
        d = r.choice([-1, 1]); ex, ey = xs[i] + r.uniform(4, 10), ys[i] + d * r.uniform(3, 7); mx, my = (xs[i] + ex) / 2 + 1, (ys[i] + ey) / 2 - d
        l.line(xs[i], ys[i], mx, my, '#a83220', 1); l.line(mx, my, ex, ey, '#5a1e34', 1)

def speaker(l, x, y, w, h, tilt, cols, broken=True, light=-1, seed=1):
    """a giant loudspeaker stuck in the ash. x, y: bottom middle. tilt: sideways lean per pixel of height. cols: light, face, side, dark, hole"""
    hi, face, side, dk, hole = cols; d = max(5, int(w * .24))
    P = lambda u, v: (x + u + v * tilt, y - v + u * tilt * .9)
    l.poly([P(w / 2, -8), P(w / 2 + d, -8 + d * .45), P(w / 2 + d, h + d * .45), P(w / 2, h)], side)
    l.poly([P(-w / 2, h), P(-w / 2 + d, h + d * .5), P(w / 2 + d, h + d * .45), P(w / 2, h)], hi)
    l.poly([P(-w / 2, -8), P(w / 2, -8), P(w / 2, h), P(-w / 2, h)], face)
    for a, b in ((P(-w / 2, -8), P(-w / 2, h)), (P(-w / 2, h), P(w / 2, h))): l.line(*a, *b, hi, 1)
    l.line(*P(w / 2, -8), *P(w / 2, h), dk, 1)
    cones = ((.64, .34), (.23, .15)) if h > 34 else ((.52, .34),)
    for i, (f, rr) in enumerate(cones):
        cx, cy = P(0, h * f); r = min(w * .38, h * rr * .8)
        l.ell(cx, cy, r + 2, r + 2, dk); l.ell(cx - 1, cy - 1, r + .5, r + .5, hi); l.ell(cx, cy, r, r, side); l.ell(cx + 1, cy + 1, r * .72, r * .72, hole); l.ell(cx, cy, r * .34, r * .34, face); l.ell(cx - r * .12, cy - r * .12, r * .16, r * .16, hi)
        if broken and i == 0: l.line(cx - r, cy - r * .5, cx - r * .1, cy, hole, 2); l.line(cx - r * .1, cy, cx + r * .2, cy + r, hole, 2)
    for u in (-w / 2 + 3, w / 2 - 4):
        for v in (h - 4,): a, b = P(u, v); l.rect(a, b, 2, 2, dk); l.put(a, b, hi)

def neck(l, x, y, h, lean, cols, seed, w=9, light=-1):
    """a rock shaped like the neck of a guitar, head and pegs on top. cols: light, mid, dark"""
    hi, md, dk = cols; P = lambda u, v: (x + u + lean * v, y - v)
    hh = h * .72
    l.poly([P(-w * .75, 0), P(w * .75, 0), P(w * .42, hh), P(-w * .42, hh)], md)
    l.poly([P(-w * .75, 0), P(-w * .28, 0), P(-w * .14, hh), P(-w * .42, hh)], hi)
    l.poly([P(w * .3, 0), P(w * .75, 0), P(w * .42, hh), P(w * .16, hh)], dk)
    l.poly([P(-w * .42, hh), P(w * .42, hh), P(w * .85, hh + h * .08), P(w * .65, h), P(w * .1, h - h * .04), P(-w * .6, h), P(-w * .85, hh + h * .09)], md)
    l.poly([P(-w * .42, hh), P(-w * .1, hh), P(-w * .2, h - 2), P(-w * .6, h), P(-w * .85, hh + h * .09)], hi)
    l.poly([P(w * .42, hh), P(w * .85, hh + h * .08), P(w * .65, h), P(w * .35, h - 2)], dk)
    for k in range(3):
        v = hh + h * .08 + k * h * .065
        for u, c in ((-w * .95, hi), (w * .95, dk)):
            a, b = P(u, v); l.rect(a - 2, b - 1, 4, 3, c); l.rect(a - (0 if u < 0 else 2), b, 3, 1, md)
    for u in (-w * .16, w * .14): l.line(*P(u, 5), *P(u * .8, h - 4), hi if u < 0 else '#e8a890', 1)
    v = 8; step = 11
    while v < hh - 3:
        a, b = P(0, v); ww = w * (.75 - .33 * v / hh); l.rect(a - ww, b, ww * 2, 1, dk); l.rect(a - ww, b - 1, ww * .9, 1, hi); v += step; step = max(5, step - 1)

def dead_tree(l, x, y, h, c, hi, seed, light=-1):
    r = np.random.RandomState(seed); tip = (x + r.uniform(-5, 5), y - h)
    mid = (x + r.uniform(-4, 4), y - h * .55)
    stroke(l, [(x, y), mid, tip], [max(3, h * .1), max(2, h * .065), 1], c)
    for k, (t, s) in enumerate(((.45, -1), (.62, 1), (.78, -1))):
        bx, by = (x + (mid[0] - x) * t / .55, y - h * t) if t < .55 else (mid[0] + (tip[0] - mid[0]) * (t - .55) / .45, y - h * t)
        ex, ey = bx + s * h * r.uniform(.2, .34), by - h * r.uniform(.1, .2)
        stroke(l, [(bx, by), ((bx + ex) / 2, by - h * .03), (ex, ey)], [max(2, h * .05), 2, 1], c)
        stroke(l, [((bx + ex) / 2, by - h * .03), ((bx + ex) / 2 + s * h * .03, by - h * .2)], [1.5, 1], c)
    l.line(x - max(3, h * .1) / 2, y, mid[0] - 2, mid[1], hi, 1)
    stroke(l, [(x, y - 3), (x - h * .12, y + 1)], [3, 1], c); stroke(l, [(x, y - 3), (x + h * .1, y + 1)], [3, 1], c)

def volcano1():
    L = -1
    sky = Layer(); sky.sky([(0, '#23102e'), (.3, '#4c1a42'), (.56, '#96303f'), (.78, '#e2603a'), (1, '#ffc066')], 0, 170, 1.0, 22)
    sky.stars(9, 26, 34, ('#d89ab0', '#9a5a80'))
    sky.sun(142, 140, 19, '#fff0b8', '#ff9a4a', 96, 6, .46)
    # long bars of dusk cloud across the sun
    r = np.random.RandomState(4)
    for cx, cy, w, h, cols in ((132, 139, 84, 3, ['#ffb060', '#b8443e']), (184, 112, 112, 4, ['#f07040', '#7a2644']), (34, 74, 118, 6, ['#b83c46', '#45163c']), (78, 101, 66, 3, ['#d0503f', '#63203f'])):
        for i in range(9):
            t = i / 8 * 2 - 1; px = cx + t * w * .46 + r.uniform(-4, 4); rx = w * (.2 - .11 * abs(t)) * r.uniform(.8, 1.25); ry = max(1.2, h * (1 - .6 * abs(t)) * r.uniform(.7, 1.3))
            sky.ell(px, cy + 1.5, rx, ry, cols[0]); sky.ell(px - 1, cy - .5, rx * .94, ry, cols[1])
    # smoke from the mountain: heaps lit from underneath
    S = ['#c25a4a', '#8a3446', '#5c2444', '#3e1938', '#2c122e']
    for cx, cy, rx, ry, sd in ((318, 66, 14, 10, 1), (330, 52, 21, 14, 2), (350, 40, 27, 17, 3), (378, 30, 33, 19, 4), (412, 22, 40, 20, 5), (450, 14, 44, 21, 6), (486, 8, 40, 20, 7), (308, 79, 9, 7, 8)):
        m = sky.ellmask(cx, cy, rx, ry)
        for dx, dy, k in ((-.7, .3, .55), (.6, .35, .5), (0, -.55, .66), (.75, -.2, .5), (-.5, -.4, .52)): m |= sky.ellmask(cx + rx * dx, cy + ry * dy, rx * k, ry * k)
        v = .62 - (YY - cy) / ry * .42 + (XX - cx) / rx * .1 + noise2(sd, W, H, 9, 7) * .13; grad(sky, m, S, v, .15)
    far = Layer(); air = '#c8503f'
    far.ridge(168, 40, 86, 5, fade(ramp('#8a3448', '#451a3c', 4), air, .34), L, floor=200, rough=.2)
    # the volcano
    def prof(x): return None
    cone = far.polymask([(172, 196), (216, 164), (248, 130), (272, 98), (284, 84), (294, 88), (304, 82), (316, 87), (330, 100), (356, 134), (390, 164), (436, 196)])
    cone |= far.polymask([(172, 196), (436, 196), (436, 200), (172, 200)])
    wob = noise2(21, W, H, 16, 12) * 10 + noise2(22, W, H, 5, 4) * 3
    side = XX - (300 + (YY - 84) * -.12) + wob
    v = np.where(side < 0, .12 + (YY - 84) / 260, .62 + (YY - 84) / 420) + noise2(23, W, H, 7, 26) * .16
    grad(far, cone, ['#a8465a', '#8c3450', '#702846', '#56203f', '#431a3a'], v, .12)
    for pts in ([(286, 86), (282, 98), (286, 108), (275, 122), (277, 132), (264, 148), (266, 158), (252, 176)], [(303, 85), (306, 100), (315, 112), (313, 126), (324, 140), (322, 154), (336, 170), (340, 186)], [(294, 89), (297, 104), (292, 118), (297, 134), (292, 148)], [(275, 122), (264, 130), (262, 140)], [(315, 112), (330, 122), (334, 132)]):
        for a, b in pts[1::2]: far.light(a, b, 11, '#ff6a30', .24, 3)
        lava_line(far, pts, ('#ffe08a', '#ff8a30', '#c23a28'), 2)
    far.ell(294, 86, 11, 3, '#ff8a30'); far.ell(294, 85, 7, 2, '#ffe59a'); far.light(294, 82, 46, '#ff8a3a', .7, 5, 30)
    for x, y, rx, ry in ((294, 79, 7, 6), (299, 71, 9, 8), (307, 70, 8, 7)): far.ball(x, y, rx, ry, ['#f08a50', '#c25a4a', '#8a3446'], (.1, 1))
    far.ridge(186, 22, 52, 12, fade(ramp('#8c3a4c', '#3c1838', 4), air, .2), L, floor=205, rough=.2)
    mid = Layer()
    A = ramp('#c07068', '#45203e', 6, '#7e3c52')
    top = mid.hill(176, 6, 130, 8, fade(A, air, .2), L, texture=.12)
    for x, y, h, ln, w in ((117, 188, 66, -.2, 11), (139, 189, 42, .18, 8), (364, 190, 60, .2, 11)): neck(mid, x, y, h, ln, ('#c9645c', '#8a3a50', '#4c1f40'), x, w, L)
    for x, y, h, sd in ((24, 190, 62, 3), (454, 192, 56, 9),): dead_tree(mid, x, y, h, '#2f1430', '#a04a50', sd, L)
    SP = ('#d8806a', '#7c4058', '#4f2646', '#34183a', '#1f0e2a')
    speaker(mid, 66, 188, 42, 58, -.17, SP, True, L, 1); speaker(mid, 406, 190, 46, 64, .14, SP, True, L, 2); speaker(mid, 205, 187, 20, 24, .26, SP, False, L, 3)
    for x, y, w in ((66, 188, 76), (406, 190, 82), (205, 188, 38)):
        mid.ell(x + 4, y + 3, w * .52, 7, A[3]); mid.ell(x - 4, y + 1, w * .42, 5, A[2]); mid.ell(x - 12, y - 1, w * .24, 3, '#c46a60')
    top2 = mid.hill(190, 3, 90, 14, A, L, texture=.14)
    for x, y, w, h in ((106, 195, 18, 9), (158, 193, 11, 5), (270, 194, 24, 9), (290, 195, 10, 5), (438, 196, 20, 8), (10, 197, 24, 11)): mid.rock(x, y, w, h, ['#d07a66', '#8c4458', '#5a2a48', '#3a1a3a'], x, L)
    near = Layer(); G = ramp('#b98480', '#3a1c38', 7, '#7a4a5c')
    m = YY >= 196 + noise1(31, W, 60)[None, :] * 1.5
    v = .24 + np.clip((YY - 224) / 46, 0, 1) * .56 + noise2(32, W, H, 110, 9) * .09
    grad(near, m, G, v, .25)
    # long drifts of ash: a light crest and a soft shadow below it
    for x, y, w, h in ((-30, 232, 190, 5), (150, 244, 170, 6), (300, 228, 150, 4), (250, 262, 260, 7), (20, 264, 150, 6), (60, 199, 100, 2), (250, 200, 130, 2)):
        xx = np.arange(W); t = (xx - x) / w; inside = (t > 0) & (t < 1); crest = y - np.sin(np.clip(t, 0, 1) * math.pi) ** 1.4 * h + noise1(x + 50, W, 34)[None, :][0] * 1.2
        k = inside[None, :] & (YY >= crest[None, :]) & (YY < crest[None, :] + 1.6 + h * .15); near.tint(k, '#e8a090', .42 if y > 222 else .25)
        k = inside[None, :] & (YY >= crest[None, :] + 2) & (YY < y + h * .55 * np.sin(np.clip(t, 0, 1) * math.pi)[None, :]); near.tint(k, '#4a2048', .26)
    # a big dish from a speaker lies in the ash, another sign of the lost band
    near.ell(384, 254, 22, 7, '#3c1a3a'); near.ell(382, 252, 20, 6, '#c07a72'); near.ell(383, 253, 15, 4, '#62304c'); near.ell(384, 254, 6, 2, '#9a5460'); near.rect(360, 256, 46, 3, G[4])
    r = np.random.RandomState(8)
    for i in range(380):
        q = r.rand(); y = int(199 + q * 70); x = r.randint(0, W); w = int(2 + q * 7); c = int(np.clip(1.7 + max(0, y - 224) / 46 * 3.4, 0, 5))
        if 201 <= y <= 221 and i % 3: continue
        near.rect(x, y, w, 1, G[c - 1]); near.rect(x + 1, y + 1, w, 1, G[c + 1])
    crack(near, 12, 240, 86, 5); crack(near, 188, 252, 74, 9); crack(near, 352, 234, 92, 14); crack(near, 290, 264, 50, 20)
    for x, y, w, h in ((128, 236, 26, 12), (148, 239, 12, 6), (314, 251, 30, 13), (456, 232, 22, 10), (60, 258, 34, 15), (232, 232, 10, 5)):
        shadow(near, x + 7, y, w * .7, 3, '#2a1030', .45); near.rock(x, y, w, h, ['#e0907a', '#9a5460', '#62304c', '#3c1a3a'], x, L)
    near.light(70, 190, 190, '#ff9050', .14, 4, 70)
    fg = Layer(); D = ['#54203c', '#33122e', '#210b24']
    for x, y, w, h in ((6, 276, 74, 34), (48, 280, 50, 22), (466, 278, 86, 38), (428, 282, 44, 20)):
        fg.rock(x, y, w, h, ['#8a3444', D[0], D[1], D[2]], x, L)
    dead_tree(fg, 476, 262, 104, D[2], D[0], 17)
    neck(fg, 20, 262, 58, -.14, ('#7a2e42', D[0], D[2]), 3, 10)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def column(l, x, top, bot, w, cols, glow=0, cap=True, seed=1):
    """one basalt column (a six sided prism): left face, front, right face and a flat top. cols: cap, left, front, right, seam"""
    cp, lf, fr, rt, seam = cols; x, top, bot, w = int(x), int(top), int(bot), int(w); a = max(2, int(w * .26))
    l.rect(x, top, a, bot - top, lf); l.rect(x + a, top + 2, w - 2 * a, bot - top - 2, fr); l.rect(x + w - a, top, a, bot - top, rt); l.rect(x + w - 1, top, 1, bot - top, seam); l.rect(x, top, 1, bot - top, seam)
    r = np.random.RandomState(seed); y = top + r.randint(12, 34)
    while y < bot - 4: l.rect(x + 1, y, a - 1, 1, seam); l.rect(x + a, y + 2, w - 2 * a, 1, seam); l.rect(x + w - a, y, a - 1, 1, seam); l.rect(x + a, y + 3, w - 2 * a, 1, lf); y += r.randint(18, 44)
    if cap: l.poly([(x, top), (x + a, top - 3), (x + w - a, top - 3), (x + w - 1, top), (x + w - a, top + 2), (x + a, top + 2)], cp); l.line(x + a, top + 2, x + w - a, top + 2, seam)

def wall(l, x0, x1, hfun, bot, w, cols, seed, step=None):
    r = np.random.RandomState(seed); x = x0; items = []
    while x < x1:
        ww = int(w * r.uniform(.75, 1.2)); items.append((x, int(hfun(x + ww / 2) + r.uniform(-12, 12)), ww)); x += ww - 1
    for i, (x, top, ww) in enumerate(sorted(items, key=lambda i: i[1])): column(l, x, top, bot, ww, cols, seed=seed + x)

def underlight(l, y0, y1, c, t):
    """lava light from below: a glaze that grows towards the bottom"""
    v = np.clip((YY - y0) / max(1, y1 - y0), 0, 1) * (YY <= y1 + 2); l.add(v ** 1.6, c, 6, t)

def fall(l, x, y0, y1, w0, w1, seed, hot=True):
    """a fall of lava: a bright core, darker edges, long streaks running down"""
    r = np.random.RandomState(seed); t = np.clip((YY - y0) / max(1, y1 - y0), 0, 1); cx = x + noise1(seed, H, 30)[:, None] * 2.4; hw = w0 + (w1 - w0) * t ** 1.6 + noise2(seed, W, H, 5, 13) * 1.6
    d = np.abs(XX - cx) / np.maximum(hw, 1); m = (d <= 1) & (YY >= y0) & (YY < y1)
    grad(l, m, ['#fff6b8', '#ffd24a', '#ff9a26', '#ea5a1c', '#b4301c'], d * .9 + noise2(seed + 1, W, H, 3, 22) * .34, .2)
    for i in range(int((y1 - y0) / 5)):
        y = r.uniform(y0 + 2, y1 - 8); xx = x + r.uniform(-.55, .55) * w0; n = r.randint(5, 14); l.rect(xx, y, 1 + (r.rand() < .3), n, '#fff2a0' if r.rand() < .6 else '#d8481c')

def lava(l, y0, y1, seed, hot=()):
    """a river of lava between y0 and y1: dark floating crust with bright seams, brightest at the hot spots"""
    m = (YY >= y0) & (YY < y1); v = .6 + noise2(seed, W, H, 34, 4) * .34 + noise2(seed + 1, W, H, 12, 2.5) * .2
    for x, rx in hot: v -= np.clip(1 - np.abs(XX - x) / rx, 0, 1) * .34
    grad(l, m, ['#fff0a0', '#ffc23a', '#ff8a22', '#e2541a', '#a82c1c', '#70202a'], v, .15)
    r = np.random.RandomState(seed)
    for i in range(int((y1 - y0) * 2.2)):
        y = r.randint(y0 + 2, max(y0 + 3, y1 - 2)); x = r.randint(0, W); q = (y - y0) / (y1 - y0); ww = r.randint(4, 9 + int(q * 16))
        if any(abs(x - hx) < rx * .55 for hx, rx in hot): continue
        l.rect(x, y, ww, 1 + int(q > .4), '#62202c'); l.rect(x + 2, y - 1, ww - 4, 1, '#8c2a26'); l.rect(x + 1, y + 1 + int(q > .4), ww - 1, 1, '#ffb030')

def pipe(l, pts, r, cols, joints=True):
    """metal pipe along straight runs. cols: light, mid, dark"""
    hi, md, dk = cols
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if y0 == y1:
            a, b = sorted((x0, x1)); l.rect(a, y0 - r, b - a, 2 * r, md); l.rect(a, y0 - r + 1, b - a, max(1, r // 2), hi); l.rect(a, y0 + r - max(1, r // 2) - 1, b - a, max(1, r // 2) + 1, dk)
        else:
            a, b = sorted((y0, y1)); l.rect(x0 - r, a, 2 * r, b - a, md); l.rect(x0 - r + 1, a, max(1, r // 2), b - a, hi); l.rect(x0 + r - max(1, r // 2) - 1, a, max(1, r // 2) + 1, b - a, dk)
    for i, (x, y) in enumerate(pts[1:-1]): l.ell(x, y, r + 1.5, r + 1.5, md); l.ell(x - 1, y - 1, r * .6, r * .6, hi)
    if joints:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0)) // 34)
            for i in range(1, n + 1):
                x, y = x0 + (x1 - x0) * i / (n + 1), y0 + (y1 - y0) * i / (n + 1)
                if y0 == y1: l.rect(x - 2, y - r - 1, 4, 2 * r + 2, dk); l.rect(x - 2, y - r - 1, 1, 2 * r + 2, hi)
                else: l.rect(x - r - 1, y - 2, 2 * r + 2, 4, dk); l.rect(x - r - 1, y - 2, 2 * r + 2, 1, hi)

def chain_bridge(l, x0, y0, x1, y1, sag, c, hi, plank):
    lo = [(x0 + (x1 - x0) * i / 60, y0 + (y1 - y0) * i / 60 + math.sin(math.pi * i / 60) * sag) for i in range(61)]
    for i, (x, y) in enumerate(lo[:-1]):
        if i % 2 == 0: l.rect(x, y, (x1 - x0) / 60 * 2 - 1, 3, plank[1]); l.rect(x, y, (x1 - x0) / 60 * 2 - 1, 1, plank[0]); l.rect(x, y + 3, (x1 - x0) / 60 * 2 - 1, 1, plank[2])
    for dy in (-13,):
        for (a, b), (cc, d) in zip(lo, lo[1:]): l.line(a, b + dy, cc, d + dy, c, 2)
        for i, (x, y) in enumerate(lo[::2]): l.rect(x - 1, y + dy - 2, 3, 1 + 2 * (i % 2), c); l.put(x - 1, y + dy - 2, hi)
    for i, (x, y) in enumerate(lo):
        if i % 6 == 0: l.line(x, y - 12, x, y, c, 1)
    curve(l, x0, y0 + 5, x1, y1 + 5, sag + 9, c, 1)

def volcano2():
    sky = Layer(); sky.sky([(0, '#1c0c22'), (.2, '#3c122c'), (.42, '#7a2430'), (.62, '#c24a2c'), (1, '#ff8a30')], 0, 190, 1.0, 22)
    for cx, cy, w, h, sd in ((180, 16, 90, 16, 2), (300, 40, 60, 10, 5), (250, -2, 110, 20, 7)): sky.cloud(cx, cy, w, h, ['#c05030', '#8a2c34', '#5c1c34', '#40142e', '#2c0e28'], sd, -1)
    far = Layer()
    FC = ('#b85a4a', '#8e3a40', '#74303e', '#5c2438', '#481c34')
    hf = lambda x: 66 + abs(x - 268) * -.12 + 60 * math.exp(-((x - 268) / 74.0) ** 2) + noise1(61, W, 50)[int(min(479, max(0, x)))] * 20
    wall(far, -8, 488, hf, 192, 16, FC, 41)
    underlight(far, 90, 190, '#ff7a20', .5)
    BR = ('#a04a44', '#6e2a3a', '#5a2036', '#44182e', '#340f26')
    for x, top, w in ((132, 150, 13), (144, 138, 15), (158, 162, 12), (174, 170, 14), (196, 158, 11), (206, 174, 13), (320, 168, 13), (332, 146, 15), (346, 156, 12), (357, 172, 14)): column(far, x, top, 188, w, BR, seed=x + 30); far.rect(x, 172, w, 16, '#7a3034'); far.rect(x + 2, 180, w - 4, 8, '#a8482e')
    # the great fall in the middle of the far wall
    far.rect(252, 96, 36, 92, '#3a1430'); fall(far, 270, 98, 184, 9, 17, 3); far.ell(270, 99, 10, 3, '#ffd24a'); far.ell(270, 98, 6, 2, '#fff6b8'); far.poly([(252, 90), (262, 98), (260, 108), (250, 104)], '#5c2438'); far.poly([(288, 88), (278, 98), (281, 110), (291, 102)], '#481c34')
    for x, top in ((238, 104), (248, 96), (286, 94), (297, 108)): column(far, x, top, 186, 12, FC, seed=x)
    fall(far, 116, 122, 186, 3, 6, 9); fall(far, 402, 132, 186, 2.5, 5, 12); column(far, 101, 126, 188, 11, FC, seed=3); column(far, 123, 136, 188, 12, FC, seed=4); column(far, 388, 142, 188, 11, FC, seed=6); column(far, 407, 150, 188, 11, FC, seed=8)
    far.light(270, 178, 80, '#ffb040', .62, 5, 50); far.light(270, 130, 46, '#ff8a30', .34, 4, 66)
    mid = Layer()
    MC = ('#9a4a44', '#6c2a3a', '#4e1e36', '#341430', '#210c26')
    lf = lambda x: 26 + max(0, x) ** 1.9 * .028
    wall(mid, -10, 92, lambda x: 20 + max(0, x - 14) * 1.35, 200, 19, MC, 71)
    wall(mid, 392, 488, lambda x: 30 + max(0, 462 - x) * 1.35, 200, 19, MC, 83)
    underlight(mid, 92, 196, '#ff6a18', .6)
    lava(mid, 176, 200, 5, ((270, 92), (116, 34), (402, 30)))
    for x, top, w in ((86, 162, 14), (98, 172, 12), (372, 166, 14), (386, 156, 13), (160, 180, 13), (172, 185, 11), (338, 182, 14)):
        column(mid, x, top, 198, w, MC, seed=x); mid.rect(x - 1, 197, w + 2, 1, '#ffe070'); mid.rect(x + 1, 194, w - 2, 3, '#a8361e')
    r = np.random.RandomState(33)
    for i in range(44):
        x = int(r.randint(0, W)); 
        if abs(x - 270) < 26 or abs(x - 116) < 10 or abs(x - 402) < 10: continue
        w = int(r.randint(8, 24)); mid.rock(x, 178 + int(r.randint(0, 3)), w, int(r.randint(3, 9)), ['#c86040', '#6c2a3a', '#4e1e36', '#341430'], x, -1); mid.rect(x - w // 3, 179, w * 2 // 3, 1, '#ffd060')
    mid.light(270, 188, 120, '#ff9a30', .4, 5, 30)
    # pipes of the old mountain organ run down the walls
    P = ('#e8a070', '#8a5058', '#3c1e34')
    pipe(mid, [(-4, 70), (34, 70), (34, 178)], 6, P); pipe(mid, [(-4, 96), (16, 96), (16, 182)], 4, P); pipe(mid, [(482, 82), (448, 82), (448, 180)], 6, P); pipe(mid, [(482, 110), (464, 110), (464, 184)], 4, P); pipe(mid, [(34, 140), (58, 140), (58, 180)], 3, P, False)
    for x, y in ((34, 118), (448, 128)):
        mid.ell(x, y, 8, 8, '#2a1028'); mid.ell(x, y, 7, 7, '#c2602e'); mid.ell(x, y, 5, 5, P[2]); mid.rect(x - 6, y - 1, 13, 2, '#e89048'); mid.rect(x - 1, y - 6, 2, 13, '#e89048'); mid.ell(x, y, 2, 2, '#ffd080')
    chain_bridge(mid, 66, 112, 414, 118, 16, '#2a1028', '#e08050', ('#e8904c', '#7a3a38', '#3a1630'))
    for x, y in ((66, 112), (414, 118)): mid.rect(x - 4, y - 24, 8, 34, '#4e1e36'); mid.rect(x - 4, y - 24, 2, 34, '#9a4a44'); mid.rect(x - 6, y - 27, 12, 4, '#6c2a3a'); mid.rect(x - 6, y - 27, 12, 1, '#c0604a')
    near = Layer()
    # the walkway: the flat tops of low columns
    S = ['#a87880', '#8c606e', '#724a60', '#5a3852', '#412844', '#2a1832']
    near.rect(0, 196, W, 38, S[2])
    r = np.random.RandomState(12); y = 196
    for j, h in enumerate((7, 9, 10, 12)):
        x = -int(r.randint(4, 20)) - j * 7
        while x < W:
            w = int(24 + j * 6 + r.randint(-6, 12)); a = min(8, w * .22); c = S[(1 if j < 3 else 2) + (r.rand() < .3)]
            pts = [(x, y + h * .5), (x + a, y), (x + w - a, y), (x + w, y + h * .5), (x + w - a, y + h), (x + a, y + h)]
            near.poly(pts, c); k = S[3] if j < 2 else S[4]; near.line(x, y + h * .5, x + a, y + h, k); near.line(x + a, y + h, x + w - a, y + h, k); near.line(x + w - a, y + h, x + w, y + h * .5, k); near.line(x + a, y + 1, x + w - a, y + 1, S[0])
            x += w
        y += h
    for i in range(70):
        x, y = r.randint(0, W), r.randint(198, 231); near.rect(x, y, r.randint(3, 9), 1, S[r.choice([0, 3, 3])])
    for x, y, n in ((36, 226, 30), (214, 230, 22), (352, 224, 34), (132, 232, 18)):
        pts = [(x + i * n / 4, y + r.randint(-3, 3)) for i in range(5)]
        for (a, b), (c, d) in zip(pts, pts[1:]): near.line(a, b, c, d, S[5], 2); near.line(a, b + 1, c, d + 1, '#e86a30')
    near.rect(0, 195, W, 1, '#ffb060'); near.rect(0, 196, W, 2, '#c07060')
    r = np.random.RandomState(19); x = -6
    while x < W:
        w = int(r.randint(16, 28)); top = 233 + int(r.randint(0, 9)); column(near, x, top, 270, w, ('#9c6c78', '#6c4258', '#4c2a46', '#321a38', '#1e0e28'), seed=x + 700); x += w - 1
    lava(near, 262, 270, 9)
    underlight(near, 236, 270, '#ff6a18', .72)
    near.light(270, 196, 130, '#ff9a40', .2, 4, 26)
    fg = Layer(); FG = ('#7a3440', '#3c1430', '#2a0e28', '#1c081e', '#14061a')
    for x, top, w in ((-8, 214, 26), (14, 236, 22), (33, 252, 18), (458, 222, 30), (440, 250, 22), (426, 262, 16)): column(fg, x, top, 272, w, FG, seed=x + 900); fg.rect(x, top - 1, w, 1, '#e86830')
    stroke(fg, [(-4, 30), (22, 18), (38, -4)], [9, 6, 4], '#14061a'); stroke(fg, [(484, 40), (462, 24), (446, -4)], [10, 6, 4], '#14061a')
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def cab(l, x, y, w, h, side, seed=1):
    """one speaker box of the stage wall. side: which side face shows"""
    block(l, x, y, w, h, 5, ('#8a5066', '#3e2040', '#5e3050' if side > 0 else '#2a1230', '#b06a70'), side)
    l.rect(x + 2, y - h + 2, w - 4, h - 4, '#2e1434')
    r = min(w, h) * .34; n = 2 if w > h * 1.4 else 1
    for i in range(n):
        cx, cy = x + w * (i + .5) / n, y - h / 2
        l.ell(cx, cy, r + 2, r + 2, '#6e3a56'); l.ell(cx, cy, r + .5, r + .5, '#160a20'); l.ell(cx, cy, r * .72, r * .72, '#4a2648'); l.ell(cx, cy, r * .34, r * .34, '#8a5066'); l.put(cx - 1, cy - 2, '#e0a0a0')
        if r > 8: l.ell(cx + 1, cy + 1, r * .2, r * .2, '#3e2040')
    for u, v in ((3, 3), (w - 5, 3), (3, h - 5), (w - 5, h - 5)): l.rect(x + u, y - h + v, 2, 2, '#9a5a6a')

def flame_note(l, x, y, s=1.0):
    """the Magma Titan's mark: a note whose flag is a flame"""
    def P(pts, c): l.poly([(x + a * s, y + b * s) for a, b in pts], c)
    P([(1, -2), (1, -21), (5, -27), (4, -22), (10, -24), (8, -18), (13, -16), (12, -8), (8, -12), (5, -11), (5, -1)], '#ff7a22')
    l.ell(x - 1 * s, y, 7 * s, 5 * s, '#ff7a22')
    P([(2, -3), (2, -18), (6, -20), (9, -18), (8, -15), (11, -13), (10, -11), (7, -14), (4, -13), (4, -2)], '#ffd04a')
    l.ell(x - 2 * s, y, 4.5 * s, 3 * s, '#ffd04a'); l.ell(x - 3 * s, y - s, 2 * s, 1.2 * s, '#fff4c0')

def banner(l, x, y, w, h, s=1.0):
    """hangs from (x, y): red cloth with folds, a gold hem and a torn swallow tail"""
    pts = [(x - w / 2, y), (x + w / 2, y), (x + w / 2, y + h), (x + w / 4, y + h - 8), (x, y + h + 3), (x - w / 4, y + h - 8), (x - w / 2, y + h)]
    m = l.polymask(pts); l.mask(m, '#8c1f34')
    for dx, ww, c in ((-w / 2, 3, '#b83440'), (-w * .28, 4, '#a82a3c'), (w * .2, 3, '#6a1430'), (w / 2 - 4, 4, '#54102a')): l.mask(m & (XX >= x + dx) & (XX < x + dx + ww), c)
    l.rect(x - w / 2 - 3, y - 2, w + 6, 3, '#e8a050'); l.rect(x - w / 2 - 3, y - 2, w + 6, 1, '#ffd890'); l.mask(m & (YY >= y + 4) & (YY < y + 6), '#e8a050'); l.mask(m & (YY >= y + h - 14) & (YY < y + h - 12), '#e8a050')
    l.ell(x, y + h * .46, w * .36, w * .36, '#3a0c28'); flame_note(l, x, y + h * .46 + 9 * s, s)

def spot(l, x, y, ang, c, length=170, spread=.17, cap=.34):
    """a beam of coloured light from a lamp, fading with distance"""
    a = np.arctan2(YY - y, XX - x); d = np.hypot(XX - x, YY - y); da = np.abs(a - ang)
    v = np.clip(1.35 - da / spread * 1.1, 0, 1) * np.clip(1 - d / length, 0, 1) ** .55 * (YY > y); l.add(v, c, 3, cap)

def lantern(l, x, y, ang, c):
    """a stage lamp hanging from the frame, turned towards ang"""
    l.rect(x - 1, y - 9, 2, 6, '#2a1430'); dx, dy = math.cos(ang), math.sin(ang)
    stroke(l, [(x - dx * 4, y - dy * 4), (x + dx * 5, y + dy * 5)], [9, 11], '#2a1430'); stroke(l, [(x - dx * 4 - 1, y - dy * 4 - 1), (x + dx * 3 - 2, y + dy * 3 - 1)], [3, 3], '#8a5066')
    l.line(x - dx * 4 - 3, y - dy * 4 - 1, x + dx * 4 - 4, y + dy * 4, '#c8808c', 1); l.line(x - 4, y - 9, x + 4, y - 9, '#9a6070', 2); l.ell(x + dx * 7, y + dy * 7, 4.5, 3.5, c); l.ell(x + dx * 7, y + dy * 7, 2.5, 2, mix(c, '#ffffff', .75))

def truss(l, x0, x1, y, h):
    l.rect(x0, y, x1 - x0, 2, '#9a6070'); l.rect(x0, y + 2, x1 - x0, 1, '#3a1a36'); l.rect(x0, y + h, x1 - x0, 2, '#6a3858'); l.rect(x0, y + h + 2, x1 - x0, 1, '#2a1028')
    for i, x in enumerate(range(int(x0), int(x1), h)): l.line(x, y + h, x + h, y + 1, '#5c3050', 1) if i % 2 else l.line(x, y + 1, x + h, y + h, '#7a4660', 1); l.rect(x, y + 1, 2, h, '#4a2444')

def volcano3():
    sky = Layer(); sky.sky([(0, '#120820'), (.3, '#2e1030'), (.55, '#6a1c30'), (.75, '#b4362a'), (1, '#e8642a')], 0, 188, 1.0, 22); sky.stars(3, 50, 60, ('#e0a0c0', '#a06088', '#70406a'))
    far = Layer()
    # the rim of the crater, high on both sides and open in the middle
    xs = np.arange(W); rim = 66 + 72 * np.exp(-((xs - 240) / 110.0) ** 2) + noise1(12, W, 40, 3) * 14 + crag1(13, W, 34) * -12
    m = YY >= rim[None, :]; wob = noise2(14, W, H, 14, 30) + noise2(15, W, H, 5, 12) * .4
    d = (YY - rim[None, :]) / 110
    grad(far, m & (YY < 200), ['#8a3440', '#6c2438', '#541a32', '#40122c', '#2e0c26'], .28 + d * .55 + (wob > .18) * .22 - (wob < -.3) * .16, .12)
    far.mask(m & (YY < rim[None, :] + 1.6), '#e8704a')
    underlight(far, 96, 190, '#ff6a18', .66)
    for x, y0, w0, sd in ((142, 140, 3, 4), (338, 134, 3.5, 8), (206, 150, 2, 15), (284, 154, 2, 16)): fall(far, x, y0, 188, w0, w0 * 2, sd); far.ell(x, y0, w0 + 4, 3, '#2e0c26'); far.ell(x, y0 + 1, w0 + 1, 1.6, '#ffb030'); far.line(x - w0 - 9, y0 - 4, x - w0 - 1, y0 - 1, '#c8503a', 1); far.line(x + w0 + 9, y0 - 5, x + w0 + 1, y0 - 1, '#c8503a', 1)
    far.light(240, 190, 150, '#ffa030', .7, 6, 62)
    lava(far, 178, 196, 21, ((240, 80), (142, 22), (338, 22)))
    for x, w, h in ((120, 40, 14), (176, 26, 8), (306, 34, 10), (360, 44, 16), (238, 22, 6)): far.rock(x, 182, w, h, ['#b04430', '#5c1c30', '#40122c', '#2e0c26'], x)
    LAMPS = ((66, 1.25, '#ff4fa0', 180), (128, 1.0, '#40d8ff', 190), (196, 1.9, '#ffd040', 170), (284, 1.24, '#ffd040', 170), (352, 2.14, '#40d8ff', 190), (414, 1.89, '#ff4fa0', 180))
    for x, ang, c, ln in LAMPS:
        for l in (sky, far): spot(l, x + math.cos(ang) * 8, 42 + math.sin(ang) * 8, ang, c, ln, .14, .36)
    mid = Layer()
    # walls of speakers
    for side, x0 in ((1, -6), (-1, 486)):
        cols = ((0, 34, (44, 34, 34, 34, 30)), (35, 30, (44, 34, 30, 26)), (66, 27, (44, 28, 24)))
        for dx, w, hs in cols:
            y = 196; x = x0 + dx if side > 0 else x0 - dx - w
            for i, h in enumerate(hs): cab(mid, x, y, w, h, side, i); y -= h + 1
    mid.light(96, 170, 70, '#ff7a30', .3, 4); mid.light(384, 170, 70, '#ff7a30', .3, 4)
    # the frame of lamps
    for x in (104, 368):
        for y in range(26, 130, 8): mid.line(x, y, x + 8, y + 8, '#6a3858'); mid.line(x + 8, y, x, y + 8, '#5c3050')
        mid.rect(x - 1, 24, 2, 108, '#9a6070'); mid.rect(x + 7, 24, 2, 108, '#4a2444')
    truss(mid, 40, 440, 22, 9)
    for x, ang, c, ln in LAMPS:
        spot(mid, x + math.cos(ang) * 8, 42 + math.sin(ang) * 8, ang, c, ln, .15, .5); lantern(mid, x, 42, ang, c)
    for x in (162, 318): banner(mid, x, 36, 34, 66)
    # the Titan's great emblem, hung on chains in the middle
    for a, b in ((214, 32), (266, 32)): mid.line(a, b, 240 + (a - 240) * .55, 56, '#2a1430', 2)
    mid.ell(240, 74, 27, 27, '#3a1430'); mid.ell(240, 74, 24, 24, '#e8a050'); mid.ell(240, 75, 22, 22, '#8a4a40'); mid.ell(240, 75, 20, 20, '#2e0a22')
    for i in range(12): a = i * math.pi / 6; mid.rect(240 + math.cos(a) * 25 - 1, 74 + math.sin(a) * 25 - 1, 3, 3, '#ffd890')
    flame_note(mid, 239, 87, 1.15); mid.light(240, 76, 46, '#ff8a30', .4, 4)
    near = Layer()
    # the stage floor: boards running into the distance
    F = ['#b07878', '#946070', '#7a4a64', '#623856', '#4a2848']
    v = .28 + np.clip((YY - 196) / 36, 0, 1) * .34 + noise2(31, W, H, 60, 5) * .1; grad(near, rectm(0, 196, W, 36), F, v, .2)
    for i in range(-14, 15): near.line(240 + i * 26, 197, 240 + i * 33, 231, F[4]); near.line(241 + i * 26, 197, 241 + i * 33, 231, F[1])
    r = np.random.RandomState(5)
    for i in range(46): x, y = r.randint(0, W), r.randint(199, 229); near.rect(x, y, r.randint(2, 7), 1, F[r.choice([1, 3, 3])])
    near.rect(0, 195, W, 1, '#ffb070'); near.rect(0, 196, W, 1, '#c87868')
    near.rect(0, 232, W, 3, '#e8a050'); near.rect(0, 232, W, 1, '#ffd890'); near.rect(0, 235, W, 2, '#7a3a44')
    # the front of the stage with flame panels, and footlights
    near.rect(0, 237, W, 33, '#2e1232')
    for x in range(-12, W, 56):
        near.rect(x + 3, 240, 50, 30, '#44193c'); near.rect(x + 3, 240, 50, 1, '#6e3050'); near.rect(x + 3, 240, 1, 30, '#6e3050'); near.rect(x + 52, 240, 1, 30, '#1e0a24')
        if (x // 56) % 2: flame_note(near, x + 27, 264, .72)
        else:
            for j in range(246, 266, 4): near.rect(x + 10, j, 36, 2, '#1e0a24'); near.rect(x + 10, j + 2, 36, 1, '#6e3050')
        near.rect(x - 1, 237, 4, 33, '#1e0a24')
    near.tint(rectm(0, 241, W, 29), '#2e1232', .3)
    for x in range(16, W, 56): near.ell(x, 236, 6, 3, '#1e0a24'); near.ell(x, 235, 4, 2, '#ffe890'); near.light(x, 234, 20, '#ffc050', .5, 4, 14)
    for x, c in ((70, '#ff4fa0'), (150, '#40d8ff'), (240, '#ffd040'), (330, '#40d8ff'), (410, '#ff4fa0')): near.tint(near.ellmask(x, 214, 40, 9), c, .13)
    # sparks fly up at both sides of the stage
    r = np.random.RandomState(44)
    for x in (108, 372):
        near.rect(x - 7, 188, 14, 9, '#3a1430'); near.rect(x - 7, 188, 14, 2, '#9a6070'); near.light(x, 180, 30, '#ffb040', .6, 4, 36)
        for i in range(42):
            t = r.rand() ** .8; yy = 187 - t * 70; xx = x + r.normal() * (2 + t * 13); c = '#fff6c0' if t < .3 else '#ffc040' if t < .65 else '#ff7020'; near.rect(xx, yy, 1 + (r.rand() < .2), 2 + int((1 - t) * 4), c)
    fg = Layer()
    for x, y, w, h in ((-10, 272, 44, 40), (444, 272, 46, 46)):
        fg.rect(x, y - h, w, h, '#1c0a22'); fg.rect(x, y - h, w, 2, '#c05a48'); cx, cy = x + w / 2, y - h / 2 + 4; fg.ell(cx, cy, 14, 14, '#2e1232'); fg.ell(cx, cy, 9, 9, '#12061a'); fg.ell(cx, cy, 4, 4, '#3e2040')
    curve(fg, 20, 232, 96, 268, 14, '#1c0a22', 3); curve(fg, 374, 270, 452, 230, 12, '#1c0a22', 3)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'volcano1': volcano1, 'volcano2': volcano2, 'volcano3': volcano3}
META = {'volcano1': dict(ambient='embers', glow='#ff8a40'), 'volcano2': dict(ambient='embers', glow='#ffa030'), 'volcano3': dict(ambient='embers', glow='#ff9040')}
if __name__ == '__main__': run(ALL)
