"""Neon Alley: 1 Rain Street, 2 Velvet Club, 3 Rooftop Moon.   python3 tools/pixel/scenes/neon.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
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

ALL = {'neon1': neon1}
META = {'neon1': dict(ambient='rain', glow='#ff9ed0')}
if __name__ == '__main__':
    prev = os.environ.get('PREVIEW')
    for k, f in ALL.items():
        if len(sys.argv) > 1 and k[-1] not in sys.argv[1:]: continue
        flat = save(k, f(), OUT)
        if prev: Image.fromarray(flat.p[..., :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(prev, k + '.png'))
