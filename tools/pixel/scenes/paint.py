"""PAINT: a small painting kit for Piano Quest's scenery. 480x270 pixels per scene, painted in layers (sky, far, mid, near, fg).
Every mark uses a RAMP: a list of colours from light to dark. Shapes are clusters of pixels, never noise.
Light comes from one side (scene.light = -1 left, +1 right). See README.md for how to paint a good scene."""
import math, os
import numpy as np
from PIL import Image
W, H = 480, 270
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
def rgb(c):
    if not isinstance(c, str): return tuple(c)
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, t): a, b = rgb(a), rgb(b); return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))
def ramp(light, dark, n, via=None):
    """n colours from light to dark, bending through `via` (use a cooler or warmer middle: that is what makes pixel art glow)"""
    if n == 1: return [rgb(light)]
    if not via: return [mix(light, dark, i / (n - 1)) for i in range(n)]
    return [mix(light, via, 2 * t) if t < .5 else mix(via, dark, 2 * t - 1) for t in (i / (n - 1) for i in range(n))]
def fade(cols, to, t): """push a ramp towards the air colour: distance"""; return [mix(c, to, t) for c in cols]

def noise1(seed, n, scale, octaves=3, w=None):
    """smooth 1D noise, about -1..1"""
    r = np.random.RandomState(seed); x = np.arange(n, dtype=float); out = np.zeros(n); amp = 1; tot = 0
    for o in range(octaves):
        s = max(2.0, scale / 2 ** o); g = r.uniform(-1, 1, int(n / s) + 4); p = x / s; i = p.astype(int); f = p - i; f = f * f * (3 - 2 * f)
        out += amp * (g[i] * (1 - f) + g[i + 1] * f); tot += amp; amp *= .5
    return out / tot * 1.4
def crag1(seed, n, scale, octaves=4):
    """like noise1 but with straight slopes and sharp tops, 0..1: mountains"""
    r = np.random.RandomState(seed); x = np.arange(n, dtype=float); out = np.zeros(n); amp = 1.0
    for o in range(octaves):
        s = max(3.0, scale / 2 ** o); k = int(n / s) + 4; px = np.cumsum(r.uniform(.6, 1.4, k)) * s - s; g = np.where(np.arange(k) % 2 == 0, r.uniform(.62, 1, k), r.uniform(0, .38, k)) if o == 0 else r.uniform(-.5, .5, k)
        out += amp * np.interp(x, px, g); amp *= .42
    return np.clip(out, 0, 1.25)
def noise2(seed, w, h, sx, sy=None, octaves=3):
    """smooth 2D noise, about -1..1"""
    sy = sy or sx; r = np.random.RandomState(seed); out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        ax, ay = max(1.5, sx / 2 ** o), max(1.5, sy / 2 ** o); g = r.uniform(-1, 1, (int(h / ay) + 3, int(w / ax) + 3))
        px, py = np.arange(w) / ax, np.arange(h) / ay; ix, iy = px.astype(int), py.astype(int); fx, fy = px - ix, py - iy; fx = fx * fx * (3 - 2 * fx); fy = (fy * fy * (3 - 2 * fy))[:, None]
        a = g[iy][:, ix] * (1 - fx) + g[iy][:, ix + 1] * fx; b = g[iy + 1][:, ix] * (1 - fx) + g[iy + 1][:, ix + 1] * fx
        out += amp * (a * (1 - fy) + b * fy); tot += amp; amp *= .5
    return out / tot * 1.5

class Layer:
    def __init__(s, w=W, h=H): s.w, s.h = w, h; s.p = np.zeros((h, w, 4), np.uint8)
    # ---- basics ----
    def put(s, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < s.w and 0 <= y < s.h: s.p[y, x, :3] = rgb(c); s.p[y, x, 3] = 255
    def mask(s, m, c): s.p[m] = (*rgb(c), 255)
    def shade(s, m, v, cols, dither=0):
        """fill mask m with a ramp by value v (0 = lightest .. 1 = darkest); dither 0..1 mixes neighbours at the borders"""
        n = len(cols); q = v * n
        if dither: yy, xx = np.mgrid[0:s.h, 0:s.w]; q = q + (BAYER[yy % 4, xx % 4] - .5) * dither
        q = np.clip(q.astype(int), 0, n - 1)
        for i, c in enumerate(cols): s.mask(m & (q == i), c)
    def rect(s, x, y, w, h, c): x, y, w, h = map(int, map(round, (x, y, w, h))); s.p[max(0, y):max(0, y + h), max(0, x):max(0, x + w)] = (*rgb(c), 255)
    def line(s, x0, y0, x1, y1, c, t=1):
        n = int(max(abs(x1 - x0), abs(y1 - y0))) + 1
        for i in range(n + 1):
            x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
            for a in range(t):
                for b in range(t): s.put(x + a - t // 2, y + b - t // 2, c)
    def polymask(s, pts):
        from PIL import ImageDraw
        im = Image.new('1', (s.w, s.h)); ImageDraw.Draw(im).polygon([(float(x), float(y)) for x, y in pts], fill=1); return np.array(im)
    def poly(s, pts, c): s.mask(s.polymask(pts), c)
    def ellmask(s, cx, cy, rx, ry): yy, xx = np.mgrid[0:s.h, 0:s.w]; return ((xx - cx) / max(rx, .5)) ** 2 + ((yy - cy) / max(ry, .5)) ** 2 <= 1
    def ell(s, cx, cy, rx, ry, c): s.mask(s.ellmask(cx, cy, rx, ry), c)
    def ball(s, cx, cy, rx, ry, cols, light=(-.6, -.7), jag=0, seed=1):
        """a round thing lit from `light`"""
        m = s.ellmask(cx, cy, rx, ry); yy, xx = np.mgrid[0:s.h, 0:s.w]; d = ((xx - cx) / rx * light[0] + (yy - cy) / ry * light[1]) * -.5 + .5
        if jag: d = d + jag * noise2(seed, s.w, s.h, 5)
        s.shade(m, np.clip(d, 0, .999), cols); return m
    def over(s, o, dx=0, dy=0):
        """draw another layer on top"""
        sy, sx = max(0, -dy), max(0, -dx); ty, tx = max(0, dy), max(0, dx); h, w = min(o.h - sy, s.h - ty), min(o.w - sx, s.w - tx)
        if h > 0 and w > 0: a = o.p[sy:sy + h, sx:sx + w]; m = a[..., 3] > 0; s.p[ty:ty + h, tx:tx + w][m] = a[m]
    def tint(s, m, c, t):
        """glaze: push the painted pixels in mask m towards colour c"""
        m = m & (s.p[..., 3] > 0); s.p[m, :3] = (s.p[m, :3] * (1 - t) + np.array(rgb(c)) * t).astype(np.uint8)
    def add(s, v, c, steps=5, cap=.8):
        """light: adds colour c by strength v (0..1), in visible steps like pixel art"""
        q = np.floor(np.clip(v, 0, 1) * steps) / steps * cap; m = s.p[..., 3] > 0; b = s.p[..., :3].astype(float); k = np.array(rgb(c), float)
        r = 255 - (255 - b) * (255 - k * q[..., None]) / 255; s.p[m, :3] = r[m].astype(np.uint8)
    # ---- sky ----
    def sky(s, stops, y0=0, y1=H, dither=1.0, steps=22):
        """stops: [(0, colour), (.5, colour), (1, colour)] top to bottom"""
        yy, xx = np.mgrid[0:s.h, 0:s.w]; t = np.clip((yy - y0) / max(1, y1 - y0), 0, 1); q = np.clip(np.floor(t * steps + (BAYER[yy % 4, xx % 4] - .5) * dither) / steps, 0, 1)
        r = np.zeros((s.h, s.w, 3)); xs = [a for a, _ in stops]
        for k in range(3): r[..., k] = np.interp(q, xs, [rgb(c)[k] for _, c in stops])
        s.p[..., :3] = r.astype(np.uint8); s.p[..., 3] = 255
    def sun(s, cx, cy, r, core, halo, reach=70, steps=4, cap=.42):
        yy, xx = np.mgrid[0:s.h, 0:s.w]; d = np.hypot(xx - cx, yy - cy); s.add(np.clip(1 - (d - r) / reach, 0, 1) ** 1.6, halo, steps, cap); s.ell(cx, cy, r, r, core)
    def stars(s, seed, n, y1, cols=('#ffffff', '#c8d4ff', '#8f9ae0')):
        r = np.random.RandomState(seed)
        for i in range(n):
            x, y = r.randint(0, s.w), int(r.rand() ** 1.4 * y1); c = cols[min(len(cols) - 1, int(r.rand() * len(cols) * 1.0))]; s.put(x, y, c)
            if r.rand() < .06:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): s.put(x + dx, y + dy, cols[-1])
    def cloud(s, cx, cy, w, h, cols, seed, light=-1):
        """a flat-bottomed heap of puffs. cols: 4 or 5 colours light to dark"""
        r = np.random.RandomState(seed); m = np.zeros((s.h, s.w), bool); v = np.full((s.h, s.w), 9.0); yy, xx = np.mgrid[0:s.h, 0:s.w]; n = max(5, int(w / 7)); puffs = []
        for i in range(n):
            t = (i + .5) / n * 2 - 1; e = max(.18, (1 - abs(t) ** 1.7)); px = cx + t * w / 2 * .92; pr = h * (.28 + .32 * e) * r.uniform(.8, 1.15); puffs.append((px, cy - pr * .55 - h * .38 * e * r.uniform(.3, 1), pr))
            puffs.append((px + r.uniform(-4, 4), cy - pr * .45, pr * .9))
        puffs.sort(key=lambda p: p[1])
        for px, py, pr in puffs:
            d = np.hypot((xx - px) / 1.18, yy - py); k = (d <= pr) & (yy <= cy); a = ((xx - px) / pr * -light * .55 + (yy - py) / pr * .8) * .5 + .5
            a = a * .62 + np.clip((yy - (cy - h)) / h, 0, 1) * .42; v[k] = a[k]; m |= k
        v = v + noise2(seed + 5, s.w, s.h, 9, 5) * .06; s.shade(m, np.clip(v, 0, .999), cols)
    def rays(s, cx, cy, c, seed=3, n=7, spread=1.2, length=260, angle=math.pi / 2, cap=.2):
        """soft beams of light from a point"""
        r = np.random.RandomState(seed); yy, xx = np.mgrid[0:s.h, 0:s.w]; a = np.arctan2(yy - cy, xx - cx); d = np.hypot(xx - cx, yy - cy); v = np.zeros((s.h, s.w))
        for i in range(n): b = angle + (i / (n - 1) - .5) * spread + r.uniform(-.05, .05); v = np.maximum(v, np.clip(1 - np.abs(a - b) / r.uniform(.03, .075), 0, 1) * np.clip(1 - d / (length * r.uniform(.7, 1)), 0, 1))
        s.add(v, c, 3, cap)
    # ---- land ----
    def ridge(s, y, amp, scale, seed, cols, light=-1, snow=None, octaves=4, rough=.35, floor=None):
        """mountains: a jagged skyline with lit and shaded faces. cols: 4-5 colours light to dark. snow: colours for the tops"""
        n = crag1(seed, s.w, scale, octaves); top = y - amp * n; xs = np.arange(s.w); q = int(scale * .45); peaks = [x for x in range(2, s.w - 2) if top[x] <= top[max(0, x - q):x + q + 1].min() + 1e-9]
        yy, xx = np.mgrid[0:s.h, 0:s.w]; m = yy >= top[None, :]; m &= yy < (floor or s.h); wob = noise2(seed + 1, s.w, s.h, 18, 8) * 10 + noise2(seed + 4, s.w, s.h, 6, 4) * 4; depth = (yy - top[None, :]) / max(10, amp)
        pk = np.array(peaks or [0]); dist = np.abs(xx[..., None] + (wob * 1.6)[..., None] - pk) + (top[pk] - y + amp) * .25; near = pk[np.argmin(dist, -1)]; dx = (xx + wob * (.4 + depth) - near) * light
        v = np.where(dx > 0, .1 + depth * .28, .6 + depth * .22) + noise2(seed + 2, s.w, s.h, 13, 22) * rough * .5; s.shade(m, np.clip(v, 0, .999), cols)
        if snow:
            for p in peaks:
                lim = max(6, amp * .3); k = m & (np.abs(xx - p) < scale) & (yy - top[p] < lim + noise2(seed + 3, s.w, s.h, 7, 30) * 7) & (yy - top[None, :] < lim); s.mask(k & (dx > 0), snow[0]); s.mask(k & (dx <= 0), snow[-1])
        return top
    def hill(s, y, amp, scale, seed, cols, light=-1, texture=.25, rim=None):
        """a rolling hill: light on its crest, darker below. Returns the skyline (y for each x)"""
        top = y + noise1(seed, s.w, scale, 2) * amp; yy, xx = np.mgrid[0:s.h, 0:s.w]; m = yy >= top[None, :]; sl = np.gradient(top)[None, :] * light; d = yy - top[None, :]
        v = np.clip(d / 46, 0, 1) * .75 + np.clip(sl * .9, -.2, .3) + noise2(seed + 7, s.w, s.h, 26, 5) * texture; s.shade(m, np.clip(v, 0, .999), cols)
        if rim: s.mask(m & (d < 1.4), rim)
        return top
    def clump(s, cx, cy, rx, ry, cols, seed, light=-1, leaf=3):
        """one mass of leaves: dabs from dark (back) to light (front, lit side)"""
        r = np.random.RandomState(seed); n = int(rx * ry / (leaf * leaf) * 2.9) + 6; k = len(cols); s.ell(cx, cy, rx * .86, ry * .84, cols[max(0, k - 2)])
        for i in range(n):
            t = i / n; a = r.uniform(0, 2 * math.pi); q = math.sqrt(r.rand()); x, y = cx + math.cos(a) * rx * q, cy + math.sin(a) * ry * q
            lit = ((x - cx) / rx * light * .5 - (y - cy) / ry * .75) * .5 + .5; c = int(round((1 - lit * (.35 + .65 * t)) * (k - 1) + r.uniform(-.45, .45))); c = max(0, min(k - 1, c)); w = r.randint(leaf - 1, leaf + 2); h = max(2, int(w * .7))
            x, y = int(x), int(y); s.rect(x - w // 2, y - h // 2, w, h, cols[c]); s.rect(x - w // 2 + 1, y - h // 2 - 1, max(1, w - 2), 1, cols[c]); s.rect(x - w // 2 + 1, y + h // 2 + (h % 2), max(1, w - 2), 1, cols[min(k - 1, c + 1)])
    def tree(s, x, y, h, cols, bark, seed, light=-1, wide=1.0, leaf=3):
        """a round tree standing on y. h: total height"""
        r = np.random.RandomState(seed); cr = h * .34 * wide; tw = max(2, int(h * .075)); ty = y - h * .5
        for j in range(int(y - ty) + 1):
            w = tw + (2 if j > (y - ty) - 3 else 0) - (1 if j < (y - ty) * .4 and tw > 2 else 0); yy = ty + j; s.rect(x - w / 2, yy, w, 1, bark[1]); s.rect(x - w / 2 if light < 0 else x + w / 2 - 1, yy, max(1, w // 3), 1, bark[0]); s.rect(x + w / 2 - 1 if light < 0 else x - w / 2, yy, 1, 1, bark[-1])
        if h > 34: s.line(x, y - h * .42, x - cr * .6, y - h * .62, bark[1], max(1, tw // 3)); s.line(x, y - h * .45, x + cr * .6, y - h * .66, bark[-1], max(1, tw // 3))
        blobs = [(0, -.34, 1, .72), (-.62, -.12, .66, .52), (.62, -.12, .66, .52), (-.32, .12, .66, .46), (.36, .14, .62, .44), (0, -.72, .66, .5)]
        for i, (bx, by, a, b) in enumerate(blobs): s.clump(x + bx * cr, y - h * .66 + by * cr, cr * a * r.uniform(.9, 1.1), cr * b * r.uniform(.9, 1.1), cols, seed * 7 + i, light, leaf)
    def pine(s, x, y, h, cols, bark, seed, light=-1, snow=None):
        r = np.random.RandomState(seed); s.rect(x - 1, y - h * .12, 3, h * .12 + 1, bark[1]); n = max(4, int(h / 7))
        for i in range(n):
            t = (i + 1) / n; w = h * .24 * t + 2; yb = y - h * .1 - h * .88 * (1 - t); hh = h / n * 1.35
            for j in range(int(hh)):
                k = j / hh; ww = w * k + 1 + r.randint(0, 2); yy = yb - hh + j; c = 0
                for xx in range(int(-ww), int(ww) + 1):
                    v = (.5 - xx / ww * light * -.4) * .55 + k * .4 + (.12 if (xx * 3 + j) % 5 == 0 else 0); s.put(x + xx, yy, cols[max(0, min(len(cols) - 1, int(v * len(cols))))])
                if snow and k < .42: s.rect(x - ww * .8, yy, ww * (1.0 if light < 0 else 1.6), 1, snow[0])
    def bush(s, x, y, w, h, cols, seed, light=-1): s.clump(x, y - h / 2, w / 2, h / 2, cols, seed, light, 2 if w < 26 else 3); s.clump(x - w * .28, y - h * .32, w * .26, h * .34, cols, seed + 1, light, 2); s.clump(x + w * .28, y - h * .3, w * .26, h * .32, cols, seed + 2, light, 2)
    def ground(s, top, cols, seed, light=-1, density=1.0, y1=H):
        """a flat field in perspective: strokes grow and spread towards the viewer. cols: 5-6 colours light to dark"""
        yy, xx = np.mgrid[0:s.h, 0:s.w]; t = np.clip((yy - top) / (y1 - top), 0, 1); m = yy >= top; v = .18 + t * .5 + noise2(seed, s.w, s.h, 90, 14) * .16; s.shade(m, np.clip(v, 0, .999), cols, dither=.25); r = np.random.RandomState(seed); k = len(cols)
        for i in range(int(1500 * density)):
            q = r.rand() ** .8; y = top + 2 + q * (y1 - top - 2); x = r.randint(-6, s.w + 6); w = int(2 + q * 8 * r.uniform(.6, 1.3)); base = (.18 + q * .5) * k; c = int(max(0, min(k - 1, base + r.choice([-1.3, -.9, .9, 1.4])))); h = 1 if q < .55 else r.randint(1, 3); s.rect(x, y, w, h, cols[c])
    def path(s, pts, width, cols, seed):
        """a dirt path through points (x, y), wider when nearer. cols: light to dark"""
        m = np.zeros((s.h, s.w), bool); yy, xx = np.mgrid[0:s.h, 0:s.w]; n = noise2(seed, s.w, s.h, 8, 4) * 2.4
        for (x0, y0, w0), (x1, y1, w1) in zip([(*p, w) for p, w in zip(pts, width)], [(*p, w) for p, w in zip(pts[1:], width[1:])]):
            for i in range(41): t = i / 40; x, y, w = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w0 + (w1 - w0) * t; m |= ((xx - x + n) / w) ** 2 + ((yy - y + n * .4) / (w * .32)) ** 2 <= 1
        v = .3 + noise2(seed + 1, s.w, s.h, 18, 4) * .35 + np.where(np.roll(m, 1, 0) & m, 0, .35); s.shade(m, np.clip(v, 0, .999), cols); r = np.random.RandomState(seed); ys, xs = np.where(m)
        for i in r.choice(len(ys), min(len(ys), len(ys) // 70), replace=False): s.rect(xs[i], ys[i], r.randint(2, 4), 1, cols[0]); s.rect(xs[i], ys[i] + 1, r.randint(2, 4), 1, cols[-1])
    def tuft(s, x, y, h, cols, seed, n=None, lean=0):
        r = np.random.RandomState(seed); n = n or max(4, int(h * .7)); k = len(cols)
        for i in range(n):
            t = r.uniform(-1, 1); hh = h * (1 - abs(t) * .45) * r.uniform(.7, 1.1); c = cols[min(k - 1, int(r.rand() * k))]; bx = x + t * h * .45; bend = (t * .5 + lean) * hh * .5
            for j in range(int(hh)): q = j / hh; s.rect(bx + bend * q * q, y - j, 2 if q < .45 and h > 9 else 1, 1, c)
    def flowers(s, seed, n, y0, y1, colours, stem='#3c7a3a', clear=None):
        r = np.random.RandomState(seed)
        for i in range(n):
            y = r.uniform(y0, y1); x = r.randint(2, s.w - 2)
            if clear and clear(x, y): continue
            q = (y - y0) / max(1, y1 - y0); c = colours[r.randint(len(colours))]
            if q < .45: s.put(x, y, c); s.put(x + 1, y, mix(c, '#ffffff', .4))
            else:
                s.rect(x + 1, y + 2, 1, 3, stem); 
                for dx, dy in ((0, 1), (2, 1), (1, 0), (1, 2)): s.put(x + dx, y + dy, c)
                s.put(x + 1, y + 1, '#ffe9a0')
    def rock(s, x, y, w, h, cols, seed, light=-1, moss=None):
        r = np.random.RandomState(seed); n = 9; pts = [(x + math.cos(math.pi + math.pi * i / (n - 1)) * w / 2 * r.uniform(.86, 1.06), y - math.sin(math.pi * i / (n - 1)) * h * r.uniform(.84, 1.08)) for i in range(n)]; m = s.polymask(pts); yy, xx = np.mgrid[0:s.h, 0:s.w]
        v = .5 + (xx - x) / w * -light * -.6 * 1 + (yy - (y - h)) / h * .45 - .2 + noise2(seed, s.w, s.h, 7, 5) * .22; s.shade(m, np.clip(v, 0, .999), cols)
        if moss: s.shade(m & (yy < y - h * .62 + noise2(seed + 2, s.w, s.h, 5) * 3), np.clip(v, 0, .999), moss)
    def water(s, m, cols, seed, glint=None, gx=None):
        """still water in mask m: long flat strokes; glint: sparkle colour around x = gx"""
        yy, xx = np.mgrid[0:s.h, 0:s.w]; ys = np.where(m.any(1))[0]
        if not len(ys): return
        t = np.clip((yy - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1); s.shade(m, np.clip(.1 + t * .7 + noise2(seed, s.w, s.h, 60, 3) * .3, 0, .999), cols); r = np.random.RandomState(seed)
        for i in range(int(m.sum() / 120)):
            j = r.randint(len(ys)); y = ys[j]; x = r.randint(0, s.w); w = r.randint(3, 6 + j // 2 + 2); c = cols[0] if r.rand() < .6 else cols[-1]
            if m[y, max(0, min(s.w - 1, x))] and m[y, max(0, min(s.w - 1, x + w))]: s.rect(x, y, w, 1, c)
        if glint:
            for i in range(int(m.sum() / 60)):
                y = ys[r.randint(len(ys))]; x = int(gx + r.normal() * (6 + (y - ys[0]) * .7))
                if 0 <= x < s.w - 4 and m[y, x]: s.rect(x, y, r.randint(1, 5), 1, glint)
    # ---- made things ----
    def box(s, x, y, w, h, cols, light=-1, edge=2):
        """a wall: lit edge, face, shaded edge. (x, y) is the bottom left corner"""
        s.rect(x, y - h, w, h, cols[len(cols) // 2]); s.rect(x if light < 0 else x + w - edge, y - h, edge, h, cols[0]); s.rect(x + w - edge if light < 0 else x, y - h, edge, h, cols[-1])
    def bricks(s, x, y, w, h, cols, bw=8, bh=4, seed=1, chance=.3):
        r = np.random.RandomState(seed); x, y, w, h = int(x), int(y), int(w), int(h)
        for j in range(0, h, bh):
            for i in range(-(bw // 2) * ((j // bh) % 2), w, bw):
                if r.rand() < chance: a, b = max(0, i), min(w, i + bw - 1); s.rect(x + a, y - h + j, b - a, min(bh, h - j) - 1, cols[r.randint(len(cols))])
    def windows(s, x, y, w, h, cw, ch, gx, gy, lit, dark, seed, p=.45):
        """rows of small windows inside a wall; lit and dark are colour lists"""
        r = np.random.RandomState(seed); yy = y - h + gy
        while yy + ch < y - 1:
            xx = x + gx
            while xx + cw <= x + w - 1:
                on = r.rand() < p; c = (lit if on else dark)[r.randint(len(lit if on else dark))]; s.rect(xx, yy, cw, ch, c)
                if on and cw > 2: s.rect(xx, yy + ch - 1, cw, 1, mix(c, '#000000', .25))
                xx += cw + gx
            yy += ch + gy
    def lamp(s, x, y, h, post, glow, r=26, cap=.6):
        """a lamp post with a pool of light. Light falls on what is already painted, so call it last"""
        s.rect(x, y - h, 2, h, post[1]); s.rect(x, y - h, 1, h, post[0]); s.rect(x - 2, y - 2, 6, 2, post[1]); s.rect(x - 2, y - h - 7, 6, 7, post[1]); s.rect(x - 1, y - h - 6, 4, 5, mix(glow, '#ffffff', .5)); s.rect(x - 3, y - h - 8, 8, 1, post[1]); s.light(x + 1, y - h - 3, r, glow, cap)
    def light(s, x, y, r, c, cap=.6, steps=5, ry=None):
        yy, xx = np.mgrid[0:s.h, 0:s.w]; s.add(np.clip(1 - np.hypot((xx - x) / r, (yy - y) / (ry or r)), 0, 1) ** 1.3, c, steps, cap)
    def outline(s, c):
        """dark line around everything painted so far on this layer"""
        a = s.p[..., 3] > 0; b = np.zeros_like(a); b[1:] |= a[:-1]; b[:-1] |= a[1:]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]; s.mask(b & ~a, c)

def save(scene_id, layers, out, colours=64):
    """layers: { 'sky': Layer, 'far': ..., 'mid': ..., 'near': ..., 'fg': ... }. Writes small palette PNGs and a flat preview"""
    d = os.path.join(out, scene_id); os.makedirs(d, exist_ok=True); flat = Layer(); tot = 0
    for n, l in layers.items():
        im = Image.fromarray(l.p, 'RGBA'); flat.over(l); a = l.p[..., 3] > 0; q = im.convert('RGB').quantize(colours if n != 'sky' else 48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB'); r = np.dstack([np.array(q), np.where(a, 255, 0).astype(np.uint8)]); r[~a] = 0
        Image.fromarray(r, 'RGBA').quantize(min(255, colours + 2), method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(os.path.join(d, n + '.png'), optimize=True) if False else Image.fromarray(r, 'RGBA').save(os.path.join(d, n + '.png'), optimize=True); tot += os.path.getsize(os.path.join(d, n + '.png'))
    top, bot = [tuple(int(v) for v in np.median(flat.p[y, :, :3], axis=0)) for y in (0, H - 1)]; print(f'{scene_id}: {tot / 1024:.0f} KB, top #%02x%02x%02x bottom #%02x%02x%02x' % (*top, *bot)); return flat
