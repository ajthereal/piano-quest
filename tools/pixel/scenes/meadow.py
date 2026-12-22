"""Melody Meadow: 1 Whispering Meadow (golden morning), 2 Echo Woods, 3 Crystal Caverns.   python3 tools/pixel/scenes/meadow.py [1 2 3]"""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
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

ALL = {'meadow1': meadow1}
META = {'meadow1': dict(ambient='petals', glow='#ffe9b0')}
if __name__ == '__main__':
    prev = os.environ.get('PREVIEW')
    for k, f in ALL.items():
        if len(sys.argv) > 1 and k[-1] not in sys.argv[1:]: continue
        flat = save(k, f(), OUT)
        if prev: Image.fromarray(flat.p[..., :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(prev, k + '.png'))
