"""Neon Alley: 1 Rain Street, 2 Velvet Club, 3 Rooftop Moon.   python3 tools/pixel/scenes/neon.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
from extra import trunk, shadow, vgrad, note, bez, stroke, grid
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'scenes')
LIT = ['#ffe7a3', '#ffd070', '#ffb765', '#ff9e7a']; DARK = ['#2a2358', '#241d4d', '#332a68']

def sign(l, x, y, w, h, c, art, glow=30):
    """a neon sign: dark board, bright tubes, a halo on the wall behind it"""
    l.light(x + w / 2, y + h / 2, glow, c, .6, 5, glow * .8); l.rect(x, y, w, h, '#1a1238'); l.rect(x, y, w, 1, mix(c, '#1a1238', .45)); l.rect(x, y + h - 1, w, 1, mix(c, '#1a1238', .45)); l.rect(x, y, 1, h, mix(c, '#1a1238', .45)); l.rect(x + w - 1, y, 1, h, mix(c, '#1a1238', .45))
    for j, r in enumerate(art):
        for i, ch in enumerate(r):
            if ch == '#': l.put(x + 3 + i, y + 3 + j, mix(c, '#ffffff', .55))
            elif ch == '+': l.put(x + 3 + i, y + 3 + j, c)

NOTE = ['....+++', '...####', '...#..#', '...#..#', '...#..#', '.###.##', '####.##', '.##....']
SAX = ['##......', '.##.....', '..#...++', '..#...##', '..##..##', '...#####', '....###.']
CUP = ['.+.+.+..', '..+.+...', '######..', '######.#', '########', '######..', '.####...']

def neon1():
    L = 1
    sky = Layer(); sky.sky([(0, '#17103a'), (.45, '#33206a'), (.75, '#6a3690'), (1, '#c2568f')], 0, 176, 1.0, 20); sky.stars(4, 60, 70, ('#cbb8ff', '#8f7fd8', '#6a5cb0'))
    far = Layer(); r = np.random.RandomState(3); x = -6
    while x < W:
        w = int(r.randint(22, 44)); h = int(r.randint(56, 112)); c = ['#6d4aa6', '#5a3c94', '#4a3182']; far.box(x, 192, w, h, c, L, 1); far.windows(x, 192, w, h, 2, 2, 3, 4, ['#d9a0c8', '#f0b7b0'], ['#4f3588'], int(x + 50), .22)
        if r.rand() < .5: far.rect(x + w // 2, 192 - h - 9, 1, 9, '#5a3c94'); far.rect(x + w // 2 - 1, 192 - h - 10, 3, 2, '#ff8fb8')
        x += w + int(r.randint(-4, 6))
    far.light(240, 190, 200, '#e0609c', .34, 5, 60)
    mid = Layer(); B = [ramp('#6a58b8', '#1c1642', 5, '#3a2f80'), ramp('#7a4a9e', '#201440', 5, '#46286e'), ramp('#4f6fb0', '#141c42', 5, '#2b3d7c')]
    spec = [(-8, 74, 128, 0), (66, 60, 98, 1), (126, 70, 142, 2), (196, 58, 88, 0), (254, 74, 120, 1), (328, 62, 150, 0), (390, 100, 108, 2)]
    for i, (x, w, h, k) in enumerate(spec):
        b = B[k]; y = 196; mid.box(x, y, w, h, [b[1], b[2], b[3]], L, 3); mid.bricks(x + 3, y, w - 6, h, [b[1], b[3], b[3]], 9, 4, 20 + i, .16); mid.rect(x - 2, y - h - 4, w + 4, 5, b[1]); mid.rect(x - 2, y - h - 4, w + 4, 1, b[0]); mid.rect(x - 2, y - h + 1, w + 4, 2, b[4])
        mid.windows(x + 4, y - 44, w - 8, h - 50, 7, 9, 7, 9, LIT, DARK, 60 + i, .5)
        # shop floor: warm windows, awning, door
        mid.rect(x + 5, y - 31, w - 10, 31, b[4]); q = LIT[i % 4]; mid.rect(x + 8, y - 27, w - 32, 21, q); mid.rect(x + 8, y - 27, w - 32, 4, mix(q, '#ffffff', .4)); mid.rect(x + 8, y - 11, w - 32, 5, mix(q, '#7a2f4a', .45))
        for j in range(x + 14, x + w - 26, 9): mid.rect(j, y - 27, 1, 21, b[4])
        for j in range(3): sx = x + 12 + j * 13; mid.ell(sx + 3, y - 13, 3, 3, '#5a2a52') ; mid.rect(sx, y - 11, 7, 6, '#4a2248')
        mid.rect(x + w - 21, y - 27, 13, 27, mix(q, '#5a2a4a', .5)); mid.rect(x + w - 19, y - 25, 9, 12, mix(q, '#ffffff', .15)); a = ['#e2507e', '#3fa7c9', '#e0a43a', '#7d5be0'][i % 4]
        for j in range(x + 3, x + w - 3, 6): mid.rect(j, y - 36, 6, 7, a if (j // 6) % 2 else mix(a, '#ffffff', .72)); mid.rect(j, y - 30, 6, 2, mix(a, '#17103a', .4) if (j // 6) % 2 else mix(a, '#8f7fd8', .5))
    sign(mid, 28, 78, 14, 48, '#ff5fae', NOTE + ['.......'] * 3 + ['#######', '.......', '#######', '.......', '#######', '.......'] + ['...#...'] * 9, 34); sign(mid, 146, 66, 22, 14, '#4fe3ff', CUP, 30); sign(mid, 268, 88, 20, 14, '#ffd24f', SAX, 30); sign(mid, 344, 58, 15, 14, '#ff5fae', NOTE, 34); sign(mid, 424, 102, 22, 14, '#7dffb0', CUP, 28)
    for x0, y0, x1, y1 in ((60, 96, 128, 70), (190, 62, 256, 92), (322, 88, 392, 98)):   # lines of bulbs between the houses
        n = 26; pts = [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + math.sin(math.pi * i / n) * 12) for i in range(n + 1)]
        for (a, b), (c, d) in zip(pts, pts[1:]): mid.line(a, b, c, d, '#17103a')
        for i, (a, b) in enumerate(pts[2:-1:4]): mid.rect(a - 1, b + 1, 2, 3, ['#ffe08a', '#ff9ec4', '#8fe9ff'][i % 3]); mid.light(a, b + 2, 7, ['#ffd070', '#ff7ab0', '#5fd8ff'][i % 3], .4, 2)
    near = Layer(); S = ['#8f7fd0', '#6a5cae', '#4f4390', '#3a3072', '#2a2258', '#1f1945']; near.rect(0, 194, W, 7, S[1]); near.rect(0, 194, W, 1, S[0]); near.rect(0, 199, W, 2, S[4])
    for x in range(-10, W, 24): near.rect(x, 195, 1, 4, S[3])
    yy, xx = np.mgrid[0:H, 0:W]; t = np.clip((yy - 201) / 69, 0, 1); m = yy >= 201; near.shade(m, np.clip(.25 + t * .5 + noise2(8, W, H, 70, 6) * .14, 0, .999), S[1:]); r = np.random.RandomState(6)
    for j, y in enumerate((206, 213, 222, 233, 247, 263)):   # wet paving stones
        h = 5 + j * 2
        for x in range(-20 + (j % 2) * 14, W, 30 + j * 7): near.rect(x, y, 1 + (j > 3), h, S[4]); near.rect(x + 1 + (j > 3), y + 1, 12 + j * 2, 1, S[1 + (r.rand() < .5)])
        near.rect(0, y - 1, W, 1, S[4])
    # the lights again, upside down in the rain water
    for cx, c, w in ((35, '#ff5fae', 9), (156, '#4fe3ff', 12), (278, '#ffd24f', 11), (351, '#ff5fae', 9), (435, '#7dffb0', 11), (96, '#ffb765', 16), (222, '#ffb765', 14), (384, '#ffb765', 13)):
        for i in range(46): y = 203 + int(r.rand() ** .9 * 62); ww = r.randint(2, w); near.tint(((yy == y) & (np.abs(xx - (cx + r.normal() * w * .35)) < ww)), c, .38 if y < 236 else .24)
    for (cx, cy, rx) in ((120, 226, 34), (330, 240, 44), (236, 214, 22)): k = near.ellmask(cx, cy, rx, rx * .17); near.tint(k, '#ff9ed0', .2); near.tint(k & ~near.ellmask(cx, cy + 1, rx, rx * .17), '#ffffff', .4)
    near.lamp(84, 204, 74, ['#7a6cc0', '#2a2258'], '#ffd98a', 34, .5); near.lamp(412, 204, 74, ['#7a6cc0', '#2a2258'], '#ffd98a', 34, .5); near.light(85, 206, 44, '#ffcf80', .34, 4, 9); near.light(413, 206, 44, '#ffcf80', .34, 4, 9)
    fg = Layer(); D = ['#2a2258', '#1f1945', '#17103a']
    fg.rect(-2, 214, 20, 60, D[1]); fg.rect(-2, 212, 22, 4, D[0]); fg.ell(9, 212, 8, 3, D[0]); fg.rect(462, 200, 22, 74, D[1]); fg.rect(459, 198, 26, 4, D[0]); fg.rect(466, 206, 10, 14, '#8a4a7a'); fg.rect(467, 207, 8, 12, '#d9709a'); fg.rect(18, 236, 16, 38, D[1]); fg.rect(16, 234, 20, 3, D[0])
    for i in range(3): fg.line(0, 8 + i * 5, 150, 20 + i * 9, D[2]); 
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

WOOD = ['#f0b478', '#c07848', '#8a4a3a', '#5a2c34', '#38182a', '#220e1e']
BRASS = ['#fff6c0', '#f0c860', '#c08a3c', '#7a4e2c', '#452a24']

def table(l, x, yb, s=1.0, cloth=('#f0e4f0', '#c9b0d8', '#8a6ca8', '#56407c')):
    """a round cafe table with a candle, standing on yb"""
    shadow(l, x, yb, 20 * s, 3 * s, '#12081c', .6)
    l.ell(x, yb - 1, 9 * s, 2.5 * s, '#38182a'); l.rect(x - 1 * s, yb - 20 * s, 3 * s, 19 * s, '#5a2c34'); l.rect(x + s, yb - 20 * s, s, 19 * s, '#c07848')
    top = yb - 22 * s; l.ell(x, top + 2 * s, 19 * s, 5 * s, cloth[3]); l.poly([(x - 19 * s, top), (x + 19 * s, top), (x + 17 * s, top + 8 * s), (x + 10 * s, top + 6 * s), (x + 3 * s, top + 9 * s), (x - 5 * s, top + 6 * s), (x - 12 * s, top + 9 * s), (x - 17 * s, top + 7 * s)], cloth[2]); l.ell(x, top, 19 * s, 5 * s, cloth[1]); l.ell(x, top - s * .6, 14 * s, 3 * s, cloth[0])
    l.light(x, top - 9 * s, 26 * s, '#ffb050', .65, 5, 20 * s); l.rect(x - 2 * s, top - 6 * s, 5 * s, 6 * s, '#b05068'); l.rect(x - 2 * s, top - 6 * s, s, 6 * s, '#f0a0a8'); l.rect(x, top - 9 * s, s, 3 * s, '#fff0c0'); l.rect(x - .4 * s, top - 11 * s, 1 + s, 3 * s, '#ffc850'); l.put(x, top - 10 * s, '#ffffe8')
    l.rect(x + 8 * s, top - 7 * s, 4 * s, 4 * s, '#e05878'); l.rect(x + 8 * s, top - 7 * s, 4 * s, s, '#ffc0d0'); l.rect(x + 9.5 * s, top - 3 * s, s, 3 * s, '#e8d8f0')

def chair(l, x, yb, face=1, s=1.0, c=('#c07848', '#8a4a3a', '#5a2c34', '#38182a')):
    b = x - face * 7 * s
    for lx in (b, x + face * 7 * s): l.rect(lx - s, yb - 14 * s, 2 * s, 14 * s, c[2]); 
    l.rect(x - 9 * s, yb - 16 * s, 18 * s, 3 * s, c[1]); l.rect(x - 9 * s, yb - 16 * s, 18 * s, s, c[0]); l.rect(b - s, yb - 34 * s, 2 * s, 19 * s, c[2]); stroke(l, bez([(b - 4 * s, yb - 32 * s), (b, yb - 37 * s), (b + 4 * s, yb - 32 * s)], 8), c[1], max(1, int(2 * s))); l.rect(b - 4 * s, yb - 26 * s, 8 * s, 2 * s, c[1])

def neon2():
    L = 1
    yy, xx = grid()
    sky = Layer(); BR = ['#6a3450', '#582a48', '#48223e', '#361a34']
    sky.rect(0, 0, W, H, '#2a1230'); sky.bricks(0, 200, W, 200, BR[:3], 14, 7, 5, .9)
    fall = np.clip(np.hypot((xx - 240) / 300.0, (yy - 120) / 190.0) - .25, 0, 1); q = np.floor(fall * 6) / 6 * .8; sky.p[..., :3] = (sky.p[..., :3] * (1 - q[..., None]) + np.array(rgb('#140a20')) * q[..., None]).astype(np.uint8)
    # ---- far: the neon note on the brick, a framed record, the bar's shelves
    far = Layer()
    def tube(pts, c, core, t=3): stroke(far, pts, mix(c, '#2a1230', .35), t + 2); stroke(far, pts, c, t); stroke(far, pts, core, 1)
    far.light(44, 92, 68, '#ff4fb0', .0, 1)
    nx, ny = 36, 62
    for cx_, cy_ in ((nx - 6, ny + 50), (nx + 22, ny + 42)):
        tube([(cx_ + math.cos(a) * 9, cy_ + math.sin(a) * 6.5) for a in np.linspace(0, 2 * math.pi, 30)], '#ff5fb8', '#ffe0f4')
    tube([(nx + 3, ny + 50), (nx + 3, ny + 8), (nx + 31, ny), (nx + 31, ny + 42)], '#ff5fb8', '#ffe0f4'); tube([(nx + 3, ny + 18), (nx + 31, ny + 10)], '#4fe3ff', '#e8ffff')
    far.light(48, 96, 74, '#ff4fb0', .42, 6); 
    for x, y_ in ((12, 148), (50, 154)):
        far.rect(x, y_ - 16, 24, 24, BRASS[3]); far.rect(x + 1, y_ - 15, 22, 22, '#1c0c22'); far.ell(x + 12, y_ - 4, 9, 9, '#0c0612'); far.ell(x + 12, y_ - 4, 7, 7, '#241430'); far.ell(x + 12, y_ - 4, 3, 3, '#e0586c' if x < 30 else '#40b8c0'); far.put(x + 12, y_ - 4, '#fff0e0'); far.rect(x + 1, y_ - 15, 22, 1, BRASS[1])
    # the bar's wall: a mirror and shelves full of bottles
    far.rect(372, 46, 112, 122, WOOD[4]); far.rect(375, 49, 108, 116, '#2c1838'); far.rect(372, 46, 112, 3, WOOD[2]); far.rect(372, 46, 3, 122, WOOD[3])
    for d_ in (0, 26, 58): far.line(382 + d_, 162, 426 + d_, 50, '#3c2450', 5)
    far.light(428, 108, 74, '#ffb050', .55, 6)
    r = np.random.RandomState(9); BC = [('#8ff0d0', '#2f9a80', '#1a5058'), ('#ffd078', '#d0803c', '#70381c'), ('#ff98b0', '#c83c68', '#681c48'), ('#a8c8ff', '#4868c8', '#283070'), ('#f0ffb0', '#98b840', '#485824')]
    for shelf in (82, 114, 146):
        x = 379
        while x < 478:
            c = BC[r.randint(5)]; w = int(r.choice([5, 6, 7])); h = int(r.randint(13, 22)); nk = int(r.randint(4, 7))
            far.rect(x, shelf - h + nk, w, h - nk, c[1]); far.rect(x + 1, shelf - h + nk - 1, w - 2, 1, c[1]); far.rect(x + w // 2 - 1, shelf - h, 2, nk, c[1]); far.rect(x + w // 2 - 1, shelf - h - 1, 2, 2, BRASS[1]); far.rect(x, shelf - h + nk, 1, h - nk, c[0]); far.rect(x + w - 1, shelf - h + nk, 1, h - nk, c[2])
            far.rect(x + 1, shelf - 8, w - 2, 4, '#f4e4d0'); far.light(x + w / 2, shelf - 6, 8, c[1], .35, 3); x += w + int(r.randint(2, 4))
        far.rect(375, shelf, 108, 3, WOOD[1]); far.rect(375, shelf, 108, 1, WOOD[0]); far.rect(375, shelf + 3, 108, 2, WOOD[5]); far.light(428, shelf + 4, 70, '#ffd890', .3, 3, 8)
    # ---- mid: the stage
    mid = Layer(); CUR = ['#ff6a70', '#d0344e', '#a02046', '#741840', '#4e1036', '#30092a']
    x0, x1 = 82, 354
    fold = np.sin((xx - x0) / 5.4 + np.sin((xx - x0) / 17.0) * 1.3 + noise2(7, W, H, 30, 70) * 1.1)
    v = .66 - fold * .2 + np.clip(np.hypot((xx - 218) / 200.0, (yy - 140) / 140.0) - .25, 0, 1) * .5
    cur = (xx >= x0) & (xx < x1) & (yy >= 26) & (yy < 184); mid.shade(cur, np.clip(v, 0, .999), CUR)
    # the valance with its gold fringe
    for i in range(8):
        a = x0 + i * 34; sag = bez([(a, 42), (a + 17, 62), (a + 34, 42)], 20); m = mid.polymask([(a, 22), (a + 34, 22)] + sag[::-1]); mid.shade(m, np.clip(.45 + (yy - 40) / 40.0 - np.sin((xx - a) / 34 * math.pi) * .25, 0, .999), CUR)
        stroke(mid, sag, BRASS[2], 2); stroke(mid, [(p, q - 1) for p, q in sag], BRASS[1])
        for p, q in sag[1::2]: mid.rect(p, q + 1, 1, 3, BRASS[3])
        mid.ell(a, 43, 3, 3, BRASS[1]); mid.rect(a - 1, 45, 3, 6, BRASS[2])
    mid.rect(x0 - 8, 18, x1 - x0 + 16, 7, WOOD[3]); mid.rect(x0 - 8, 18, x1 - x0 + 16, 1, BRASS[1]); mid.rect(x0 - 8, 24, x1 - x0 + 16, 1, BRASS[3])
    for x, s_ in ((x0 - 8, 1), (x1 - 6, -1)):
        for y in range(25, 184):
            w = 14 + (10 if y < 120 else 0) * max(0, (120 - y) / 95.0) - (6 if 128 < y < 140 else 0)
            a = x if s_ > 0 else x + 14 - w
            for i in range(int(w)): mid.put(a + i, y, CUR[[2, 1, 2, 3, 4, 3][(i + int(y / 26)) % 6]])
        mid.rect(x, 130, 14, 5, BRASS[2]); mid.rect(x, 130, 14, 1, BRASS[0])
    # spotlights: two warm beams from the rail
    for sx_, tx in ((136, 172), (306, 270)):
        k = (yy > 30) & (yy < 184); t = np.clip((yy - 30) / 154.0, 0, 1); cxr = sx_ + (tx - sx_) * t; half = 6 + t * 40
        mid.add(np.where(k, np.clip(1.25 - np.abs(xx - cxr) / half, 0, 1) * (.95 - t * .35), 0), '#ffcf7a', 4, .34)
        mid.rect(sx_ - 5, 24, 11, 8, '#24101c'); mid.rect(sx_ - 4, 31, 9, 3, '#fff0b8'); mid.rect(sx_ - 5, 24, 11, 1, BRASS[2])
    # the stage itself
    mid.rect(74, 182, 288, 4, WOOD[1]); mid.rect(74, 182, 288, 1, WOOD[0]); mid.rect(74, 186, 288, 11, WOOD[3])
    for x in range(80, 360, 20): mid.rect(x, 188, 15, 7, WOOD[4]); mid.rect(x, 188, 15, 1, WOOD[5]); mid.rect(x, 194, 15, 1, WOOD[2])
    for x in range(84, 360, 22): mid.rect(x, 186, 4, 2, '#fff0b0'); mid.light(x + 2, 186, 9, '#ffc860', .5, 3, 7)
    for cx_ in (172, 270): mid.light(cx_, 184, 56, '#ffd080', .5, 4, 8)
    # the grand piano: black lacquer, lid propped open
    PI = ['#e8c8f0', '#7c5a98', '#3c2458', '#24143c', '#140a26']
    shadow(mid, 152, 183, 52, 3, '#12081c', .65)
    for lx, ly in ((110, 182), (146, 179), (176, 182)): mid.rect(lx - 2, 160, 5, ly - 160 - 2, PI[3]); mid.rect(lx + 1, 160, 2, ly - 162, PI[1]); mid.rect(lx - 2, ly - 3, 5, 2, BRASS[2])
    mid.poly([(102, 147), (106, 143), (184, 143), (184, 164), (140, 164)] , PI[3])
    mid.poly([(102, 147), (103, 155), (110, 162), (124, 160), (140, 164), (184, 164), (184, 158), (102, 147)], PI[3])
    mid.rect(104, 143, 81, 14, PI[2]); mid.ell(108, 151, 8, 8, PI[2]); mid.rect(102, 143, 83, 2, PI[1]); mid.rect(108, 145, 70, 1, PI[0]); mid.rect(104, 157, 81, 2, PI[4]); mid.rect(100, 148, 2, 7, PI[1])
    mid.poly([(102, 143), (108, 112), (124, 104), (184, 140), (184, 143)], PI[3]); mid.poly([(106, 140), (111, 115), (124, 108), (176, 139)], PI[2]); mid.line(108, 112, 124, 104, PI[1], 2); mid.line(124, 104, 184, 140, PI[0]); mid.line(152, 143, 140, 120, BRASS[1], 1)
    mid.rect(184, 150, 16, 8, PI[3]); mid.rect(184, 150, 16, 1, PI[1]); mid.rect(186, 152, 14, 3, '#f8f0e8'); [mid.rect(x, 152, 1, 2, PI[4]) for x in range(188, 200, 3)]
    mid.line(180, 143, 184, 130, PI[4], 2); mid.rect(178, 130, 12, 2, PI[2]); mid.rect(180, 124, 8, 6, '#f8f0e0'); mid.rect(182, 126, 4, 1, PI[2])
    for y_ in (164,): mid.rect(152, y_, 2, 14, PI[4]); mid.rect(149, 177, 8, 2, BRASS[2])
    mid.rect(200, 163, 22, 4, CUR[2]); mid.rect(200, 163, 22, 1, CUR[0]); [mid.rect(x, 167, 2, 15, PI[3]) for x in (202, 218)]
    # the double bass on its stand
    bx = 244; shadow(mid, bx, 183, 18, 3, '#12081c', .65)
    half = bez([(0, 126), (10, 125), (13, 134), (8, 143)], 14) + bez([(8, 143), (6, 147), (8, 150), (12, 151)], 8) + bez([(12, 151), (20, 156), (19, 176), (0, 176)], 18)
    pts = [(bx + a, b) for a, b in half] + [(bx - a, b) for a, b in half[::-1]]; bm = mid.polymask(pts); mid.shade(bm, np.clip(.42 - (xx - bx) / 34.0 + (yy - 148) / 140.0, 0, .999), WOOD[:5]); mid.mask(bm & ~np.roll(bm, 1, 1), WOOD[4]); mid.mask(bm & ~np.roll(bm, -1, 1), WOOD[0])
    mid.rect(bx - 2, 96, 5, 56, '#24101c'); mid.rect(bx + 2, 96, 1, 56, WOOD[2]); mid.ell(bx + 1, 93, 5, 5, WOOD[2]); mid.ell(bx + 2, 92, 2, 2, WOOD[4]); [mid.rect(bx + a, b, 4, 2, BRASS[2]) for a, b in ((-6, 100), (3, 104), (-6, 108))]
    for d_ in (-1, 1): mid.line(bx + d_, 98, bx + d_, 168, '#ffe8c0')
    mid.rect(bx - 5, 160, 11, 2, BRASS[1]); mid.rect(bx - 3, 165, 7, 8, '#24101c')
    for s_ in (-1, 1): stroke(mid, bez([(bx + s_ * 8, 154), (bx + s_ * 5, 160), (bx + s_ * 10, 165)], 8), '#24101c')
    mid.line(bx, 176, bx, 182, BRASS[3], 2)
    # the drums
    shadow(mid, 306, 183, 40, 3, '#12081c', .65)
    def cymbal(x, y, w, foot): mid.line(x, y, foot, 181, '#8a7090'); mid.line(foot - 5, 182, foot, 176, '#8a7090'); mid.line(foot + 5, 182, foot, 176, '#8a7090'); mid.ell(x, y, w, 2.2, BRASS[2]); mid.ell(x + 2, y - 1, w - 3, 1, BRASS[1]); mid.rect(x - 1, y - 3, 3, 2, BRASS[0])
    cymbal(280, 130, 13, 283); cymbal(334, 136, 14, 330)
    def drum(x, y, w, h): mid.rect(x - w, y, w * 2 + 1, h, '#a02046'); mid.rect(x + w * .3, y, w * .7, h, '#d0344e'); mid.rect(x - w, y, 3, h, '#4e1036'); mid.rect(x - w, y + h - 2, w * 2 + 1, 2, BRASS[2]); mid.ell(x, y, w, 3, BRASS[1]); mid.ell(x, y, w - 2, 2, '#f8ecdc'); [mid.rect(x + d_, y + 3, 1, h - 5, BRASS[0]) for d_ in range(-w + 3, w - 1, 6)]
    drum(292, 143, 9, 10); drum(318, 143, 9, 10)
    mid.ell(305, 164, 18, 18, BRASS[3]); mid.ell(305, 164, 17, 17, '#d0344e'); mid.ell(305, 164, 14, 14, BRASS[1]); mid.ell(305, 164, 13, 13, '#f8ecdc'); mid.ell(303, 166, 10, 10, '#e8d4c8'); mid.ell(306, 162, 9, 9, '#fff6e8'); note(mid, 305, 157, '#741840', 2)
    mid.line(289, 172, 283, 182, BRASS[2], 2); mid.line(321, 172, 327, 182, BRASS[2], 2)
    drum(278, 159, 8, 7); mid.line(278, 166, 278, 181, '#b8a0c0'); drum(334, 160, 8, 15)
    # microphone at the front of the stage
    mid.rect(222, 134, 1, 48, '#b8a0c0'); mid.rect(218, 181, 9, 1, '#b8a0c0'); mid.ell(222, 132, 3, 4, '#d8c8e0'); mid.rect(221, 130, 2, 2, '#ffffff')
    # ---- near: the floor, the bar, tables
    near = Layer(); FL = ['#d89068', '#a86450', '#804644', '#60323c', '#442234', '#2c1428']
    m = yy >= 197; near.shade(m, np.clip(.38 + np.clip((yy - 222) / 55.0, 0, 1) * .3 + noise2(61, W, H, 80, 3) * .12, 0, .999), FL, .2); near.mask((yy >= 197) & (yy < 199), FL[5])
    r = np.random.RandomState(62); y = 204; h = 6
    while y < H:
        near.rect(0, y, W, 1, FL[3] if y < 222 else FL[4])
        x = r.randint(-30, 20)
        while x < W: near.rect(x, y - h + 1, 1, h - 1, FL[3] if y < 222 else FL[4]); x += r.randint(46, 90)
        h = int(h * 1.22) + 1; y += h
    # soft reflections of the lights in the varnish
    for cx_, c, w in ((44, '#ff5fb8', 14), (172, '#ffd890', 24), (270, '#ffd890', 24), (426, '#ffb050', 34), (110, '#e04858', 9), (330, '#e04858', 9)):
        for i in range(70):
            y = 200 + int(r.rand() ** 1.1 * 66); ww = r.randint(3, w); near.tint((yy == y) & (np.abs(xx - (cx_ + r.normal() * w * .4)) < ww), c, .2 if y < 226 else .15)
    # the bar counter
    shadow(near, 430, 201, 66, 4, '#12081c', .55)
    near.rect(378, 164, 104, 36, WOOD[3]); 
    for x in range(382, 478, 24): near.rect(x, 170, 19, 25, WOOD[4]); near.rect(x + 2, 172, 15, 21, WOOD[3]); near.rect(x, 194, 19, 1, WOOD[1]); near.rect(x + 18, 170, 1, 25, WOOD[1])
    near.rect(372, 159, 110, 6, WOOD[1]); near.rect(372, 159, 110, 2, WOOD[0]); near.rect(372, 165, 110, 2, WOOD[5]); near.rect(378, 164, 4, 36, WOOD[2]); near.rect(378, 195, 104, 2, BRASS[2]); near.rect(378, 195, 104, 1, BRASS[0])
    for x in (392, 424, 456):
        near.rect(x - 1, 178, 3, 22, BRASS[3]); near.rect(x + 1, 178, 1, 22, BRASS[1]); near.ell(x, 200, 8, 2, BRASS[3]); near.ell(x, 177, 10, 3, '#741840'); near.ell(x, 175, 10, 3, '#d0344e'); near.rect(x - 4, 173, 8, 1, '#ff8a90'); near.rect(x - 6, 189, 13, 2, BRASS[2])
    for x, c in ((404, '#ff98b0'), (446, '#8ff0d0')): near.poly([(x - 5, 147), (x + 6, 147), (x, 153)], c); near.rect(x, 153, 1, 5, '#e8d8f0'); near.rect(x - 3, 158, 7, 1, '#e8d8f0')
    for x, s_ in ((40, 1.15), (88, .8)):
        table(near, x, 201, s_)
    chair(near, 14, 201, 1, 1.0); chair(near, 112, 199, -1, .8); chair(near, 358, 199, 1, .8); table(near, 340 + 0, 198, .0001) if False else None
    # tables in the front, seen closer
    table(near, 96, 262, 1.3); chair(near, 58, 266, 1, 1.3); table(near, 392, 256, 1.3); chair(near, 430, 262, -1, 1.3)
    near.light(172, 206, 70, '#ffd080', .25, 4, 14); near.light(270, 206, 70, '#ffd080', .25, 4, 14)
    # ---- fg
    fg = Layer(); DK = ['#5a2a48', '#361830', '#220e22', '#140816']
    chair(fg, 14, 282, 1, 2.0, ('#8a4450', '#361830', '#220e22', '#140816')); chair(fg, 468, 284, -1, 2.0, ('#8a4450', '#361830', '#220e22', '#140816'))
    for x, ln in ((28, 26), (452, 18)):
        fg.rect(x, -2, 2, ln, DK[3]); fg.poly([(x - 4, ln - 2), (x + 6, ln - 2), (x + 16, ln + 13), (x - 14, ln + 13)], DK[2]); fg.line(x + 6, ln - 2, x + 16, ln + 13, DK[0], 2); fg.rect(x - 14, ln + 13, 31, 2, BRASS[2]); fg.rect(x - 8, ln + 15, 19, 2, '#fff0b0'); fg.light(x + 1, ln + 12, 30, '#ffc860', .5, 4)
    for side, a in ((1, -4), (-1, 454)):
        for y in range(0, 150):
            w = int(max(4, 30 - y * .22 + math.sin(y / 13.0) * 2)); x = a if side > 0 else 484 - w
            for i in range(w): fg.put(x + i, y, DK[[2, 1, 0, 1, 2, 3, 3][(i + y // 40) % 7]])
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

def neon3():
    L = 1
    yy, xx = grid()
    sky = Layer(); sky.sky([(0, '#0a0c30'), (.3, '#17205a'), (.55, '#2e3484'), (.72, '#5e489c'), (1, '#a8609a')], 0, 196, 1.0, 26); sky.stars(14, 150, 112, ('#ffffff', '#b8c0ff', '#7c80d0'))
    mx, my, mr = 240, 116, 60
    sky.light(mx, my, 134, '#a890e0', .65, 7); d = np.hypot(xx - mx, yy - my); disc = d <= mr; sky.ell(mx, my, mr, mr, '#ffe9bc')
    spots = noise2(25, W, H, 24, 20); sky.mask(disc & (spots > .2) & (d < mr - 3), '#f6d8ae'); sky.mask(disc & (spots > .5) & (d < mr - 7), '#e8c4a4'); sky.mask(disc & (d > mr - 3) & ((xx - mx) + (my - yy) > 8), '#fff8e0'); sky.mask(disc & (d > mr - 2.5) & ((xx - mx) + (my - yy) < -20), '#e8bca8')
    for a, b, q in ((214, 96, 8), (264, 138, 10), (268, 90, 4), (210, 134, 4), (242, 74, 3)): sky.ell(a, b, q, q * .85, '#dcb4a0'); sky.ell(a + 1, b + 1, q - 1.5, q * .85 - 1.5, '#efd0ac')
    CL = ['#9a70b0', '#6a50a0', '#4c408c', '#383478', '#2c2c6c']
    for x, y, w, h, k in ((60, 62, 120, 11, 3), (420, 82, 110, 10, 5), (350, 36, 60, 7, 8), (130, 120, 80, 7, 21)): sky.cloud(x, y, w, h, CL, k, L)
    for x0, x1, y, c in ((150, 224, 141, '#8a62a8'), (262, 338, 101, '#7a5aa4'), (176, 214, 146, '#6c509c')):
        for x in range(x0, x1):
            th = int(round(math.sin(math.pi * (x - x0) / (x1 - x0)) * 3.4))
            if th > 0: sky.rect(x, y - th // 2, 1, th, c); sky.put(x, y - th // 2, mix(c, '#ffe9bc', .4))
    # ---- far: the city far below, a sea of windows
    far = Layer(); r = np.random.RandomState(33)
    def row(base, hmin, hmax, cols, lit, p, seed, wmin=9, wmax=24):
        q = np.random.RandomState(seed); x = -5
        while x < W:
            w = int(q.randint(wmin, wmax)); h = int(q.randint(hmin, hmax))
            if 216 < x + w / 2 < 268: h = int(h * .8)
            far.rect(x, base - h, w, 206 - base + h, cols[1]); far.rect(x + w - 2, base - h, 2, 206 - base + h, cols[0]); far.rect(x, base - h, w, 1, cols[0])
            if q.rand() < .3: far.rect(x + w // 2, base - h - 6, 1, 6, cols[0]); far.put(x + w // 2, base - h - 7, '#ff7a98')
            elif q.rand() < .3: far.rect(x + 2, base - h - 4, w - 5, 4, cols[1]); far.rect(x + 2, base - h - 4, w - 5, 1, cols[0])
            for wy in range(base - h + 3, 196, 4):
                for wx in range(x + 2, x + w - 2, 3):
                    if q.rand() < p: far.rect(wx, wy, 1, 2, lit[q.randint(len(lit))])
            x += w + int(q.randint(-2, 3))
    row(164, 8, 34, ['#7a5aa8', '#5e4892'], ['#d8a0c0', '#c890d0', '#f0c0b0'], .22, 1)
    far.light(240, 172, 220, '#e070a0', .3, 4, 34)
    row(176, 4, 30, ['#564490', '#3c337a'], ['#ffd890', '#ff9eb0', '#8fd8ff'], .26, 2)
    row(190, 2, 24, ['#3c3478', '#282660'], ['#ffe7a3', '#ffb765', '#ff7ab0', '#6fe0ff'], .3, 3, 14, 32)
    for x, y, c in ((26, 168, '#ff5fae'), (152, 172, '#4fe3ff'), (206, 176, '#ffd24f'), (300, 170, '#7dffb0'), (452, 166, '#ff5fae')): far.rect(x - 1, y - 1, 7, 9, '#1c1a48'); note(far, x + 2, y, c, 1); far.light(x + 3, y + 3, 10, c, .45, 3)
    # ---- mid: the neighbour roofs, water tower, billboard, chimneys, the weather vane
    mid = Layer(); BD = ['#8a78c8', '#584c94', '#3c3474', '#282458', '#181640']; BRK = ['#a86090', '#7c4074', '#5a2c60', '#3e1e4c', '#281438']
    def outline_block(x, y, w, h, cols): mid.rect(x, y, w, h, cols[2]); mid.rect(x + w - 3, y, 3, h, cols[1]); mid.rect(x, y, 2, h, cols[3])
    # parapet of our roof
    mid.rect(0, 186, W, 12, BD[3]); mid.bricks(0, 198, W, 10, [BD[2], BD[4]], 10, 4, 7, .4); mid.rect(0, 183, W, 4, BD[2]); mid.rect(0, 183, W, 1, BD[0]); mid.rect(0, 187, W, 1, BD[4])
    # water tower
    tx = 92
    for a, b in ((-28, -34), (28, 34), (-9, -11), (9, 11)): mid.line(tx + a, 124, tx + b, 184, BD[4], 4); mid.line(tx + a + 1, 124, tx + b + 1, 184, BD[1])
    for y0, y1 in ((130, 154), (156, 182)): mid.line(tx - 29, y0, tx + 31, y1, BD[3], 2); mid.line(tx + 29, y0, tx - 31, y1, BD[3], 2); mid.rect(tx - 32, y1, 65, 2, BD[3])
    TK = ['#e0906c', '#b06460', '#804458', '#5a2e4e', '#381c40']
    t = (xx - tx) / 34.0; tank = (np.abs(xx - tx) <= 34) & (yy >= 76) & (yy < 124); mid.shade(tank, np.clip(.56 - t * .48 + np.where(t > .82, .2, 0), 0, .999), TK)
    for x in range(tx - 30, tx + 34, 8): mid.mask(tank & (xx == x + int(((x - tx) / 34.0) ** 3 * 3)), TK[4])
    for y in (83, 101, 118): mid.mask(tank & (yy >= y) & (yy < y + 3), BD[3]); mid.mask(tank & (yy == y) & (xx > tx), BD[1])
    mid.rect(tx - 37, 123, 75, 4, BD[3]); mid.rect(tx - 37, 123, 75, 1, BD[0])
    mid.poly([(tx - 39, 77), (tx, 52), (tx + 39, 77)], BD[3]); mid.poly([(tx, 52), (tx + 39, 77), (tx + 8, 77)], BD[1]); mid.line(tx, 52, tx + 39, 76, BD[0]); mid.rect(tx - 39, 76, 79, 3, BD[4]); mid.ell(tx, 50, 3, 3, BD[0])
    for d_ in (-20, -12): mid.line(tx + d_, 126, tx + d_, 183, BD[0] if d_ == -12 else BD[1])
    for y in range(130, 182, 6): mid.rect(tx - 20, y, 9, 1, BD[1])
    # the back of the billboard
    for x in (342, 376, 410, 438): mid.rect(x, 96, 5, 90, BD[4]); mid.rect(x + 3, 96, 2, 90, BD[2])
    for a, b in ((344, 376), (378, 410), (412, 438)): mid.line(a, 140, b + 2, 182, BD[3], 2); mid.line(a, 182, b + 2, 140, BD[3], 2)
    mid.light(392, 90, 96, '#ff5fae', .7, 6, 72)
    mid.rect(330, 56, 124, 74, BD[4]); mid.rect(332, 58, 120, 70, BD[3]); 
    for x in range(334, 450, 14): mid.rect(x, 60, 12, 66, BD[2]); mid.rect(x + 10, 60, 2, 66, BD[1]); [mid.put(x + 2, y, BD[0]) for y in (64, 92, 120)]
    mid.line(334, 126, 448, 60, BD[3], 3); mid.line(334, 60, 448, 126, BD[3], 3); mid.rect(332, 91, 120, 4, BD[3]); mid.rect(332, 91, 120, 1, BD[1])
    for x, y0, w, h in ((327, 56, 3, 74), (454, 56, 3, 74), (330, 53, 124, 3)): mid.rect(x, y0, w, h, '#ff6fbc'); mid.rect(x + 1 if w < h else x, y0 if w < h else y0 + 1, 1 if w < h else w, h if w < h else 1, '#ffe0f4')
    mid.rect(324, 130, 136, 4, BD[2]); mid.rect(324, 130, 136, 1, BD[0]); [mid.rect(x, 120, 1, 10, BD[1]) for x in range(326, 462, 11)]; mid.rect(324, 120, 136, 1, BD[1])
    for x in range(348, 448, 32): mid.line(x, 130, x, 136, BD[4]); mid.rect(x - 3, 136, 7, 3, BD[4]); mid.rect(x - 2, 139, 5, 1, '#fff0b0'); mid.light(x, 142, 13, '#ffd070', .45, 3)
    for x in (436, 444): mid.rect(x, 132, 2, 54, BD[1])
    for y in range(136, 186, 6): mid.rect(437, y, 8, 1, BD[1])
    CT = '#140e30'; mid.ell(356, 116, 9, 5, CT); mid.ell(348, 112, 4, 4, CT); mid.poly([(344, 111), (345, 105), (348, 109)], CT); mid.poly([(349, 109), (352, 105), (352, 112)], CT); stroke(mid, bez([(364, 118), (372, 120), (370, 128), (374, 132)], 10), CT, 2); mid.rect(346, 112, 1, 1, '#ffe070'); mid.rect(350, 112, 1, 1, '#ffe070')
    # chimneys
    def chimney(x, y, w, top, pots=2):
        mid.rect(x, top, w, y - top, BRK[2]); mid.bricks(x, y, w, y - top, [BRK[1], BRK[3]], 8, 4, x, .55); mid.rect(x + w - 3, top, 3, y - top, BRK[1]); mid.rect(x, top, 3, y - top, BRK[3]); mid.rect(x - 3, top - 4, w + 6, 4, BD[2]); mid.rect(x - 3, top - 4, w + 6, 1, BD[0])
        for i in range(pots): px = x + 4 + i * (w - 12) // max(1, pots - 1) if pots > 1 else x + w // 2 - 3; mid.rect(px, top - 13, 6, 9, BRK[2]); mid.rect(px + 4, top - 13, 2, 9, BRK[0]); mid.rect(px - 1, top - 14, 8, 2, BRK[1])
    chimney(8, 184, 30, 130); chimney(146, 184, 20, 158, 1); chimney(228, 184, 26, 154); chimney(300, 184, 18, 164, 1); chimney(462, 184, 26, 126)
    # the treble-clef weather vane, black against the moon
    K = '#1c1440'; vx = 241
    mid.line(vx, 150, vx, 118, K, 3); mid.line(vx - 17, 127, vx + 17, 127, K, 2); mid.poly([(vx + 17, 123), (vx + 26, 127), (vx + 17, 132)], K); mid.poly([(vx - 23, 122), (vx - 14, 127), (vx - 23, 133), (vx - 19, 127)], K)
    for a in (-10, 10): mid.ell(vx + a, 127, 2, 2, K)
    clef = bez([(vx - 1, 93), (vx + 10, 88), (vx + 10, 102), (vx - 2, 101)], 20) + bez([(vx - 2, 101), (vx - 15, 98), (vx - 11, 82), (vx + 1, 76)], 20) + bez([(vx + 1, 76), (vx + 11, 68), (vx + 7, 55), (vx + 2, 60)], 20) + bez([(vx + 2, 60), (vx - 6, 68), (vx + 2, 96), (vx + 4, 111)], 24) + bez([(vx + 4, 111), (vx + 7, 122), (vx - 8, 121), (vx - 4, 113)], 16)
    stroke(mid, clef, K, 3); mid.ell(vx - 3, 114, 3, 3, K)
    for a, b in zip(clef[::2], clef[2::2]): mid.line(a[0] + 2, a[1] - 1, b[0] + 2, b[1] - 1, '#8a6098')
    # ---- near: our own rooftop
    near = Layer(); RF = ['#8c80c4', '#6c619e', '#554b84', '#463e72', '#383260', '#2a264c', '#1c1a38']
    m = yy >= 197; near.shade(m, np.clip(.36 + np.clip((yy - 222) / 55.0, 0, 1) * .3 + noise2(81, W, H, 56, 7) * .12, 0, .999), RF, .25); near.rect(0, 197, W, 2, RF[5]); near.rect(0, 199, W, 1, RF[1])
    q = np.random.RandomState(82); y = 206; h = 8
    while y < H:
        near.rect(0, y, W, 1, RF[3] if y < 222 else RF[5]); near.rect(0, y + 1, W, 1, RF[1] if y < 222 else RF[2])
        x = q.randint(-30, 30)
        while x < W: near.line(x, y + 2, x + (x - 240) * h / 200.0, min(H - 1, y + h), RF[3] if y < 222 else RF[4]); x += q.randint(60, 120)
        h = int(h * 1.35) + 1; y += h
    for i in range(240): x = q.randint(0, W); y = 226 + int(q.rand() * 42); near.rect(x, y, 2, 1, RF[1] if i % 2 else RF[5])
    near.light(392, 205, 90, '#ff5fae', .36, 4, 26); near.light(240, 206, 120, '#ffd0a0', .24, 4, 24)
    # skylight with warm light from the club below
    near.poly([(328, 248), (340, 232), (404, 232), (418, 248)], BD[1]); near.poly([(333, 246), (343, 234), (401, 234), (412, 246)], '#ffc870'); near.poly([(336, 243), (344, 235), (370, 235), (366, 243)], '#ffe8a8')
    for x0, x1 in ((343, 334), (362, 357), (382, 388), (401, 412)): near.line(x0, 233, x1, 247, BD[3], 2)
    near.rect(328, 248, 91, 7, BD[2]); near.rect(328, 248, 91, 1, BD[0]); near.rect(328, 254, 91, 2, BD[4]); near.light(372, 236, 58, '#ffc060', .45, 5, 28); note(near, 372, 236, '#a85848', 1)
    # a wind vent, a crate and a cat-sized old radio
    shadow(near, 82, 249, 22, 4, '#0c0a20', .6); near.rect(72, 228, 18, 20, BD[2]); near.rect(84, 228, 6, 20, BD[1]); near.rect(72, 228, 3, 20, BD[3]); near.ell(81, 226, 14, 8, BD[2]); near.ell(83, 224, 9, 5, BD[1]); near.ell(85, 222, 4, 2, BD[0]); [near.rect(68, y, 26, 1, BD[4]) for y in (229, 232)]
    shadow(near, 164, 258, 20, 3, '#0c0a20', .6); near.rect(148, 238, 32, 19, '#5a2c60'); near.rect(148, 238, 32, 2, '#c87898'); near.rect(176, 240, 4, 17, '#7c4074'); near.ell(157, 248, 6, 6, '#281438'); near.ell(157, 248, 3, 3, '#7c4074'); [near.rect(166, y, 9, 1, '#281438') for y in (244, 247, 250)]; near.line(174, 237, 186, 224, BD[0])
    # string lights between two poles
    for x, top in ((14, 140), (182, 148), (298, 148), (468, 134)):
        near.rect(x - 1, top, 3, 201 - top, BD[4]); near.rect(x + 1, top, 1, 201 - top, BD[1]); near.rect(x - 4, 199, 9, 3, BD[4])
    def string(x0, y0, x1, y1, sag):
        pts = [(x0 + (x1 - x0) * i / 48, y0 + (y1 - y0) * i / 48 + math.sin(math.pi * i / 48) * sag) for i in range(49)]
        stroke(near, pts, '#181640')
        for i, (a, b) in enumerate(pts[3:-2:6]): c = ['#ffd070', '#ff7ab0', '#5fd8ff', '#9cf0a0'][i % 4]; near.light(a, b + 3, 9, c, .55, 3); near.rect(a - 1, b + 1, 3, 4, c); near.put(a, b + 2, '#ffffff')
    string(14, 141, 182, 149, 18); string(298, 149, 468, 135, 18)
    # ---- fg
    fg = Layer(); DK = ['#4c4488', '#2a2660', '#1c1a48', '#121034']
    def pipe(x, y, w, hh):
        fg.rect(x, y, w, hh, DK[2]); fg.rect(x + w * .6, y, w * .25, hh, DK[1]); fg.rect(x, y, 3, hh, DK[3]); fg.rect(x - 3, y - 4, w + 6, 6, DK[2]); fg.rect(x - 3, y - 4, w + 6, 1, DK[0]); fg.rect(x - 1, y + 18, w + 2, 3, DK[3])
    pipe(-3, 222, 22, 48); pipe(26, 246, 14, 24); pipe(460, 214, 24, 56); pipe(436, 250, 14, 20)
    for i in range(2): stroke(fg, bez([(0, 16 + i * 14), (70, 54 + i * 16), (150, 0)], 30), DK[3], 1 + (i == 0))
    stroke(fg, bez([(480, 10), (430, 44), (370, 0)], 30), DK[3], 2)
    return dict(sky=sky, far=far, mid=mid, near=near, fg=fg)

ALL = {'neon1': neon1, 'neon2': neon2, 'neon3': neon3}
META = {'neon1': dict(ambient='rain', glow='#ff9ed0'), 'neon2': dict(ambient='dust', glow='#ffc878'), 'neon3': dict(ambient='stars', glow='#c8a8ff')}
if __name__ == '__main__':
    prev = os.environ.get('PREVIEW')
    for k, f in ALL.items():
        if len(sys.argv) > 1 and k[-1] not in sys.argv[1:]: continue
        flat = save(k, f(), OUT)
        if prev: Image.fromarray(flat.p[..., :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(prev, k + '.png'))
