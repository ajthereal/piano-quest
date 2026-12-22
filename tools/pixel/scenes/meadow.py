"""Melody Meadow: 1 Whispering Meadow (golden morning), 2 Echo Woods, 3 Crystal Caverns.   python3 tools/pixel/scenes/meadow.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
from extra import trunk, shadow, vgrad, note, bez, stroke, grid, facets, crystal, cluster
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'scenes')

def meadow1():
    L = 1   # the sun is on the right
    sky = Layer(); sky.sky([(0, '#3f6fc4'), (.32, '#6fa9e6'), (.6, '#b9dcf0'), (.78, '#ffe3b8'), (1, '#ffc98a')], 0, 172, 1.0, 20); sky.sun(372, 92, 13, '#fffbe6', '#ffe9a8', 84, 4, .42)
    C = ['#fffdf2', '#ffe9cf', '#f2c9c0', '#c3b4d8', '#9a9fd4']
    for x, y, w, h, k in ((70, 52, 118, 30, 3), (214, 30, 70, 17, 8), (300, 62, 60, 12, 21), (446, 40, 96, 24, 12), (150, 88, 64, 10, 31)): sky.cloud(x, y, w, h, C, k, L)
    far = Layer(); air = '#bcd9ee'
    far.ridge(156, 74, 92, 14, fade(ramp('#e9e4f2', '#5b6aa8', 5, '#9fb0d8'), air, .42), L, snow=['#ffffff', '#cfdcf2'], floor=190)
    far.ridge(168, 36, 60, 27, fade(ramp('#c9e0dc', '#4f7fa0', 5, '#8fbccb'), air, .3), L, floor=196)
    mid = Layer(); G1 = ramp('#d9ee9a', '#3f8f63', 6, '#86c56e'); G2 = ramp('#c5e57e', '#2c7a50', 6, '#6db85c'); T1 = ramp('#c9e67a', '#1f5f4a', 6, '#5aa653'); BK = ['#b98a5a', '#7d5636', '#4a3226']
    top = mid.hill(158, 9, 120, 5, fade(G1, air, .3), L)
    for i, x in enumerate((8, 22, 38, 52, 70, 86, 250, 266, 280, 418, 432, 450, 468)): mid.tree(x, top[min(479, x)] + 3, 17 + (i * 7) % 9, fade(T1, air, .32), fade(BK, air, .3), 40 + i, L, 1.15, 2)
    # the music pavilion on the hill: white columns, a gold roof
    px, py = 158, int(top[158]) + 3
    for i in range(6): mid.rect(px - 20 + i * 8 - 1, py - 26, 3, 24, ['#fffdf2', '#f3e6d2', '#d5c4c8'][min(2, i // 2) if L < 0 else 2 - min(2, i // 2)])
    mid.rect(px - 25, py - 3, 52, 3, '#f3e6d2'); mid.rect(px - 28, py, 58, 3, '#cdb9c4'); mid.rect(px - 24, py - 30, 50, 4, '#fff6e0'); mid.rect(px - 24, py - 26, 50, 1, '#c9b0b8')
    for j in range(17): w = 25 * math.sqrt(1 - (j / 17) ** 2); mid.rect(px + 1 - w, py - 31 - j, w * 2, 1, '#d98f3a'); mid.rect(px + 1, py - 31 - j, w * .9, 1, '#ffcf6a'); mid.rect(px + 1 + w * .45, py - 31 - j, w * .3, 1, '#fff0b0')
    mid.rect(px, py - 54, 2, 7, '#ffe9a0'); mid.rect(px - 1, py - 55, 4, 3, '#fff6d0')
    top2 = mid.hill(171, 7, 150, 9, fade(G2, air, .12), L)
    # the river comes down between the hills and catches the sun
    yy, xx = np.mgrid[0:H, 0:W]; cx = 352 + np.sin(yy / 7.0) * 9 + (yy - 170) * .55; rw = 4 + np.clip(yy - 168, 0, 99) * .55; m = (np.abs(xx - cx) < rw) & (yy > 168) & (yy < 193); mid.water(m, ['#fff3cf', '#bfe6f2', '#79bfe6', '#4f93cf'], 4, '#fffbe6', 366)
    for i, (x, h) in enumerate(((16, 46), (44, 38), (70, 30), (228, 27), (254, 34), (282, 26), (424, 32), (450, 44), (474, 38))): mid.tree(x, top2[min(479, x)] + 8, h, fade(T1, air, .1), BK, 70 + i, L, 1.05, 3)
    for i, x in enumerate((92, 108, 206, 304, 322, 404)): mid.bush(x, top2[x] + 9, 20 + i % 3 * 5, 11, fade(T1, air, .1), 90 + i, L)
    near = Layer(); g = ramp('#e2ef8c', '#1f6b49', 7, '#79bf4e'); near.ground(184, g, 11, L, 1.0)
    near.path([(-10, 206), (120, 204), (250, 209), (380, 204), (490, 207)], [40, 46, 52, 48, 44], ['#fbe3b0', '#eac68a', '#d3a56d', '#b28455', '#8d6446'], 6)
    on = lambda x, y: 192 < y < 222
    near.flowers(5, 150, 187, 266, ['#ffffff', '#ff8fb0', '#ffd45e', '#b79bff', '#ff6f6f'], '#2f7a48', on)
    for i in range(46): r = np.random.RandomState(300 + i); x = r.randint(0, W); y = r.choice([190, 191, 224, 230, 238, 248, 258]); near.tuft(x, y + 4, 5 + (y - 186) * .11, g[1:6], 500 + i)
    near.rock(52, 232, 30, 15, ['#f2ead8', '#c9c0c4', '#938fae', '#63638c'], 3, L, ['#cfe58a', '#86b95a', '#4f8f56']); near.rock(74, 236, 16, 8, ['#f2ead8', '#c9c0c4', '#938fae', '#63638c'], 5, L)
    near.light(372, 176, 120, '#ffdf9a', .32, 5, 60)
    fg = Layer(); D = ['#2f7f58', '#1f5f4c', '#174a45', '#12383c']
    for i in range(30): r = np.random.RandomState(700 + i); s = r.choice([-1, 1]); x = (r.uniform(-4, 74) if s < 0 else r.uniform(406, 486)); fg.tuft(x, 274, 34 - abs(x - (0 if s < 0 else 480)) * .28, D, 800 + i, 9, .15 * -s)
    for i, (x, y, rx, ry) in enumerate(((-4, 2, 58, 22), (34, -4, 48, 20), (-8, 26, 26, 22), (70, -8, 34, 14))): fg.clump(x, y, rx, ry, ['#6fae58', '#3f8552', '#245f4c', '#174a45', '#12383c'], 900 + i, L, 4)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def fern(l, x, y, h, cols, seed, light=1):
    """a fern: curved fronds with leaflets"""
    r = np.random.RandomState(seed)
    for i, a in enumerate((-1.0, -.55, -.15, .3, .68, 1.05)):
        a += r.uniform(-.1, .1); ln = h * r.uniform(.8, 1.15); lit = a * light > -.2; c, c2 = (cols[0], cols[1]) if lit and i % 2 else (cols[1], cols[2]) if lit else (cols[2], cols[3])
        pts = bez([(x, y), (x + a * ln * .45, y - ln * 1.05), (x + a * ln * 1.15, y - ln * .45 + abs(a) * ln * .25)], 14)
        stroke(l, pts, c2)
        for k in range(2, 14):
            px, py = pts[k]; w = max(1, int(ln * .17 * (1 - k / 15.0) + 1)); l.rect(px - w, py, w, 1, c); l.rect(px + 1, py, w, 1, c2); l.put(px - w, py + 1, c2); l.put(px + w, py + 1, c2)

def shroom(l, x, y, s, seed=1):
    l.rect(x - s // 3, y - s, max(2, s * 2 // 3), s, '#e8d9b8'); l.rect(x - s // 3, y - s, 1, s, '#b3a287')
    for j in range(s):
        w = int(round((s + 1) * math.sqrt(max(0, 1 - (j / s) ** 2)))); yy = y - s - j
        l.rect(x - w, yy, w * 2 + 1, 1, '#c8363c'); l.rect(x - w, yy, max(1, w // 2), 1, '#8a2440'); l.rect(x + w // 2, yy, max(1, w // 2), 1, '#ee5a45')
    l.rect(x - s - 1, y - s + 1, 2 * s + 3, 1, '#6e1f3a')
    r = np.random.RandomState(seed)
    for i in range(max(2, s // 2)): px = x + r.randint(-s + 1, s - 1); py = y - s - r.randint(1, max(2, s - 1)); l.rect(px, py, 2 if s > 5 else 1, 1, '#fff0d8')

def meadow2():
    L = 1   # late morning, the sun is high on the right
    yy, xx = grid()
    sky = Layer(); sky.sky([(0, '#2b6355'), (.25, '#4e9170'), (.5, '#9fd09a'), (.68, '#e9f4bd'), (1, '#9cc99a')], 0, H, 1.0, 22); sky.light(322, 92, 170, '#fff6c0', .5, 6, 120); sky.rays(410, -80, '#fff6b8', 17, 7, .8, 380, math.pi * .66, .5)
    air = '#b9e0b4'
    # ---- far: a wall of pale trunks under soft leaf masses
    far = Layer(); FL = fade(ramp('#b4dc8e', '#2f6e68', 5, '#6ba980'), air, .42); FB = fade(['#8aa89a', '#5f8586', '#4a6b76', '#3c5868'], air, .44)
    r = np.random.RandomState(8)
    for x in (6, 34, 58, 96, 122, 152, 204, 232, 262, 290, 352, 378, 404, 446, 470):
        w = int(r.randint(5, 11)); lean = r.uniform(-5, 5); trunk(far, [(x + lean, 0, w * .8), (x, 140, w), (x, 176, w * 1.7)], FB, L, x, .4)
        if r.rand() < .6: trunk(far, [(x + lean + 14 * (1 if x % 2 else -1), 40, 2), (x + lean * .5, 80, w * .4)], FB, L, x + 1, 0)
    for i in range(24): x = -10 + i * 21 + r.randint(-9, 9); far.clump(x, (4, 34, 16, 52, 8, 24)[i % 6] + r.randint(-7, 9), r.randint(17, 34), r.randint(10, 21), fade(FL, air, .2) if i % 6 == 3 else FL, 40 + i, L, 3)
    far.hill(166, 9, 60, 5, FL[1:], L, .3)
    for i in range(30): x = i * 17 + r.randint(-6, 6); far.clump(x, 171 + r.randint(-4, 7), 14, 8, FL, 90 + i, L, 2)
    far.rays(392, -70, '#fff4b4', 5, 8, .95, 330, math.pi * .68, .42)
    # ---- mid: bank, brook, bridge, the violin tree
    mid = Layer(); G = fade(ramp('#cbe77a', '#1d5a4c', 6, '#5e9d55'), air, .1); BK = fade(ramp('#c9a06a', '#2e2230', 6, '#76503f'), air, .12); MOSS = fade(ramp('#d6ea6e', '#2c6a46', 5, '#7fae45'), air, .08)
    for x, w in ((24, 17), (112, 13), (372, 15), (436, 12)):
        trunk(mid, [(x - 3, 0, w * .8), (x, 130, w), (x + 1, 180, w * 1.15), (x + 1, 190, w * 2.1)], fade(BK, air, .16), L, x, 1, fade(MOSS, air, .15), .34)
    top = mid.hill(184, 4, 90, 17, G, L, .28, G[0])
    # the brook winds down under the bridge
    cx = 276 + np.sin((yy - 170) / 8.0) * 5 + np.clip(yy - 186, 0, 99) * -.5; rw = 11 + np.clip(yy - 176, 0, 99) * .9
    br = (np.abs(xx - cx) < rw) & (yy > 176) & (yy < 197); mid.mask((np.abs(xx - cx) < rw + 2) & (yy > 176) & (yy < 197), '#2f5a50'); mid.water(br, ['#e8ffe8', '#9fe0d2', '#52aeb4', '#32788e'], 4, '#fffde0', 286)
    # the stone bridge: a humped deck on one arch
    S = ['#e6ead0', '#b7bfa6', '#878f88', '#5b666c', '#3e4a58']
    def deck(x): return 172 - 9 * max(0, 1 - ((x - 276) / 38.0) ** 2)
    for x in range(234, 320):
        d = int(round(deck(x))); arch = 188 - 13 * math.sqrt(max(0, 1 - ((x - 276) / 17.0) ** 2)) if abs(x - 276) < 17 else None
        bot = int(arch) if arch else 188; mid.rect(x, d, 1, bot - d, S[2]); mid.rect(x, d, 1, 2, S[0]); mid.rect(x, d + 2, 1, 2, S[1])
        if arch: mid.rect(x, bot - 2, 1, 2, S[1] if x > 276 else S[3]); mid.rect(x, bot, 1, 2, S[4])
        else: mid.rect(x, 186, 1, 3, S[3])
    for x in range(240, 316, 11): d = int(deck(x)); mid.rect(x, d + 4, 1, 5, S[3]); mid.rect(x + 5, d + 9, 1, 5, S[3]); mid.rect(x + 1, d + 9, 9, 1, S[3])
    for x in range(238, 318, 13): d = int(deck(x)); mid.rect(x, d - 7, 4, 7, S[2]); mid.rect(x + 2, d - 7, 2, 7, S[1]); mid.rect(x - 1, d - 9, 6, 2, S[0])
    stroke(mid, [(x, deck(x) - 6) for x in range(240, 316, 4)], S[1], 2)
    for x, n in ((244, 9), (262, 5), (309, 7)): mid.clump(x, deck(x) + 3, n, 3, MOSS, x, L, 2)
    # the hollow tree shaped like a violin
    VB = ramp('#edbb72', '#3a1e30', 6, '#9a5a3c')
    half = bez([(0, 68), (16, 66), (19, 84), (13, 93)], 24) + bez([(13, 93), (7, 101), (7, 114), (16, 119)], 24) + bez([(16, 119), (31, 126), (30, 164), (19, 176)], 30) + bez([(19, 176), (16, 184), (22, 188), (34, 192)], 14) 
    vx = 182; pts = [(vx + a, b) for a, b in half] + [(vx - a, b) for a, b in half[::-1]]; vm = mid.polymask(pts)
    u = (xx - vx) / 27.0; v = .5 - np.clip(u * 1.1, -.6, .6) * .55 + np.clip((yy - 150) / 90, -.2, .3) * .5 + noise2(31, W, H, 4, 22) * .2; mid.shade(vm, np.clip(v, 0, .999), VB)
    edge = vm & ~np.roll(vm, 2, 1); mid.mask(edge, VB[5]); mid.mask(vm & ~np.roll(vm, -2, 1), VB[1]); mid.mask(vm & ~np.roll(vm, 2, 0), VB[1])
    # neck and scroll, broken and mossy
    trunk(mid, [(vx, 30, 8), (vx, 72, 11)], VB, L, 61, .7)
    scroll = bez([(vx - 4, 34), (vx - 6, 14), (vx + 16, 14), (vx + 15, 30)], 24) + bez([(vx + 15, 30), (vx + 13, 42), (vx - 1, 38), (vx + 3, 28)], 20) + bez([(vx + 3, 28), (vx + 5, 23), (vx + 11, 25), (vx + 8, 30)], 10)
    stroke(mid, scroll, VB[2], 5); stroke(mid, [(a + 1, b - 1) for a, b in scroll], VB[1], 2)
    for py in (44, 54): mid.rect(vx - 13, py, 9, 3, VB[2]); mid.rect(vx - 15, py - 1, 3, 5, VB[1]); mid.rect(vx + 6, py + 4, 9, 3, VB[1]); mid.rect(vx + 14, py + 3, 3, 5, VB[0])
    for d in (-2, 1, 4): mid.line(vx + d - 1, 68, vx + d - 1, 134, '#e8d9a0')
    # the hollow
    hm = mid.polymask(bez([(vx, 134), (vx + 14, 137), (vx + 13, 172), (vx + 8, 180)], 20) + bez([(vx - 8, 180), (vx - 13, 172), (vx - 14, 137), (vx, 134)], 20))
    mid.mask(hm, '#1d1024'); mid.mask(hm & (yy > 168), '#3a2030'); mid.mask(hm & ~np.roll(hm, -2, 1), VB[0]); mid.mask(hm & ~np.roll(hm, 2, 1), VB[4])
    mid.light(vx, 166, 16, '#ffcf6a', .75, 4, 20)
    for px, py in ((vx - 4, 164), (vx + 5, 156), (vx + 1, 171)): mid.rect(px, py, 2, 2, '#fff2a8')
    # f-holes and bridge
    for s in (-1, 1):
        f = bez([(vx + s * 16, 137), (vx + s * 23, 132), (vx + s * 17, 148), (vx + s * 20, 156)], 14) + bez([(vx + s * 20, 156), (vx + s * 23, 168), (vx + s * 17, 170), (vx + s * 17, 165)], 10)
        stroke(mid, f, '#2a1428', 2); mid.ell(vx + s * 16, 138, 2, 2, '#2a1428'); mid.ell(vx + s * 18, 166, 2, 2, '#2a1428')
    for a, b, rx, ry, s in ((vx + 10, 71, 9, 4, 1), (vx - 12, 76, 8, 4, 2), (vx + 1, 33, 8, 3, 3), (vx - 24, 189, 13, 5, 4), (vx + 22, 190, 15, 5, 5), (vx + 20, 122, 7, 4, 6)): mid.clump(a, b, rx, ry, MOSS, 70 + s, L, 2)
    for a, b, h, s in ((142, 193, 17, 1), (216, 192, 13, 2), (332, 193, 19, 3), (86, 193, 16, 4), (404, 193, 17, 5), (226, 196, 9, 6)): fern(mid, a, b, h, G[0:5], 80 + s)
    shroom(mid, 207, 192, 5, 3); shroom(mid, 217, 193, 3, 4); shroom(mid, 347, 191, 4, 5)
    mid.rays(404, -60, '#fff2a8', 11, 7, .9, 330, math.pi * .69, .44)
    far.rays(300, -90, '#fffbd0', 14, 6, .6, 360, math.pi * .63, .36)
    # ---- near: the forest floor, two giants
    near = Layer(); g = ramp('#d9e47c', '#163f3e', 7, '#57913f'); near.ground(195, g, 21, L, .8)
    near.path([(-10, 209), (110, 207), (240, 211), (370, 207), (490, 210)], [34, 40, 44, 40, 36], ['#dcc88a', '#c4a870', '#a2855c', '#7d654c', '#584a40'], 16)
    k = (yy >= 195) & (yy < 200) & ((np.abs(xx - cx) < rw * .9)); near.p[k] = 0
    near.water(k, ['#e8ffe8', '#9fe0d2', '#52aeb4', '#32788e'], 9)
    # it comes out again below the path
    cx2 = 256 - (yy - 224) * .9 + np.sin((yy - 224) / 6.0) * 7; rw2 = 6 + np.clip(yy - 224, 0, 99) * .5
    bank = (np.abs(xx - cx2) < rw2 + 3) & (yy > 221) & (near.p[..., 3] > 0); near.mask(bank, '#2b5448'); near.mask(bank & (xx - cx2 > rw2), '#8fb452'); w2 = (np.abs(xx - cx2) < rw2) & (yy > 223); near.water(w2, ['#bdeedc', '#6cc0ba', '#3d8f9c', '#2a6478'], 12)
    for a, b, ww in ((262, 226, 12), (232, 247, 15), (214, 262, 17), (262, 250, 10)): near.rock(a, b, ww, ww * .5, ['#d6dcc0', '#a2ab98', '#6e7a7a', '#47565e'], a, L, ['#dcee6a', '#8fbc48', '#4f8a40'])
    B = ramp('#c89c60', '#1c1826', 7, '#5c4038'); NM = ramp('#dcee6a', '#1b4a3a', 6, '#649a3c')
    for x, w, sd in ((56, 46, 2), (428, 52, 3)):
        shadow(near, x - 14, 201, w * .9, 6, '#10302e', .5)
        for dx, ww, yb in ((-w * .9, 9, 203), (w * .82, 9, 201), (-w * .42, 12, 206), (w * .36, 10, 205)): trunk(near, [(x + dx * .28, 166, ww), (x + dx * .62, 190, ww), (x + dx, yb, 3)], B, L, sd + int(dx), .5, NM, .42)
        trunk(near, [(x - 4, 0, w * .8), (x + 2, 70, w * .74), (x - 1, 140, w * .82), (x, 180, w), (x, 196, w * 1.35), (x, 201, w * 1.45)], B, L, sd, 1.3, NM, .42)
        for i, (dx, dy, rx) in enumerate(((-w * .5, 197, 12), (w * .45, 199, 14), (w * .1, 201, 9))): near.clump(x + dx, dy, rx, 4, NM, sd * 10 + i, L, 2)
    # a knot hole and shelf fungi
    near.ell(62, 118, 6, 10, B[5]); near.ell(63, 119, 4, 8, '#160f1e')
    for a, b, w in ((404, 120, 12), (400, 131, 8), (72, 156, 10)):
        near.rect(a, b, w, 2, '#f0d09a'); near.rect(a + 1, b + 2, w - 2, 2, '#c0885a'); near.rect(a + 3, b + 4, w - 6, 1, '#6e4a3e')
    for x, y, h, s in ((100, 201, 20, 1), (18, 204, 24, 2), (380, 201, 18, 3), (474, 203, 24, 4)): fern(near, x, y, h, ramp('#d2e870', '#1b4a3a', 4, '#6ca447'), s)
    shroom(near, 92, 200, 8, 7); shroom(near, 108, 202, 5, 8); shroom(near, 388, 201, 6, 9)
    r = np.random.RandomState(44)
    for i in range(34): x = r.randint(0, W); y = r.choice([196, 224, 230, 238, 248, 258]); near.tuft(x, y + 4, 4 + (y - 190) * .1, g[1:6], 500 + i)
    for x, y, h, s in ((132, 248, 15, 12), (356, 244, 14, 13), (316, 264, 12, 14)): fern(near, x, y, h, ramp('#b8d868', '#173c38', 4, '#4f8a40'), s)
    near.rock(322, 238, 30, 13, ['#d6dcc0', '#a2ab98', '#6e7a7a', '#47565e'], 3, L, NM[0:4]); near.rock(176, 232, 18, 8, ['#d6dcc0', '#a2ab98', '#6e7a7a', '#47565e'], 4, L, NM[0:4])
    shroom(near, 306, 240, 5, 2)
    near.light(232, 210, 105, '#fff0a0', .3, 4, 24); near.light(330, 200, 60, '#fff0a0', .22, 3, 18)
    # ---- fg: dark leaves and ferns at the corners
    fg = Layer(); D = ['#57954c', '#2f6a48', '#1b4a40', '#102f36', '#0b222c']
    trunk(fg, [(-2, 0, 26), (0, 210, 24), (6, 270, 44)], ['#3a3440', '#2b2834', '#1f1d2a', '#161521'], L, 5, 1, D[1:], .3)
    for i, (x, y, rx, ry) in enumerate(((8, 6, 56, 22), (60, -6, 40, 17), (14, 30, 24, 15), (470, 4, 52, 24), (424, -8, 46, 17), (478, 34, 22, 17), (380, -10, 30, 13), (108, -10, 26, 12))): fg.clump(x, y, rx, ry, D, 900 + i, L, 4)
    for x, y, rx in ((66, 14, 2), (438, 12, 2), (100, 2, 2)): fg.line(x, y, x - 2, y + 30, D[3]); fg.clump(x - 2, y + 34, 7, 6, D, x, L, 3)
    for x, y, h, s in ((4, 272, 42, 21), (50, 276, 30, 22), (474, 272, 44, 23), (430, 278, 28, 24)): fern(fg, x, y, h, D[0:4], s)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

CY = ['#f2ffff', '#9af2f4', '#3fc2dc', '#2278b0', '#16406e']
PK = ['#fff2fc', '#ffaee4', '#e862c0', '#a23a9e', '#57256e']

def gear(l, cx, cy, r, n, cols, spokes=5, rot=0.0):
    """a brass cog seen flat on, lit from the upper left"""
    yy, xx = grid(); d = np.hypot(xx - cx, yy - cy); a = np.arctan2(yy - cy, xx - cx) + rot
    teeth = np.where(np.sin(a * n) > 0, r + max(3, r * .13), r); hole = r * .66; sp = (np.abs(np.sin((a) * spokes / 2.0)) * d < max(2, r * .09))
    m = (d <= teeth) & ((d >= hole) | (d <= r * .24) | sp); lit = ((xx - cx) * -.6 + (yy - cy) * -.8) / (r + 1)
    v = .55 - lit * .32 + noise2(int(r * 7 + cx) % 999, W, H, 9, 9) * .1; l.shade(m, np.clip(v, 0, .999), cols)
    l.mask(m & ~np.roll(m, -1, 0), cols[-1]); l.mask(m & ~np.roll(m, 1, 0) & (lit > 0), cols[0])
    l.ell(cx, cy, max(2, r * .1), max(2, r * .1), cols[-1]); l.put(cx - 1, cy - 1, cols[0])

def stalactite(l, x, y0, ln, w, cols, seed):
    r = np.random.RandomState(seed); pts = [(x - w / 2, y0)]; tipx = x + r.uniform(-w * .1, w * .1)
    l.poly([(x - w / 2, y0), (x + w / 2, y0), (x + w * .24, y0 + ln * .4), (x + w * .14, y0 + ln * .55), (tipx + 1, y0 + ln), (tipx, y0 + ln), (x - w * .18, y0 + ln * .5), (x - w * .28, y0 + ln * .3)], cols[2])
    l.poly([(x - w / 2, y0), (x - w * .1, y0), (tipx, y0 + ln), (x - w * .18, y0 + ln * .5), (x - w * .28, y0 + ln * .3)], cols[1])
    l.poly([(x + w * .18, y0), (x + w / 2, y0), (x + w * .24, y0 + ln * .4), (tipx + 1, y0 + ln)], cols[3])
    l.line(x - w * .28, y0 + ln * .3, x - w * .18, y0 + ln * .5, cols[0]); l.line(x - w * .18, y0 + ln * .5, tipx, y0 + ln, cols[0])

def meadow3():
    L = -1   # the great crystals on the left are the key light
    yy, xx = grid()
    ROCK = ['#6a78ae', '#4f5a92', '#3d4376', '#2e305c', '#232246', '#191732', '#110f24']
    sky = Layer(); dist = np.hypot((xx - 250) / 250.0, (yy - 120) / 160.0); facets(sky, yy >= 0, ROCK, 5, 34, 1.3, base=.6, fall=np.clip(dist - .45, 0, 1) * .5, crack=False)
    sky.mask((noise2(9, W, H, 34, 26) > .55) & (yy < 160), '#1b1936'); sky.mask((noise2(9, W, H, 34, 26) > .72) & (yy < 160), '#131128')
    sky.light(246, 112, 150, '#3f9ab8', .45, 5, 110)
    # ---- far: the Conductor's clock, half in the dark
    far = Layer(); BR = ['#ffe6a0', '#e0ae58', '#b07c40', '#7a5236', '#4c342e', '#2c2028']
    cx, cy, R = 262, 98, 60
    gear(far, cx - 66, cy + 30, 27, 12, BR[1:], 5, .2); gear(far, cx + 66, cy - 22, 34, 16, BR[2:] + ['#1c1520'], 6, .1); gear(far, cx + 70, cy + 42, 21, 10, BR[1:], 4); gear(far, cx - 56, cy - 40, 18, 9, BR[2:], 4, .3); gear(far, cx - 90, cy - 4, 11, 8, BR[2:], 3); gear(far, cx + 24, cy - 66, 15, 9, BR[3:] + ['#1c1520'], 3)
    d = np.hypot(xx - cx, yy - cy); lit = ((xx - cx) * -.75 + (yy - cy) * -.66) / R
    far.mask(d <= R + 3, '#1b1428')
    far.shade(d <= R + 1, np.clip(.45 - lit * .5, 0, .999), BR); far.shade(d <= R - 5, np.clip(.55 + lit * .45, 0, .999), BR); far.shade(d <= R - 9, np.clip(.45 - lit * .4, 0, .999), BR[1:])
    face = ['#fdf0c8', '#ecd6a4', '#cdb18a', '#a58c7c', '#7d6a70', '#584c60']
    far.shade(d <= R - 12, np.clip(.36 - lit * .4 + noise2(3, W, H, 26, 20) * .14, 0, .999), face)
    far.mask((d <= R - 26) & (d > R - 28), '#8a7268'); far.mask((d <= R - 14) & (d > R - 15), '#8a7268')
    ink = '#3a2838'
    for i in range(12):
        a = i / 12 * 2 * math.pi - math.pi / 2; x, y = cx + math.cos(a) * (R - 20), cy + math.sin(a) * (R - 20)
        if i % 3 == 0: note(far, int(x), int(y) - 6, ink, 2 if False else 1); note(far, int(x) + 1, int(y) - 6, ink, 1)
        else: far.line(cx + math.cos(a) * (R - 23), cy + math.sin(a) * (R - 23), cx + math.cos(a) * (R - 17), cy + math.sin(a) * (R - 17), ink, 2)
    for i in range(12): a = i / 12 * 2 * math.pi; far.rect(cx + math.cos(a) * (R - 7) - 1, cy + math.sin(a) * (R - 7) - 1, 2, 2, BR[0] if math.cos(a) + math.sin(a) < 0 else BR[2])
    # hands: a conductor's baton and a quaver
    for dx, dy, t, c in ((3, 3, 3, '#8f7670'), (0, 0, 3, ink)):
        far.line(cx + dx, cy + dy, cx - 22 + dx, cy - 26 + dy, c, t); far.ell(cx - 23 + dx, cy - 27 + dy, 4, 4, c)
        far.line(cx + dx, cy + dy, cx + 33 + dx, cy - 19 + dy, c, 2); far.line(cx + 33 + dx, cy - 19 + dy, cx + 29 + dx, cy - 26 + dy, c, 2); far.line(cx - 10 + dx, cy + 6 + dy, cx + dx, cy + dy, c, 2)
    far.ell(cx, cy, 6, 6, BR[3]); far.ell(cx - 1, cy - 1, 4, 4, BR[1]); far.rect(cx - 3, cy - 3, 2, 2, BR[0])
    # the dark takes the upper right
    k = np.clip(((xx - cx) * .6 - (yy - cy) * .55) / 68 + .05, 0, 1); q = np.floor(k * 5) / 5 * .82; a = far.p[..., 3] > 0; far.p[a, :3] = (far.p[a, :3] * (1 - q[a][:, None]) + np.array(rgb('#14112a')) * q[a][:, None]).astype(np.uint8)
    far.add(np.clip(1 - np.hypot(xx - 196, yy - 160) / 120, 0, 1) * (far.p[..., 3] > 0), '#54c8d8', 4, .3)
    # ---- mid: pillars, stalactites, the lake and crystals
    mid = Layer(); R2 = ['#96a8dc', '#6876b0', '#495088', '#2b2a54', '#1f1c3c', '#141228']
    def column(pts, seed, lit_side=1):
        m = mid.polymask(pts); facets(mid, m, R2, seed, 19, .8, base=.52); mid.mask(m & ~np.roll(m, 2 * lit_side, 1), R2[1]); mid.mask(m & ~np.roll(m, -2 * lit_side, 1), R2[5])
    for c0, sd in ((54, 71), (420, 72)):
        off = np.abs(xx - c0 - noise1(sd, H, 34)[:, None] * 9 - noise2(sd, W, H, 8, 8) * 4)
        for w_, t_ in ((24, .28), (17, .28), (10, .28)): sky.tint((off < w_) & (yy < 175), '#0e0c20', t_)
    column([(-4, 0), (58, 0), (40, 24), (34, 70), (44, 120), (38, 150), (62, 182), (-4, 186)], 11)
    column([(412, 0), (484, 0), (484, 186), (416, 180), (436, 140), (428, 100), (444, 46)], 12, 1)
    def ledge(x, y, w, seed):
        m = mid.polymask([(x - w, y), (x + w, y - 1), (x + w * .6, y + 6), (x + 2, y + 14), (x - w * .7, y + 7)]); facets(mid, m, R2, seed, 9, 1.0, base=.45); mid.rect(x - w, y, w * 2, 1, '#93a6da'); mid.rect(x - w + 2, y + 1, w * 2 - 4, 1, R2[1])
    ledge(34, 104, 18, 81); ledge(434, 118, 20, 82)
    ST = ['#8d9ed0', '#5a679e', '#3f4576', '#262650']
    for x, ln, w, s in ((74, 40, 20, 1), (94, 22, 11, 2), (130, 54, 22, 3), (148, 26, 12, 4), (188, 30, 15, 5), (212, 14, 9, 6), (318, 26, 13, 7), (342, 48, 21, 8), (360, 24, 10, 9), (394, 34, 16, 10), (114, 15, 9, 11), (270, 12, 10, 12), (296, 20, 9, 13)): stalactite(mid, x, -2, ln, w, ST, s)
    for x in range(56, 432, 14): r = np.random.RandomState(x); stalactite(mid, x + r.randint(-5, 5), -3, r.randint(7, 15), r.randint(10, 18), ST[1:] + ['#1c1a3a'], x)
    # the far shore of the lake
    shore = 165 + noise1(21, W, 46) * 4 - np.clip(1 - np.abs(xx[0] - 130) / 60.0, 0, 1) * 6
    sm = (yy >= shore[None, :]) & (yy < 174); facets(mid, sm, R2, 23, 12, 1.6, base=.55); mid.mask(sm & (yy < shore[None, :] + 1.5), R2[1])
    for x, h, w, s in ((150, 22, 8, 1), (162, 13, 6, 2), (360, 16, 7, 3), (206, 9, 5, 4)): stalactite_up = [(x - w / 2, 168), (x - 1, 168 - h), (x + 1, 168 - h), (x + w / 2, 168)]; mid.poly(stalactite_up, R2[2]); mid.poly([(x - w / 2, 168), (x - 1, 168 - h), (x, 168)], R2[1])
    mid.light(96, 156, 74, '#3fd0e0', .6, 5, 62); mid.light(384, 154, 70, '#e860c8', .55, 5, 58)
    cluster(mid, 96, 174, 52, CY, 4); cluster(mid, 384, 174, 48, PK, 8); mid.light(178, 164, 34, '#e860c8', .4, 4, 26); mid.light(332, 164, 36, '#3fd0e0', .4, 4, 26); cluster(mid, 178, 171, 27, PK, 9); cluster(mid, 332, 171, 24, CY, 10); cluster(mid, 434, 118, 20, CY, 12); cluster(mid, 34, 104, 18, PK, 13)
    # the underground lake: still and deep, holding everything upside down
    lake = (yy >= 174) & (yy < 197)
    WA = ['#7fe6ea', '#2d86a4', '#1d5578', '#173a5c', '#101f3c']
    mid.water(lake, WA[1:], 31)
    img = Layer(); img.over(sky); img.over(far); img.over(mid)
    for y in range(174, 197):
        d_ = y - 174; src = max(0, 173 - int(d_ * 3.2)); shift = int(round(math.sin(y * 1.9) * (1 + d_ / 9.0)))
        row = np.roll(img.p[src, :, :3], shift, axis=0).astype(float); t = .42 + d_ / 70.0; mid.p[y, :, :3] = (row * (1 - t) + np.array(rgb('#173a62')) * t).astype(np.uint8); mid.p[y, :, 3] = 255
    r = np.random.RandomState(32)
    for i in range(70): y = r.randint(176, 196); x = r.randint(0, W); mid.rect(x, y, r.randint(4, 6 + (y - 174) // 2), 1, WA[2] if r.rand() < .7 else WA[1])
    for gx, c in ((96, '#a8fbff'), (384, '#ffb8ea'), (262, '#ffe6a8')):
        for i in range(17): y = 175 + int(r.rand() * 21); w = r.randint(2, 9); mid.rect(gx + r.normal() * (4 + (y - 174) * .3) - w // 2, y, w, 1, c)
    for x in range(W):
        if (x * 7 // 23) % 3: mid.put(x, 174, '#4fb4c8' if 70 < x < 130 or 355 < x < 415 else '#2d6488')
    # ---- near: the shore we stand on
    near = Layer(); FL = ['#8c92bc', '#6e739f', '#585b86', '#47486f', '#38375a', '#2a2848', '#1c1a34']
    edge = 196 + noise1(41, W, 34) * 2.2; m = yy >= edge[None, :]
    v = .36 + np.clip((yy - 200) / 70.0, 0, 1) * .34 + noise2(43, W, H, 46, 7) * .13; near.shade(m, np.clip(v, 0, .999), FL, .3); near.mask(m & (yy < edge[None, :] + 1.5), '#a9d8e4'); near.mask(m & (yy >= edge[None, :] + 1.5) & (yy < edge[None, :] + 3.5), FL[1])
    facets(near, m & (yy > 226 + noise1(44, W, 40) * 5), FL[1:], 45, 24, 2.4, base=.5)
    r = np.random.RandomState(46)
    for i in range(300): y = 199 + int(r.rand() ** .9 * 68); x = r.randint(0, W); w = r.randint(2, 4 + (y - 196) // 9); calm = y < 224; near.rect(x, y, w, 1, FL[2] if calm else FL[1]); near.rect(x, y + 1, w, 1, FL[4] if calm else FL[5])
    near.light(70, 206, 130, '#3fd0e0', .38, 5, 30); near.light(420, 208, 120, '#e860c8', .34, 5, 30); near.light(250, 204, 90, '#ffd890', .2, 3, 16)
    for x, y, w, h, s in ((24, 230, 46, 24, 1), (58, 236, 24, 12, 2), (452, 236, 52, 26, 3), (418, 242, 22, 11, 4), (150, 252, 20, 10, 5), (318, 236, 14, 7, 6)): near.rock(x, y, w, h, ['#aab4dc', '#6a719e', '#444672', '#27254a'], s, L)
    near.light(40, 214, 44, '#3fd0e0', .5, 4); cluster(near, 40, 214, 30, CY, 21); near.light(444, 218, 40, '#e860c8', .5, 4); cluster(near, 446, 218, 28, PK, 22)
    cluster(near, 164, 256, 17, PK, 23); near.light(164, 250, 22, '#e860c8', .3, 3); cluster(near, 306, 262, 14, CY, 24); near.light(306, 258, 22, '#3fd0e0', .3, 3); cluster(near, 74, 250, 12, CY, 25)
    # ---- fg
    fg = Layer(); DK = ['#3c4272', '#24234a', '#1a1836', '#110f26']
    for x, ln, w, s in ((10, 70, 42, 1), (44, 40, 26, 2), (68, 22, 16, 3), (470, 78, 40, 4), (436, 44, 28, 5), (410, 20, 16, 6)): stalactite(fg, x, -3, ln, w, DK, s)
    for pts, s in (([(-4, 270), (-4, 222), (16, 232), (30, 250), (58, 258), (74, 270)], 61), ([(484, 270), (484, 214), (466, 232), (448, 248), (420, 254), (404, 270)], 62)):
        m = fg.polymask(pts); facets(fg, m, ['#3c4272', '#2b2a54', '#1f1c40', '#161430', '#0f0d22'], s, 17, 1.0, base=.55); fg.mask(m & ~np.roll(m, 1, 0), '#4f86b0' if s == 61 else '#8a5a9e')
    cluster(fg, 14, 258, 20, ['#bff8ff', '#3a9cc0', '#24648c', '#16406e', '#0f2448'], 63); cluster(fg, 466, 258, 18, ['#ffd0f0', '#b04ca4', '#7a3284', '#4c2262', '#2a1440'], 64)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'meadow1': meadow1, 'meadow2': meadow2, 'meadow3': meadow3}
META = {'meadow1': dict(ambient='petals', glow='#ffe9b0'), 'meadow2': dict(ambient='fireflies', glow='#d8f59a'), 'meadow3': dict(ambient='dust', glow='#8ff0ff')}
if __name__ == '__main__':
    prev = os.environ.get('PREVIEW')
    for k, f in ALL.items():
        if len(sys.argv) > 1 and k[-1] not in sys.argv[1:]: continue
        flat = save(k, f(), OUT)
        if prev: Image.fromarray(flat.p[..., :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(prev, k + '.png'))
