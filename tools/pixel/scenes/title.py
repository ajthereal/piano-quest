"""The title picture: Dawn over Melodia.   python3 tools/pixel/scenes/title.py"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from kit2 import *

AIR = '#f0b4ac'
def A(c, t): return mix(c, AIR, t)

def land(l, pts, cols, seed, base=200, tex=.12, light=True):
    """a piece of land in the valley: skyline through pts, lit on top and shaded below"""
    xs = np.arange(W); top = np.interp(xs, [p[0] for p in pts], [p[1] for p in pts], left=999, right=999) + noise1(seed, W, 30) * 1.6
    m = (YY >= top[None, :]) & (YY < base); d = YY - top[None, :]; v = np.clip(d / 34, 0, 1) * .7 + noise2(seed + 1, W, H, 24, 5) * tex + np.clip(np.gradient(np.minimum(top, 400))[None, :] * .5, -.15, .25)
    grad(l, m, cols, v, .15)
    if light: l.mask(m & (d < 1.3), cols[0])
    return top

def dots(l, x0, x1, y0, y1, c, hi, seed, n, s=4):
    """little clumps of woods"""
    r = np.random.RandomState(seed)
    for i in range(n):
        x, y = r.uniform(x0, x1), r.uniform(y0, y1); l.ell(x, y, s * .62, s * .5, c); l.ell(x - 1, y - 1, s * .36, s * .28, hi)

def title():
    sky = Layer(); sky.sky([(0, '#2c3a82'), (.22, '#4a5ca8'), (.45, '#8c80bc'), (.66, '#e096a0'), (.84, '#ffbc88'), (1, '#ffe4a4')], 0, 132, 1.0, 26)
    sky.stars(21, 34, 34, ('#e8e0ff', '#a8a0d8'))
    sky.sun(176, 122, 14, '#fffbe0', '#ffe4a0', 74, 6, .5)
    # thin dawn clouds keep to the sides, the middle stays open for the name of the game
    r = np.random.RandomState(8)
    for cx, cy, w, h, cols in ((50, 62, 104, 5, ['#ffc4a8', '#c87ca4']), (92, 92, 70, 3, ['#ffd8a8', '#e8949c']), (432, 44, 112, 6, ['#f8a8ac', '#8c68a8']), (398, 80, 90, 4, ['#ffc8a0', '#d87c9c']), (464, 104, 70, 3, ['#ffdca8', '#f09c94']), (16, 30, 66, 4, ['#d890b4', '#6c5ca0']), (298, 118, 84, 2, ['#fff0c0', '#ffb890'])):
        for i in range(10):
            t = i / 9 * 2 - 1; px = cx + t * w * .46 + r.uniform(-4, 4); rx = w * (.18 - .1 * abs(t)) * r.uniform(.8, 1.3); ry = max(1.1, h * (1 - .6 * abs(t)) * r.uniform(.7, 1.3))
            sky.ell(px, cy + 1.6, rx, ry, cols[0]); sky.ell(px - 1, cy - .6, rx * .94, ry, cols[1])
    far = Layer()
    far.ridge(130, 17, 66, 5, [A('#a878b0', .5), A('#8c68a8', .5), A('#74589c', .48), A('#644c90', .46)], -1, floor=200, rough=.15)
    # the Noise King's castle, a dark shape on the horizon
    k, kh, kw = '#55336f', '#7c4c88', '#ff80c8'
    far.poly([(236, 132), (250, 124), (258, 122), (286, 122), (296, 126), (308, 132)], k)
    for x, w, h in ((256, 5, 10), (264, 8, 18), (276, 6, 14), (285, 4, 8)):
        far.rect(x, 123 - h, w, h, k); far.rect(x, 123 - h, 1, h, kh); far.poly([(x - 1, 123 - h), (x + w / 2, 123 - h - w - 2), (x + w, 123 - h)], k); far.line(x - 1, 122 - h, x + w / 2 - .5, 123 - h - w - 2, kh)
    for x, y in ((267, 111), (270, 117), (279, 113), (258, 118)): far.put(x, y, kw)
    far.light(270, 115, 14, '#d858c0', .35, 3)
    # the snowy mountain with the cathedral (left)
    sn = [A('#ffffff', .12), A('#e4e0f8', .14), A('#b8b0e0', .18), A('#8c84c0', .2)]
    m = far.polymask([(62, 164), (92, 138), (108, 134), (122, 122), (142, 121), (156, 134), (172, 140), (194, 164)])
    v = .1 + np.where(XX < 130 + (YY - 121) * .4, 0, 0) + np.where(XX < 132 + noise2(3, W, H, 8, 6) * 7, .42, .05) + (YY - 121) / 110
    grad(far, m, sn, v, .15)
    far.rect(123, 111, 18, 11, A('#8c8cc8', .12))
    far.poly([(123, 111), (132, 103), (141, 111)], A('#6c6cb0', .12))
    for x, h in ((121, 19), (139, 19), (128, 13), (135, 13)):
        far.rect(x - 2, 122 - h, 4, h, A('#d4d4f4', .08)); far.rect(x - 2, 122 - h, 2, h, A('#a8a8dc', .08)); far.poly([(x - 3, 122 - h), (x, 114 - h), (x + 2, 122 - h)], A('#5c64a8', .1))
    for x, y in ((132, 114), (121, 109), (139, 109)): far.rect(x - 1, y, 2, 3, '#ffe890')
    # the volcano (right)
    m = far.polymask([(348, 166), (372, 142), (390, 116), (396, 118), (402, 115), (422, 142), (452, 166)])
    grad(far, m, [A('#a85878', .24), A('#8c4470', .24), A('#6c3464', .24), A('#502858', .24)], np.where(XX < 396 + noise2(5, W, H, 7, 8) * 8 + (YY - 116) * .1, .15, .66) + (YY - 116) / 300, .12)
    for pts in ([(394, 118), (391, 128), (394, 134), (386, 146)], [(400, 118), (403, 130), (410, 140), (409, 150)]):
        for (a, b), (c, d) in zip(pts, pts[1:]): far.line(a, b, c, d, '#ff9a50', 1)
    far.ell(396, 117, 6, 2, '#ffd070'); far.light(396, 112, 18, '#ff8a50', .55, 4)
    sm = np.zeros((H, W), bool)
    for x, y, rx, ry in ((397, 111, 4, 4), (400, 106, 5, 4), (404, 101, 7, 5), (409, 98, 7, 6), (415, 95, 10, 7), (423, 95, 8, 5), (429, 91, 12, 7), (440, 92, 10, 6), (449, 90, 7, 5)): sm |= far.ellmask(x, y, rx, ry)
    grad(far, sm, ['#e8a0a0', '#c07c98', '#98608c', '#784c80'], .55 - (YY - 96) / 18 * -.5 + noise2(12, W, H, 9, 6) * .25 + (XX - 420) / 160, .2)
    # low hills in front of the far lands, with mist
    land(far, [(0, 142), (60, 148), (100, 156), (160, 146), (210, 136), (252, 133), (300, 134), (344, 146), (380, 156), (420, 150), (480, 140)], [A(c, .34) for c in ('#e0d884', '#a8bc80', '#7c9c80', '#5c8080', '#486878')], 31)
    far.light(176, 140, 130, '#ffd898', .32, 4, 40)
    mid = Layer()
    G = [A(c, .12) for c in ('#f4e888', '#b8d468', '#7cb460', '#4c9060', '#32705c')]
    # the valley floor
    land(mid, [(0, 148), (40, 146), (80, 156), (140, 156), (200, 152), (260, 150), (320, 150), (370, 162), (480, 156)], G, 7)
    dots(mid, 0, 70, 154, 186, A('#3c745c', .14), A('#7ca860', .14), 3, 46, 7)
    dots(mid, 196, 250, 150, 156, A('#3c745c', .2), A('#7ca860', .2), 9, 16, 5)
    # the lake, golden where the sun falls on it
    lake = mid.ellmask(262, 176, 78, 17) | mid.ellmask(318, 180, 66, 13) | mid.ellmask(226, 184, 42, 9)
    sh = (mid.ellmask(262, 175, 81, 19) | mid.ellmask(318, 179, 69, 15) | mid.ellmask(226, 184, 45, 11)) & ~lake; mid.mask(sh, A('#e8d098', .12))
    mid.water(lake, [A(c, .08) for c in ('#fff0c0', '#d8c8d8', '#98a8d8', '#6c84c4', '#5468a8')], 4, '#fffbe0', 206)
    # the bamboo island
    mid.ell(258, 176, 25, 6, A('#e0c890', .1)); mid.ell(258, 174, 22, 5.4, G[2]); mid.ell(253, 172, 14, 3, G[1])
    r = np.random.RandomState(12)
    for x, h in ((244, 17), (249, 23), (254, 19), (261, 26), (267, 21), (272, 15)):
        lean = r.uniform(-2, 2); mid.line(x, 174, x + lean, 174 - h, '#4c8450', 2); mid.line(x, 174, x + lean, 174 - h, '#a8d068', 1)
        for j in range(5):
            y = 174 - h + j * 3.4; xx = x + lean * (1 - j * 3.4 / h); sg = 1 if j % 2 else -1; mid.poly([(xx, y), (xx + sg * 7, y + 1), (xx + sg * 3, y + 3)], '#58a058' if j % 2 else '#88c464')
    for x, y, rx, ry in ((248, 155, 8, 4), (262, 150, 8, 4), (268, 157, 7, 3.5), (255, 160, 6, 3), (244, 160, 5, 3), (273, 163, 6, 3)): mid.clump(x, y, rx, ry, ['#c8e480', '#88c464', '#58a058', '#3c7c54'], x, -1, 2)
    mid.rect(234, 171, 7, 6, '#e8b888'); mid.poly([(232, 171), (237, 165), (243, 171)], '#b84c60'); mid.rect(236, 173, 2, 4, '#5c3050'); mid.line(276, 176, 300, 180, '#a87058', 2)
    for x in (279, 286, 293, 300): mid.rect(x, 178, 1, 4, '#6c4458')
    for x, y, h in ((260, 180, 8), (245, 179, 6)): mid.rect(x, y, 3, 1, A('#487858', .1)); mid.rect(x - 2, y + 2, 6, 1, A('#487858', .2))
    # the glowing city (centre right)
    mid.ell(330, 160, 34, 6, A('#54486c', .14))
    for x, h, w, c in ((300, 14, 8, '#6c5490'), (309, 24, 9, '#54427c'), (319, 18, 8, '#7c6098'), (328, 30, 8, '#4c3c74'), (337, 20, 10, '#6c5490'), (348, 25, 7, '#54427c'), (356, 13, 9, '#7c6098')):
        c = A(c, .14); mid.rect(x, 161 - h, w, h, c); mid.rect(x, 161 - h, 2, h, mix(c, '#ffc8b0', .4)); mid.rect(x, 161 - h, w, 1, mix(c, '#ffe0c0', .5))
        for yy in range(161 - h + 3, 158, 4):
            for xx in range(x + 3, x + w - 1, 3):
                if r.rand() < .55: mid.rect(xx, yy, 1, 2, ['#fff0a0', '#ffd070', '#ff90c8', '#80f0f0'][r.randint(4)])
    mid.rect(332, 126, 1, 6, A('#4c3c74', .1)); mid.put(332, 125, '#ff6090'); mid.light(330, 150, 32, '#ffb0c0', .34, 3, 18)
    # the windmill on its meadow (left of the lake)
    wx, wy = 158, 165
    mid.ell(wx + 2, wy + 3, 40, 7, A('#d8d870', .1)); mid.ell(wx - 6, wy + 1, 26, 4, A('#f4e888', .1))
    for j, x in enumerate(range(128, 196, 7)): mid.put(x, 166 + (j * 3) % 7, ['#ff8098', '#ffffff', '#ffe060'][j % 3]); mid.put(x + 1, 166 + (j * 3) % 7, ['#ff8098', '#ffffff', '#ffe060'][j % 3])
    mid.poly([(wx - 8, wy), (wx + 8, wy), (wx + 5, wy - 24), (wx - 5, wy - 24)], '#f4e4d0'); mid.poly([(wx + 1, wy), (wx + 8, wy), (wx + 5, wy - 24), (wx + 1, wy - 24)], '#b094a8')
    mid.poly([(wx - 7, wy - 23), (wx, wy - 33), (wx + 7, wy - 23)], '#c0505c'); mid.poly([(wx - 7, wy - 23), (wx, wy - 33), (wx, wy - 23)], '#e8786c'); mid.rect(wx - 2, wy - 8, 4, 8, '#6c4458'); mid.rect(wx - 1, wy - 17, 2, 3, '#6c4458')
    for a in (.4, 1.97, 3.54, 5.11):
        ex, ey = wx + math.cos(a) * 21, wy - 24 + math.sin(a) * 21; px, py = -math.sin(a), math.cos(a)
        mid.poly([(wx + math.cos(a) * 6, wy - 24 + math.sin(a) * 6), (ex, ey), (ex + px * 6, ey + py * 6), (wx + math.cos(a) * 6 + px * 5, wy - 24 + math.sin(a) * 6 + py * 5)], '#fff4e0')
        mid.line(wx, wy - 24, ex, ey, '#8c5c60', 1)
        for t in (.5, .75): x0, y0 = wx + math.cos(a) * 21 * t, wy - 24 + math.sin(a) * 21 * t; mid.line(x0, y0, x0 + px * 5.4, y0 + py * 5.4, '#d0a898', 1)
    mid.ell(wx, wy - 24, 2, 2, '#6c4458')
    for x, y in ((136, 164), (178, 168)): mid.rect(x, y - 5, 9, 6, '#f0dcc4'); mid.poly([(x - 2, y - 5), (x + 4, y - 11), (x + 11, y - 5)], '#c0505c'); mid.rect(x + 3, y - 2, 2, 3, '#6c4458')
    # the carnival beach (right of the lake)
    mid.ell(398, 182, 48, 10, A('#f8dc98', .06)); mid.ell(392, 180, 34, 6, A('#ffecb4', .06))
    fx, fy = 414, 163
    for a in range(12):
        an = a * math.pi / 6; mid.line(fx, fy, fx + math.cos(an) * 17, fy + math.sin(an) * 17, '#8c6488', 1)
    ring = mid.ellmask(fx, fy, 18, 18) & ~mid.ellmask(fx, fy, 16.4, 16.4); mid.mask(ring, '#fff0d8')
    mid.line(fx, fy, fx - 9, 181, '#6c4a74', 2); mid.line(fx, fy, fx + 9, 181, '#6c4a74', 2)
    for a in range(12):
        an = a * math.pi / 6; x, y = fx + math.cos(an) * 17, fy + math.sin(an) * 17; c = ['#ff6c80', '#ffd048', '#50d8e8', '#b878e8'][a % 4]; mid.rect(x - 2, y - 1, 4, 4, c); mid.put(x - 2, y - 1, '#ffffff')
    mid.ell(fx, fy, 2.5, 2.5, '#ffd048')
    for x, y, w, c in ((368, 180, 18, '#e85c70'), (388, 184, 14, '#50b8c8'), (436, 182, 16, '#e85c70')):
        mid.rect(x + 1, y - 7, w - 2, 8, '#f8e8d0')
        for i in range(0, w - 2, 4): mid.rect(x + 1 + i, y - 7, 2, 8, c)
        mid.poly([(x - 1, y - 7), (x + w / 2, y - 17), (x + w + 1, y - 7)], c); mid.poly([(x + w * .3, y - 7), (x + w / 2, y - 17), (x + w * .7, y - 7)], '#fff4e0'); mid.rect(x + w / 2, y - 21, 1, 4, '#6c4a74'); mid.rect(x + w / 2 + 1, y - 21, 4, 2, '#ffd048')
    curve(mid, 360, 168, 397, 170, 5, '#6c4a74')
    for i, x in enumerate(range(364, 396, 6)): mid.rect(x, 171 + int(math.sin(math.pi * (i + .6) / 6) * 4), 2, 2, ['#ffe060', '#ff80a8', '#70e0f0'][i % 3])
    # the arcade land: equaliser columns and a floating cube
    x, y = 436, 165
    mid.ell(x + 15, y + 2, 21, 5, G[1])
    for i, (h, c) in enumerate(((22, '#30bcb8'), (40, '#fc8488'), (52, '#8ce0b0'), (34, '#f884c8'), (18, '#50d0e8'))):
        bx = x + i * 6
        for yy in range(y - h, y, 5): mid.rect(bx, yy + 1, 4, 4, A(c, .08)); mid.rect(bx, yy + 1, 4, 1, mix(c, '#ffffff', .5)); mid.rect(bx + 4, yy + 1, 1, 4, mix(c, '#3c2458', .35))
    mid.rect(x + 11, y - 66, 8, 8, '#ffbce4'); mid.rect(x + 11, y - 66, 8, 2, '#ffffff'); mid.rect(x + 19, y - 67, 3, 8, '#bc549c')
    # nearer woods that drop away below the hilltop
    land(mid, [(0, 170), (44, 178), (90, 188), (150, 186), (200, 194), (260, 192), (330, 196), (400, 190), (440, 188), (480, 178)], [A(c, .02) for c in ('#c0cc60', '#709c54', '#447c54', '#2c6054', '#204a50')], 17, 215)
    dots(mid, 0, 130, 186, 202, '#2c6454', '#6c9c54', 41, 40, 9); dots(mid, 360, 480, 190, 204, '#2c6454', '#6c9c54', 43, 34, 9); dots(mid, 130, 360, 196, 204, '#2c6454', '#5c8c54', 45, 28, 8)
    near = Layer()
    g = ['#f0e470', '#c4d458', '#8cb850', '#5c9450', '#3c744c', '#285844', '#1c443c']
    top = 196 + noise1(2, W, 70) * 1.6 - np.exp(-((np.arange(W) - 10) / 60.0) ** 2) * 7
    m = YY >= top[None, :]; v = .16 + np.clip((YY - 200) / 70, 0, 1) * .62 + noise2(4, W, H, 80, 8) * .13; grad(near, m, g, v, .2); near.mask(m & (YY - top[None, :] < 1.4), '#fff49c')
    r = np.random.RandomState(5)
    for i in range(560):
        q = r.rand(); y = int(200 + q * 70); x = r.randint(0, W)
        c = int(np.clip(1.2 + q * 3.6 + r.choice([-1, 1]), 0, 6)); near.rect(x, y, r.randint(1, 3), 2 + int(q * 2), g[c])
    near.path([(-10, 213), (90, 209), (200, 212), (300, 208), (390, 211), (490, 207)], [30, 34, 36, 34, 32, 34], ['#f4d49c', '#dcb080', '#bc8c6c', '#986c5c', '#74504c'], 6)
    for x in range(8, W, 23): near.tuft(x + r.randint(-6, 6), top[min(W - 1, x)] + 4, r.randint(4, 8), g[1:5], x)
    for x in range(0, W, 19): near.tuft(x + r.randint(-6, 6), 229 + r.randint(-2, 3), r.randint(5, 9), g[2:6], x + 500)
    near.flowers(9, 130, 226, 268, ['#ffffff', '#ff9ab0', '#ffd860', '#c8a8ff'], '#2c5c44')
    for x, y, w, h in ((110, 232, 22, 11), (126, 235, 10, 6), (352, 240, 28, 13), (398, 230, 12, 6)):
        shadow(near, x + 6, y, w * .7, 3, '#1c3438', .45); near.rock(x, y, w, h, ['#f8dcb8', '#c4a4a0', '#8c748c', '#5c5074'], x, -1)
    # the old tree at the left edge of the hill
    B = ['#d89870', '#9c6450', '#6c4244', '#442c38']
    shadow(near, 56, 201, 44, 5, '#1c3438', .5)
    stroke(near, [(32, 194), (30, 170), (38, 140), (34, 108), (42, 78)], [24, 19, 17, 13, 9], B[2])
    stroke(near, [(27, 194), (25, 170), (33, 140), (30, 108), (39, 80)], [9, 7, 7, 5, 3], B[1]); stroke(near, [(22, 193), (21, 172), (29, 140), (27, 112)], [2, 2, 2, 1], B[0]); stroke(near, [(40, 194), (37, 170), (45, 140), (40, 110)], [4, 4, 3, 2], B[3])
    for pts, ws in (([(36, 138), (56, 122), (68, 100), (82, 92)], [10, 7, 4, 2]), ([(34, 112), (14, 92), (8, 70)], [9, 5, 3]), ([(40, 88), (60, 66), (70, 52)], [7, 4, 2]), ([(30, 191), (20, 198), (8, 201)], [11, 6, 2]), ([(36, 191), (47, 198), (62, 201)], [12, 6, 2]), ([(32, 192), (34, 200)], [13, 7])):
        stroke(near, pts, ws, B[2]); stroke(near, [(x - 1, y - 2) for x, y in pts], [max(1, w * .35) for w in ws], B[1])
    near.ell(33, 160, 3, 7, B[3]); near.ell(34, 161, 1.6, 4, '#24182c')
    LF = ['#f8dc78', '#bcc458', '#74a450', '#447c50', '#2c5c4c', '#1e4244']
    for x, y, rx, ry, sd in ((-4, 30, 50, 30, 1), (44, 24, 46, 26, 2), (78, 44, 30, 18, 3), (14, 58, 36, 22, 4), (64, 62, 34, 18, 5), (-10, 82, 30, 20, 6), (86, 88, 24, 14, 7), (30, 6, 56, 18, 8), (90, 20, 20, 13, 9), (8, 104, 16, 10, 10)):
        near.clump(x, y, rx, ry, LF, sd + 60, -1 if x > 50 else 1, 4)
    for x, y in ((100, 92), (78, 70), (92, 36)): near.rect(x, y, 3, 2, LF[1])
    near.light(120, 196, 150, '#ffd880', .14, 4, 50)
    fg = Layer()
    D = ['#3c744c', '#285844', '#1c443c', '#123034']
    for i in range(34):
        r = np.random.RandomState(900 + i); sgn = r.choice([-1, 1]); x = r.uniform(-4, 72) if sgn < 0 else r.uniform(408, 486)
        fg.tuft(x, 274, 32 - abs(x - (0 if sgn < 0 else 480)) * .26, D, 950 + i, 9, .15 * -sgn)
    for x, y, c in ((16, 250, '#ff9ab0'), (40, 260, '#ffd860'), (456, 248, '#c8a8ff'), (436, 262, '#ffffff'), (470, 258, '#ff9ab0')):
        fg.line(x, y + 2, x + 1, 270, '#285844', 1)
        for dx, dy in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, 1), (1, -1), (-1, 1)): fg.put(x + dx, y + dy, c)
        fg.put(x, y, '#ffe9a0')
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'title': title}
META = {'title': dict(ambient='petals', glow='#ffe4a0')}
if __name__ == '__main__': run(ALL)
