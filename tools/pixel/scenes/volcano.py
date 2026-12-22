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

ALL = {'volcano1': volcano1}
META = {'volcano1': dict(ambient='embers', glow='#ff8a40')}
if __name__ == '__main__': run(ALL)
