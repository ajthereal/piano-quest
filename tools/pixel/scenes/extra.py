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
