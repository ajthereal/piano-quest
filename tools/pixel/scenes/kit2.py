"""Helpers for the volcano, frost, arcade, castle and title scenes (on top of paint.py). No META here."""
import os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from paint import *
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'scenes')
YY, XX = np.mgrid[0:H, 0:W]

def run(ALL):
    """paint the scenes named on the command line (by id or number); PREVIEW=folder also writes a 3x picture"""
    prev = os.environ.get('PREVIEW'); args = sys.argv[1:]
    for k, f in ALL.items():
        if args and k not in args and k[-1] not in args: continue
        flat = save(k, f(), OUT)
        if prev: Image.fromarray(flat.p[..., :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(prev, k + '.png'))

def grad(l, m, cols, v, dither=.6):
    l.shade(m, np.clip(v, 0, .999), cols, dither)
def vgrad(l, m, cols, y0, y1, dither=.7):
    l.shade(m, np.clip((YY - y0) / max(1, y1 - y0), 0, .999), cols, dither)
def rectm(x, y, w, h): return (XX >= x) & (XX < x + w) & (YY >= y) & (YY < y + h)
def cyl(l, x, y, w, h, cols, light=-1, cap=None):
    """an upright round thing: x left, y bottom. cols light to dark"""
    x, y, w, h = int(round(x)), int(round(y)), int(round(w)), int(round(h)); n = len(cols)
    for i in range(w):
        t = (i + .5) / w; t = t if light < 0 else 1 - t
        v = .42 if t < .1 else .02 if t < .34 else .25 if t < .52 else .5 if t < .68 else .75 if t < .84 else .99
        if t > .93 and w > 8: v = .7
        l.rect(x + i, y - h, 1, h, cols[min(n - 1, int(v * n))])
    if cap: l.ell(x + (w - 1) / 2, y - h, w / 2, max(1, w * .18), cap)
def block(l, x, y, w, h, d, cols, side=1, top=True):
    """a box seen a little from above and from one side. x, y bottom left of the front face.
    cols: (top, front, side, edge light). side: +1 shows the right face, -1 the left"""
    t, f, s, e = cols; dy = d * .5
    if side > 0: l.poly([(x + w, y), (x + w + d, y - dy), (x + w + d, y - h - dy), (x + w, y - h)], s)
    else: l.poly([(x, y), (x - d, y - dy), (x - d, y - h - dy), (x, y - h)], s)
    if top: l.poly([(x, y - h), (x + d * side, y - h - dy), (x + w + d * side, y - h - dy), (x + w, y - h)], t)
    l.rect(x, y - h, w, h, f); l.rect(x, y - h, w, 1, e)
    l.rect(x if side > 0 else x + w - 1, y - h, 1, h, e)
def cast(l, pts, c, t=.4):
    """a shadow: glaze the pixels already painted inside a polygon"""
    l.tint(l.polymask(pts), c, t)
def shadow(l, cx, cy, rx, ry, c, t=.4): l.tint(l.ellmask(cx, cy, rx, ry), c, t)
def curve(l, x0, y0, x1, y1, sag, c, t=1, n=40):
    pts = [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + math.sin(math.pi * i / n) * sag) for i in range(n + 1)]
    for (a, b), (cc, d) in zip(pts, pts[1:]): l.line(a, b, cc, d, c, t)
    return pts
def stroke(l, pts, widths, c):
    """a tapering limb through points"""
    for (x0, y0), (x1, y1), w0, w1 in zip(pts, pts[1:], widths, widths[1:]):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1):
            k = i / n; x, y, w = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, w0 + (w1 - w0) * k
            if w <= 1.2: l.put(x, y, c)
            else: l.rect(x - w / 2, y - w / 2, w, w, c)
def quaver(l, x, y, c, s=1, pair=False):
    """a music note; (x, y) is the centre of the head, s the size"""
    l.ell(x, y, 2.4 * s, 1.8 * s, c); l.rect(x + 2 * s - 1, y - 9 * s, max(1, s), 9 * s, c)
    if pair:
        l.ell(x + 8 * s, y - 1 * s, 2.4 * s, 1.8 * s, c); l.rect(x + 10 * s - 1, y - 10 * s, max(1, s), 9 * s, c); l.poly([(x + 2 * s - 1, y - 9 * s), (x + 11 * s - 1, y - 10 * s), (x + 11 * s - 1, y - 8 * s), (x + 2 * s - 1, y - 7 * s)], c)
    else: l.line(x + 2 * s, y - 9 * s, x + 5 * s, y - 5 * s, c, max(1, s))
def glow(l, x, y, r, c, cap=.6, ry=None, steps=5): l.light(x, y, r, c, cap, steps, ry)
