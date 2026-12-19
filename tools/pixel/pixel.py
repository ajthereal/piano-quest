#!/usr/bin/env python3
"""pixel.py - a small pixel-art and sprite-animation toolkit (Python 3 + Pillow).

Sprites are drawn as text grids, one character per pixel, with a fixed palette.
Frames can be built from reusable parts, auto-outlined and shaded, then
exported as sprite sheets, nearest-neighbour previews, animated GIFs and a
lint report that checks the art against pixel-art rules.

Quick start (see README.md for the full guide):

    from pixel import *
    pal = Palette({'O': '#1d1627', 'S': '#f7d6b0', 'R': '#e4553f'})
    head = grid('''
        .RR.
        RSSR
        .SS.
    ''')
    c = Canvas(8, 8)
    c.stamp(head, 2, 1)
    c.outline('O')
    sheet = Sheet('demo', pal, (8, 8))
    sheet.add('idle', [(c, 300), (c.shifted(0, 1), 300)])
    sheet.export('out/')

Run a spec file:  python3 tools/pixel/pixel.py build tools/pixel/specs/bard.py OUTDIR
"""
from __future__ import annotations

import json
import os
import sys
import textwrap
from collections import Counter

from PIL import Image, ImageDraw, ImageFont

T = '.'  # transparent character in grids

# ----------------------------------------------------------------- palette


def _hex(h):
    h = h.lstrip('#')
    if len(h) == 6:
        h += 'ff'
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4, 6))


def hue_ramp(base, light=1, dark=2, shift=14):
    """Colour ramp around a base hex, light -> dark, with hue shifting:
    highlights lean toward warm yellow, shadows toward cool purple, which is
    how 16-bit artists kept shading lively. Returns a list of hex strings."""
    import colorsys
    r, g, b = (int(base.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, s, v = colorsys.rgb_to_hsv(r, g, b)

    def toward(h0, target, amt):
        d = ((target - h0 + 0.5) % 1.0) - 0.5
        return (h0 + max(-amt, min(amt, d))) % 1.0

    out = []
    for i in range(light, 0, -1):
        hh = toward(h, 60 / 360, shift / 360 * i)
        out.append((hh, max(0, s - 0.12 * i), min(1, v + 0.13 * i)))
    out.append((h, s, v))
    for i in range(1, dark + 1):
        hh = toward(h, 265 / 360, shift / 360 * i)
        out.append((hh, min(1, s + 0.06 * i), v * (1 - 0.27 * i)))
    res = []
    for hh, ss, vv in out:
        rr, gg, bb = colorsys.hsv_to_rgb(hh, ss, vv)
        res.append('#%02x%02x%02x' % (round(rr * 255), round(gg * 255), round(bb * 255)))
    return res


class Palette:
    """Maps one character to one colour. Order is kept (index 0 = transparent).

    ramps: optional dict name -> string of chars from light to dark, e.g.
    {'skin': 'LS', 'teal': 'Ttk'}; used by shade() and selout outlines.
    """

    def __init__(self, colors: dict, ramps: dict | None = None, name='palette'):
        self.name = name
        self.colors = {k: _hex(v) for k, v in colors.items()}
        self.hexes = dict(colors)
        self.ramps = ramps or {}

    def rgba(self, ch):
        if ch is None or ch == T:
            return (0, 0, 0, 0)
        if ch not in self.colors:
            raise KeyError(f"colour '{ch}' is not in palette {self.name}")
        return self.colors[ch]

    def darker(self, ch, steps=1):
        """Next darker char in the ramp that contains ch (or ch itself)."""
        for r in self.ramps.values():
            if ch in r:
                return r[min(len(r) - 1, r.index(ch) + steps)]
        return ch

    def lighter(self, ch, steps=1):
        for r in self.ramps.values():
            if ch in r:
                return r[max(0, r.index(ch) - steps)]
        return ch

    def swatch(self, path, scale=24):
        keys = list(self.colors)
        im = Image.new('RGBA', (scale * len(keys), scale + 14), (30, 26, 40, 255))
        d = ImageDraw.Draw(im)
        for i, k in enumerate(keys):
            d.rectangle([i * scale, 0, i * scale + scale - 1, scale - 1], fill=self.colors[k])
            d.text((i * scale + 4, scale + 1), k, fill=(230, 230, 230, 255))
        im.save(path)


# ----------------------------------------------------------------- grids


def smooth(pts, n=2):
    """Chaikin corner cutting: turns a few control points into an organic
    outline. Use with Canvas.poly for hand-drawn-looking shapes."""
    for _ in range(n):
        out = []
        for i in range(len(pts)):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
            out += [(0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1),
                    (0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1)]
        pts = out
    return pts


def shape(w, h, pts=None, ellipse=None, smooth_n=2):
    """A mask Canvas from a polygon (smoothed) or ellipse (cx, cy, rx, ry)."""
    c = Canvas(w, h)
    if pts:
        c.poly(smooth(pts, smooth_n) if smooth_n else pts, '#')
    if ellipse:
        cx, cy, rx, ry = ellipse
        c.ellipse(cx, cy, rx, ry, '#', under=False)
    return c


def grid(text: str):
    """Parse a text block into a list of equal-length strings.

    Leading/trailing blank lines and common indentation are removed. Spaces
    inside a row are ignored, so you can write '..RR ..RR' for readability.
    """
    lines = textwrap.dedent(text).strip('\n').split('\n')
    rows = [ln.replace(' ', '') for ln in lines if ln.strip() != '']
    w = max(len(r) for r in rows)
    return [r.ljust(w, T) for r in rows]


def flip(g):
    """Mirror a grid horizontally."""
    return [r[::-1] for r in g]


def recolor(g, mapping: dict):
    """Swap characters in a grid, e.g. recolor(g, {'T': 'P'})."""
    return [''.join(mapping.get(c, c) for c in r) for r in g]


# ----------------------------------------------------------------- canvas


class Canvas:
    def __init__(self, w, h, fill=None):
        self.w, self.h = w, h
        self.px = [[fill] * w for _ in range(h)]
        self.tags = {}  # free-form notes (anchor points etc.)

    # basic access
    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.px[y][x]
        return None

    def set(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = None if ch == T else ch

    def filled(self, x, y):
        return self.get(x, y) is not None

    def copy(self):
        c = Canvas(self.w, self.h)
        c.px = [row[:] for row in self.px]
        c.tags = dict(self.tags)
        return c

    @classmethod
    def from_grid(cls, g, w=None, h=None, x=0, y=0):
        c = cls(w or len(g[0]), h or len(g))
        c.stamp(g, x, y)
        return c

    def to_grid(self):
        return [''.join(ch or T for ch in row) for row in self.px]

    def __str__(self):
        return '\n'.join(self.to_grid())

    # drawing
    def stamp(self, g, x, y, mirror=False, under=False, only=None):
        """Draw grid g with its top-left at (x, y). '.' is transparent.

        mirror: flip horizontally. under: only paint empty pixels (draw behind).
        only: optional set of chars to copy.
        """
        if isinstance(g, Canvas):
            g = g.to_grid()
        if mirror:
            g = flip(g)
        for j, row in enumerate(g):
            for i, ch in enumerate(row):
                if ch == T or (only and ch not in only):
                    continue
                if under and self.filled(x + i, y + j):
                    continue
                self.set(x + i, y + j, ch)
        return self

    def rect(self, x0, y0, x1, y1, ch):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.set(x, y, ch)
        return self

    def line(self, x0, y0, x1, y1, ch):
        """Bresenham line (pixel-perfect, no doubles)."""
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            self.set(x0, y0, ch)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy
        return self

    def ellipse(self, cx, cy, rx, ry, ch, under=True):
        for y in range(cy - ry, cy + ry + 1):
            for x in range(cx - rx, cx + rx + 1):
                if ((x - cx) / (rx + .5)) ** 2 + ((y - cy) / (ry + .5)) ** 2 <= 1:
                    if not (under and self.filled(x, y)):
                        self.set(x, y, ch)
        return self

    def replace(self, a, b, region=None):
        x0, y0, x1, y1 = region or (0, 0, self.w - 1, self.h - 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if self.get(x, y) == a:
                    self.set(x, y, b)
        return self

    # transforms (return new canvases)
    def shifted(self, dx, dy, region=None):
        """Move everything (or only a region x0,y0,x1,y1) by dx, dy."""
        c = self.copy()
        if region is None:
            c.px = [[None] * self.w for _ in range(self.h)]
            for y in range(self.h):
                for x in range(self.w):
                    if self.px[y][x] is not None:
                        c.set(x + dx, y + dy, self.px[y][x])
            return c
        x0, y0, x1, y1 = region
        part = [[self.get(x, y) for x in range(x0, x1 + 1)] for y in range(y0, y1 + 1)]
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                c.set(x, y, T)
        for j, row in enumerate(part):
            for i, ch in enumerate(row):
                if ch is not None:
                    c.set(x0 + i + dx, y0 + j + dy, ch)
        return c

    def mirrored(self):
        c = self.copy()
        c.px = [row[::-1] for row in self.px]
        return c

    def flashed(self, ch):
        """Every filled pixel becomes ch (hit flash / silhouette)."""
        c = self.copy()
        c.px = [[ch if p is not None else None for p in row] for row in self.px]
        return c

    # pixel-art helpers
    def outline(self, ch='O', diagonal=False, selout=None, palette=None):
        """Add a 1px outline around all filled pixels.

        diagonal=False uses 4-neighbours, which gives rounded corners (usually
        what you want). selout: set of sides ('top','left','right','bottom')
        where the outline takes the darkest ramp colour of the pixel it hugs
        instead of ch ('selective outline'); needs palette with ramps.
        """
        src = self.copy()
        nbrs = [(0, -1, 'bottom'), (0, 1, 'top'), (-1, 0, 'right'), (1, 0, 'left')]
        if diagonal:
            nbrs += [(-1, -1, None), (1, -1, None), (-1, 1, None), (1, 1, None)]
        for y in range(self.h):
            for x in range(self.w):
                if src.filled(x, y):
                    continue
                hit = None
                for dx, dy, side in nbrs:
                    n = src.get(x + dx, y + dy)
                    if n is not None and n != ch:
                        hit = (n, side)
                        break
                if hit:
                    n, side = hit
                    if selout and palette and side in selout:
                        self.set(x, y, palette.darker(n, 9))
                    else:
                        self.set(x, y, ch)
        return self

    def shade(self, region_chars, dark, light=None, light_dir=(-1, -1), width=1):
        """Shade pixels of region_chars that sit on the edge away from the light.

        A pixel is darkened when the pixel `width` steps away from the light
        (opposite light_dir) is not part of the region; it gets `light` when
        the pixel toward the light is not part of the region. light_dir=(-1,-1)
        means light from the top-left. Use for quick form shading, then fix by
        hand.
        """
        src = self.copy()
        lx, ly = light_dir
        reg = set(region_chars)
        for y in range(self.h):
            for x in range(self.w):
                if src.get(x, y) not in reg:
                    continue
                away = [src.get(x - lx * k, y - ly * k) for k in range(1, width + 1)]
                if any(a not in reg for a in away):
                    self.set(x, y, dark)
                elif light and src.get(x + lx, y + ly) not in reg:
                    self.set(x, y, light)
        return self

    def poly(self, pts, ch, under=False):
        """Fill a polygon given as [(x, y), ...] (scanline, pixel centres)."""
        ys = [p[1] for p in pts]
        for y in range(int(min(ys)), int(max(ys)) + 1):
            xs = []
            n = len(pts)
            for i in range(n):
                (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]
                if (y0 <= y + .5 < y1) or (y1 <= y + .5 < y0):
                    xs.append(x0 + (y + .5 - y0) * (x1 - x0) / (y1 - y0))
            xs.sort()
            for a, b in zip(xs[::2], xs[1::2]):
                for x in range(int(round(a)), int(round(b))):
                    if not (under and self.filled(x, y)):
                        self.set(x, y, ch)
        return self

    def ball(self, cx, cy, rx, ry, ramp, light=(-0.35, -0.45, 0.82), under=False,
             cut=None):
        """Fill an ellipse shaded like a lit sphere, using ramp (light->dark).

        Bands are hard-edged (no gradients, no dithering), which is the 16-bit
        look. cut: optional function (x, y) -> bool to skip pixels.
        """
        lx, ly, lz = light
        ln = (lx * lx + ly * ly + lz * lz) ** .5
        lx, ly, lz = lx / ln, ly / ln, lz / ln
        n = len(ramp)
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                dx, dy = (x + .5 - cx) / (rx + .01), (y + .5 - cy) / (ry + .01)
                d2 = dx * dx + dy * dy
                if d2 > 1 or (under and self.filled(x, y)) or (cut and cut(x, y)):
                    continue
                nz = (1 - d2) ** .5
                lam = max(0.0, dx * lx + dy * ly + nz * lz)
                idx = max(0, min(n - 1, int((1.0 - lam) / 0.85 * n)))
                self.set(x, y, ramp[idx])
        return self

    def despeckle(self, pts=None):
        """Replace lone pixels (no 4-neighbour of the same colour) with the
        most common neighbouring colour. Cleans banding noise."""
        from collections import Counter as _C
        pts = pts or self.mask()
        src = self.copy()
        for (x, y) in pts:
            ch = src.get(x, y)
            nb = [src.get(x + a, y + b) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if ch is None or ch in nb:
                continue
            nb = [n for n in nb if n is not None and (x, y) in pts]
            if len(nb) >= 3:
                self.set(x, y, _C(nb).most_common(1)[0][0])
        return self

    def dissolve(self, t):
        """Remove pixels with a 4x4 ordered (Bayer) pattern; t=0 keeps all,
        t=1 removes all. The classic SNES enemy-defeat fade."""
        bay = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
        c = self.copy()
        for y in range(self.h):
            for x in range(self.w):
                if bay[y % 4][x % 4] < t * 16:
                    c.px[y][x] = None
        return c

    def wipe(self, t, edge=None):
        """Remove the art from the top down (t=0 nothing removed, 1 all);
        optional edge colour draws a bright line where it is dissolving."""
        ys = [y for y in range(self.h) if any(p is not None for p in self.px[y])]
        if not ys:
            return self.copy()
        cut = ys[0] + int(round((ys[-1] - ys[0] + 1) * t))
        c = self.copy()
        for y in range(self.h):
            if y < cut:
                c.px[y] = [None] * self.w
            elif y == cut and edge:
                c.px[y] = [edge if p is not None else None for p in c.px[y]]
        return c

    def squashed(self, rows=1, at=None):
        """Remove `rows` rows at y=at (default: middle of the art) and drop
        everything above down: a pixel-clean squash. Negative rows stretch."""
        ys = [y for y in range(self.h) if any(p is not None for p in self.px[y])]
        if not ys:
            return self.copy()
        at = at if at is not None else (ys[0] + ys[-1]) // 2
        c = self.copy()
        if rows > 0:
            body = self.px[:at] if at else []
            keep = self.px[at + rows:]
            c.px = [[None] * self.w for _ in range(rows)] + body + keep
        else:
            k = -rows
            body = self.px[k:at] + [self.px[at][:] for _ in range(k)] + self.px[at:]
            c.px = [r[:] for r in body[:self.h]]
        c.px = [r[:] for r in c.px[:self.h]]
        return c

    def dither(self, x0, y0, x1, y1, a, b, t, under=False):
        """Fill a rect mixing colours a and b: t=0 all a, t=1 all b (Bayer)."""
        bay = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if under and self.filled(x, y):
                    continue
                self.set(x, y, b if bay[y % 4][x % 4] < t * 16 else a)
        return self

    def mask(self):
        """Set of (x, y) for every filled pixel."""
        return {(x, y) for y in range(self.h) for x in range(self.w) if self.px[y][x] is not None}

    def form(self, shape, ramp, light=(-1, -1), bands=(0.8, 0.52, 0.26), rim=True,
             under=False, roundness=0.35):
        """Paint the filled pixels of `shape` (a Canvas or a set of points)
        with volume shading from `ramp` (light -> dark, 3 or 4 tones).

        Works on any silhouette, not only circles: each pixel is lit by how
        far it is from the edge facing the light versus the edge facing away.
        rim: keep a 1px reflected-light rim on the shadow edge (the 16-bit
        trick that stops dark sides going muddy).
        """
        pts = shape.mask() if isinstance(shape, Canvas) else set(shape)
        lx, ly = light
        dirs_l = [(lx, ly), (lx, 0), (0, ly)]
        dirs_d = [(-lx, -ly), (-lx, 0), (0, -ly)]

        def run(x, y, d):
            n = 0
            while (x + d[0] * (n + 1), y + d[1] * (n + 1)) in pts and n < 64:
                n += 1
            return n
        n = len(ramp)
        bands = list(bands)[:n - 1]
        for (x, y) in pts:
            if under and self.filled(x, y):
                continue
            dl = sum(run(x, y, d) for d in dirs_l) / 3
            dd = sum(run(x, y, d) for d in dirs_d) / 3
            t = (dd + .5) / (dl + dd + 1)
            # rounding: pixels hugging any edge turn away from the light a bit
            de = min(run(x, y, d) for d in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            t = t * (1 - roundness) + roundness * min(1.0, de / 3.0) * t * 1.6
            idx = len(bands)
            for i, b in enumerate(bands):
                if t >= b:
                    idx = i
                    break
            if rim and idx == n - 1 and n >= 3 and run(x, y, dirs_d[0]) == 0 and dl > 2:
                idx = n - 2
            self.set(x, y, ramp[idx])
        self.despeckle(pts)
        return self

    def selout(self, palette, default='O', dark_sides=('bottom', 'right')):
        """Selective outline: each outline pixel takes the darkest colour of
        the material it hugs (from palette ramps); the shadow sides use the
        darkest tone, so the sprite stays crisp without a black cage."""
        return self.outline(default, selout={'top', 'left', 'bottom', 'right'}, palette=palette)

    def to_image(self, pal: Palette, scale=1, bg=None):
        im = Image.new('RGBA', (self.w, self.h), bg or (0, 0, 0, 0))
        put = im.load()
        for y in range(self.h):
            for x in range(self.w):
                ch = self.px[y][x]
                if ch is not None:
                    put[x, y] = pal.rgba(ch)
        if scale != 1:
            im = im.resize((self.w * scale, self.h * scale), Image.NEAREST)
        return im


# ----------------------------------------------------------------- lint


def lint(frames, pal: Palette, outline_ch='O'):
    """Measure frames against pixel-art rules. Returns a dict of numbers and
    warnings. frames: list of Canvas."""
    used = Counter()
    orphans = 0
    doubles = 0
    off_palette = set()
    edge_total = edge_outlined = 0
    for c in frames:
        for y in range(c.h):
            for x in range(c.w):
                ch = c.get(x, y)
                if ch is None:
                    continue
                used[ch] += 1
                if ch not in pal.colors:
                    off_palette.add(ch)
                # orphan: a pixel whose colour matches none of its 8 neighbours
                # and is not outline (single stray pixels read as noise)
                if ch != outline_ch:
                    same = any(c.get(x + dx, y + dy) == ch
                               for dx in (-1, 0, 1) for dy in (-1, 0, 1) if dx or dy)
                    if not same:
                        orphans += 1
                # silhouette edge: filled pixel touching transparency
                if any(c.get(x + dx, y + dy) is None for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    edge_total += 1
                    if ch == outline_ch or pal.darker(ch, 9) == ch:
                        edge_outlined += 1
                # doubled outline: 2x2 block of outline colour on the
                # silhouette edge (blocks fully inside, like eyes, are fine)
                block = [(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)]
                if ch == outline_ch and all(c.get(bx, by) == outline_ch for bx, by in block[1:]):
                    if any(c.get(bx + dx, by + dy) is None for bx, by in block
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        doubles += 1
    bbox = [c.w, c.h, 0, 0]
    for c in frames:
        for y in range(c.h):
            for x in range(c.w):
                if c.get(x, y) is not None:
                    bbox = [min(bbox[0], x), min(bbox[1], y), max(bbox[2], x), max(bbox[3], y)]
    return {
        'frames': len(frames),
        'colors_used': len(used),
        'colors': ''.join(sorted(used)),
        'off_palette': ''.join(sorted(off_palette)),
        'stray_pixels_per_frame': round(orphans / max(1, len(frames)), 1),
        'outline_2x2_blocks': doubles,
        'silhouette_outlined_pct': round(100 * edge_outlined / max(1, edge_total), 1),
        'art_box': f"{bbox[2] - bbox[0] + 1}x{bbox[3] - bbox[1] + 1}",
    }


# ----------------------------------------------------------------- sheet / export


def _font(size):
    try:
        return ImageFont.load_default(size=size)
    except Exception:
        return ImageFont.load_default()


def _checker(w, h, a=(52, 46, 66, 255), b=(60, 54, 76, 255), cell=8):
    im = Image.new('RGBA', (w, h), a)
    d = ImageDraw.Draw(im)
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            if (x // cell + y // cell) % 2:
                d.rectangle([x, y, x + cell - 1, y + cell - 1], fill=b)
    return im


class Sheet:
    """A set of named animations for one sprite. Each animation is a list of
    (Canvas, milliseconds)."""

    def __init__(self, name, pal: Palette, size, bg=(41, 36, 58, 255)):
        self.name, self.pal, self.size, self.bg = name, pal, size, bg
        self.anims = {}
        self.notes = {}

    def add(self, anim, frames, note=''):
        for c, _ in frames:
            if (c.w, c.h) != tuple(self.size):
                raise ValueError(f'{anim}: frame is {c.w}x{c.h}, sheet is {self.size}')
        self.anims[anim] = frames
        if note:
            self.notes[anim] = note

    def unique_frames(self):
        seen, out = set(), []
        for frames in self.anims.values():
            for c, _ in frames:
                key = str(c)
                if key not in seen:
                    seen.add(key)
                    out.append(c)
        return out

    def sheet_image(self):
        """One row per animation, frames left to right, 1x, transparent."""
        w, h = self.size
        cols = max(len(f) for f in self.anims.values())
        im = Image.new('RGBA', (w * cols, h * len(self.anims)), (0, 0, 0, 0))
        meta = {'frame_w': w, 'frame_h': h, 'animations': {}}
        for r, (name, frames) in enumerate(self.anims.items()):
            for i, (c, ms) in enumerate(frames):
                im.alpha_composite(c.to_image(self.pal), (i * w, r * h))
            meta['animations'][name] = {'row': r, 'frames': len(frames),
                                        'durations_ms': [ms for _, ms in frames]}
        return im, meta

    def gif(self, anim, path, scale=6, bg=None):
        frames = self.anims[anim]
        bg = bg or self.bg
        imgs = [c.to_image(self.pal, scale, bg).convert('RGB') for c, _ in frames]
        imgs[0].save(path, save_all=True, append_images=imgs[1:], loop=0,
                     duration=[ms for _, ms in frames], disposal=2, optimize=False)

    def preview(self, scale=6, title=None):
        """A labelled board: every animation as a row, scaled up."""
        w, h = self.size
        pad, label_h = 10, 18
        cols = max(len(f) for f in self.anims.values())
        fw, fh = w * scale, h * scale
        W = pad + cols * (fw + pad)
        W = max(W, 260)
        H = 34 + len(self.anims) * (label_h + fh + pad) + pad
        im = Image.new('RGBA', (W, H), (24, 21, 33, 255))
        d = ImageDraw.Draw(im)
        d.text((pad, 8), title or self.name, fill=(250, 232, 180, 255), font=_font(16))
        y = 34
        for name, frames in self.anims.items():
            info = f"{name}  ({len(frames)} frames, {sum(ms for _, ms in frames)} ms)"
            d.text((pad, y), info, fill=(200, 196, 220, 255), font=_font(12))
            y += label_h
            for i, (c, _) in enumerate(frames):
                x = pad + i * (fw + pad)
                im.alpha_composite(_checker(fw, fh, cell=scale * 2), (x, y))
                im.alpha_composite(c.to_image(self.pal, scale), (x, y))
            y += fh + pad
        return im

    def export(self, outdir, scale=6, gifs=True):
        os.makedirs(outdir, exist_ok=True)
        sheet, meta = self.sheet_image()
        base = os.path.join(outdir, self.name)
        sheet.save(base + '_sheet.png')
        sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(base + '_sheet_x4.png')
        meta['palette'] = self.pal.hexes
        meta['lint'] = lint(self.unique_frames(), self.pal)
        with open(base + '_sheet.json', 'w') as f:
            json.dump(meta, f, indent=2)
        self.preview(scale).save(base + '_preview.png')
        if gifs:
            for anim in self.anims:
                self.gif(anim, f'{base}_{anim}.gif', scale)
        return meta


def manifest_entry(sheet, meta, outdir, root):
    """Manifest row for a sheet exported by Sheet.export (paths relative to root)."""
    rel = os.path.relpath(os.path.join(outdir, sheet.name + '_sheet.png'), root)
    anims = {}
    for name, a in meta['animations'].items():
        ms = a['durations_ms']
        anims[name] = {'row': a['row'], 'frames': a['frames'], 'durations_ms': ms,
                       'fps': round(1000 * len(ms) / sum(ms), 2)}
    return {'file': rel.replace(os.sep, '/'), 'frame_w': meta['frame_w'],
            'frame_h': meta['frame_h'], 'animations': anims}


def board(images, path, title='', pad=16):
    """Stack several PIL images (e.g. previews) into one combined image."""
    W = max(i.width for i in images) + pad * 2
    H = sum(i.height for i in images) + pad * (len(images) + 1) + (30 if title else 0)
    im = Image.new('RGBA', (W, H), (16, 14, 24, 255))
    d = ImageDraw.Draw(im)
    y = pad
    if title:
        d.text((pad, y), title, fill=(255, 236, 170, 255), font=_font(20))
        y += 30
    for i in images:
        im.alpha_composite(i, (pad, y))
        y += i.height + pad
    im.save(path)
    return im


def lineup(canvases, pal, path, scale=8, bg=(41, 36, 58, 255), pad=8):
    """Frames side by side at the same scale, for quick visual checks."""
    w, h = canvases[0].w, canvases[0].h
    im = Image.new('RGBA', (pad + len(canvases) * (w * scale + pad), h * scale + pad * 2), bg)
    for i, c in enumerate(canvases):
        im.alpha_composite(c.to_image(pal, scale), (pad + i * (w * scale + pad), pad))
    im.save(path)
    return im


# ----------------------------------------------------------------- CLI


def _run_spec(spec, outdir):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    ns = {'__name__': '__pixel_spec__', '__file__': os.path.abspath(spec), 'OUT': outdir}
    with open(spec) as f:
        code = compile(f.read(), spec, 'exec')
    exec(code, ns)
    if 'build' not in ns:
        raise SystemExit(f'{spec} must define build(outdir)')
    return ns['build'](outdir)


if __name__ == '__main__':
    if len(sys.argv) >= 4 and sys.argv[1] == 'build':
        res = _run_spec(sys.argv[2], sys.argv[3])
        if res:
            print(json.dumps(res, indent=2))
    else:
        print(__doc__)
