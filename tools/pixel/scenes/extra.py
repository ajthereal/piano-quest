"""EXTRA: shared helpers for the Echo Woods / Lantern Shore / Velvet Club / coast scenes (uses paint.py, changes nothing in it)."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'scenes')

def grid(): return np.mgrid[0:H, 0:W]

def trunk(l, spine, cols, light=1, seed=1, groove=1.0, moss=None, mossy=0.0):
    """a trunk or limb along spine [(x, y, width)] top to bottom, shaded round, with bark furrows. Returns its mask"""
    seed = int(seed) % 100000
    m = np.zeros((H, W), bool); u = np.zeros((H, W))
    for (x0, y0, w0), (x1, y1, w1) in zip(spine, spine[1:]):
        for y in range(int(y0), int(y1) + 1):
            if not 0 <= y < H: continue
            t = (y - y0) / max(1, y1 - y0); x = x0 + (x1 - x0) * t; w = w0 + (w1 - w0) * t; a, b = max(0, int(round(x - w / 2))), min(W, int(round(x + w / 2)) + 1)
            if b > a: m[y, a:b] = True; u[y, a:b] = (np.arange(a, b) - x) / max(1, w / 2)
    lit = np.clip(u * light, -1, 1); v = .62 - lit * .42 + np.where(lit < -.82, -.12, 0) + noise2(seed, W, H, 3, 16) * .2 * groove
    l.shade(m, np.clip(v, 0, .999), cols)
    if groove:
        r = np.random.RandomState(seed + 9); ys, xs = np.where(m)
        for i in r.choice(len(ys), min(len(ys), int(len(ys) / 45 * groove)), replace=False):
            y, x = ys[i], xs[i]; n = r.randint(3, 9)
            for j in range(n):
                if y + j < H and m[y + j, x]:
                    k = next((q for q, c in enumerate(cols) if tuple(l.p[y + j, x, :3]) == rgb(c)), len(cols) // 2); l.put(x, y + j, cols[min(len(cols) - 1, k + 1)])
                    if x + light >= 0 and x + light < W and m[y + j, x + light] and 0 < j < n - 1: l.put(x + light, y + j, cols[max(0, k - 1)])
    if moss and mossy:
        k = m & (noise2(seed + 3, W, H, 9, 14) + (u * light) * .5 > 1.0 - mossy * 1.4)
        l.shade(k, np.clip(v + noise2(seed + 4, W, H, 4, 3) * .25, 0, .999), moss)
    return m

def tintm(l, m, c, t): l.tint(m, c, t)
def shadow(l, cx, cy, rx, ry, c, t=.35): l.tint(l.ellmask(cx, cy, rx, ry), c, t)
def vgrad(l, m, cols, y0, y1, dither=.6, wob=0, seed=1):
    yy, xx = grid(); v = (yy - y0) / max(1, y1 - y0) + (noise2(seed, W, H, 24, 8) * wob if wob else 0); l.shade(m, np.clip(v, 0, .999), cols, dither)
def note(l, x, y, c, s=1):
    """a small eighth note, x,y = top of stem"""
    l.rect(x, y, s, 6 * s, c); l.rect(x + s, y, 2 * s, s, c); l.rect(x + 2 * s, y + s, s, 2 * s, c); l.rect(x - 2 * s, y + 5 * s, 3 * s, 2 * s, c)
def bez(p, n=30):
    """points of a bezier curve with any number of control points"""
    out = []
    for i in range(n + 1):
        t = i / n; q = list(p)
        while len(q) > 1: q = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(q, q[1:])]
        out.append(q[0])
    return out
def stroke(l, pts, c, t=1):
    for a, b in zip(pts, pts[1:]): l.line(a[0], a[1], b[0], b[1], c, t)

def run(ALL, META):
    prev = os.environ.get('PREVIEW')
    for k, f in ALL.items():
        if len(sys.argv) > 1 and k[-1] not in sys.argv[1:]: continue
        flat = save(k, f(), OUT)
        if prev: Image.fromarray(flat.p[..., :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(prev, k + '.png'))

def facets(l, m, cols, seed, cell=28, sy=1.0, light=(-.6, -.8), base=.55, fall=None, crack=True):
    """faceted rock in mask m: warped cells, each a flat plane with its own tilt, dark cracks between, lit ledges on top"""
    yy, xx = grid(); r = np.random.RandomState(seed)
    wx = xx + noise2(seed + 1, W, H, 14, 10) * 8; wy = (yy + noise2(seed + 2, W, H, 12, 12) * 7) * sy
    pts = []
    for j in range(-1, int(H * sy / cell) + 2):
        for i in range(-1, int(W / cell) + 2): pts.append(((i + .5 * (j % 2) + r.uniform(-.3, .3)) * cell, (j + r.uniform(-.3, .3)) * cell))
    pts = np.array(pts); d = (wx[..., None] - pts[:, 0]) ** 2 + (wy[..., None] - pts[:, 1]) ** 2; o = np.argsort(d, -1)[..., :2]; a = o[..., 0]
    d1 = np.sqrt(np.take_along_axis(d, o[..., :1], -1)[..., 0]); d2 = np.sqrt(np.take_along_axis(d, o[..., 1:], -1)[..., 0])
    tone = r.uniform(-.2, .2, len(pts)); dx = (wx - pts[a, 0]) / cell; dy = (wy - pts[a, 1]) / cell
    v = base + tone[a] + np.round((dx * -light[0] + dy * -light[1]) * 3) / 3 * .3
    if fall is not None: v = v + fall
    if crack: v = np.where(d2 - d1 < 2.2, v + .24, v); v = np.where((d2 - d1 >= 2.2) & (d2 - d1 < 4.4) & (dy < -.2), v - .18, v)
    l.shade(m, np.clip(v, 0, .999), cols)

def crystal(l, x, y, h, w, lean, cols):
    """one crystal prism standing at (x, y), tip leaning `lean` pixels. cols: (shine, lit, mid, dark, edge)"""
    tx, ty = x + lean, y - h; sx, sy = x + lean * .72, y - h * .76
    l.poly([(x - w / 2, y), (sx - w / 2, sy), (tx, ty), (x + lean * .3 - w * .08, y)], cols[1])
    l.poly([(x - w * .1, y), (sx - w * .06, sy + h * .07), (tx, ty), (sx + w / 2, sy), (x + w / 2, y)], cols[2])
    l.poly([(x + w * .18, y), (sx + w * .2, sy + h * .04), (tx, ty), (sx + w / 2, sy), (x + w / 2, y)], cols[3])
    l.line(x - w * .1, y - 1, sx - w * .06, sy + h * .07, cols[0]); l.line(sx - w * .06, sy + h * .07, tx, ty, cols[0]); l.line(x - w / 2, y - 1, sx - w / 2, sy, cols[0]); l.line(sx - w / 2, sy, tx, ty, cols[0]); l.line(sx + w / 2, sy, x + w / 2, y - 1, cols[4])

def cluster(l, x, y, size, cols, seed, spread=1.0):
    r = np.random.RandomState(seed)
    for dx, hk, wk, lean in ((-.7, .5, .2, -.42), (.68, .56, .2, .44), (-.36, .74, .24, -.2), (.34, .68, .23, .24), (0, 1.0, .3, .03), (-.12, .36, .22, -.1), (.46, .3, .18, .2), (-.52, .26, .17, -.24)):
        h = size * hk * r.uniform(.85, 1.12); crystal(l, x + dx * size * .55 * spread, y + r.randint(-1, 2), h, max(3, size * wk), lean * h * r.uniform(.7, 1.2) * spread, cols)
