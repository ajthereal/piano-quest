"""Own storybook lettering for the Piano Quest logo: heavy stems, thin bars,
little wedge feet. Letters are polygons on a 40-unit cap height."""
from PIL import Image, ImageDraw, ImageChops

S = 8


def serif(x0, x1, y, up):
    """a wedge foot (up=False) or head under/over a stem from x0 to x1"""
    d = -1 if up else 1
    return [(x0 - 3, y), (x1 + 3, y), (x1 + 3, y - 3 * d), (x1, y - 5 * d), (x0, y - 5 * d), (x0 - 3, y - 3 * d)]


def ell(cx, cy, rx, ry):
    import math
    return [(cx + rx * math.cos(a / 30 * math.pi), cy + ry * math.sin(a / 30 * math.pi)) for a in range(60)]


def stem(x0, x1):
    return [(x0, 0), (x1, 0), (x1, 40), (x0, 40)]


# name: (width, [(polygon, filled)]) in drawing order
L = {
    'P': (30, [(stem(4, 13), 1), ([(4, 0), (18, 0)] + [(x, y) for x, y in ell(18, 12, 12, 12) if x >= 18 and y <= 12][::1], 1),
               (ell(17, 12, 13, 12.2), 1), (stem(4, 13), 1), (ell(16.5, 12, 4.5, 5.5), 0),
               (serif(4, 13, 0, True), 1), (serif(4, 13, 40, False), 1)]),
    'I': (15, [(stem(3, 12), 1), (serif(3, 12, 0, True), 1), (serif(3, 12, 40, False), 1)]),
    'A': (36, [([(13, 0), (23, 0), (35, 40), (24, 40), (18, 16), (12, 40), (4, 40)], 1),
               ([(10, 26), (26, 26), (26, 32), (10, 32)], 1), ([(1, 40), (15, 40), (15, 37), (12, 35), (4, 35), (1, 37)], 1),
               ([(21, 40), (38, 40), (38, 37), (35, 35), (24, 35), (21, 37)], 1)]),
    'N': (34, [(stem(3, 9), 1), (stem(25, 31), 1), ([(3, 0), (14, 0), (31, 40), (20, 40)], 1),
               (serif(3, 9, 40, False), 1), (serif(25, 31, 0, True), 1), ([(0, 0), (12, 0), (9, 5), (3, 5), (0, 3)], 1)]),
    'O': (34, [(ell(17, 20, 17, 20.5), 1), (ell(17, 20, 7, 13), 0)]),
    'Q': (38, [(ell(17, 19, 17, 19.5), 1), (ell(17, 19, 7, 12), 0),
               ([(14, 24), (23, 24), (29, 33), (38, 34), (38, 39), (32, 41), (25, 39)], 1)]),
    'U': (33, [(stem(3, 12)[:2] + [(12, 26), (3, 26)], 1), ([(24, 0), (30, 0), (30, 26), (24, 26)], 1),
               (ell(16.5, 26, 13.5, 14.5), 1), ([(12, 0), (24, 0), (24, 26), (12, 26)], 0), (ell(18, 26, 6, 8.5), 0),
               (serif(3, 12, 0, True), 1), (serif(24, 30, 0, True), 1)]),
    'E': (28, [(stem(4, 13), 1), ([(4, 0), (27, 0), (27, 12), (23, 12), (21, 6), (4, 6)], 1),
               ([(4, 17), (19, 17), (19, 14), (22, 14), (22, 27), (19, 27), (19, 23), (4, 23)], 1),
               ([(4, 34), (21, 34), (24, 27), (28, 27), (28, 40), (4, 40)], 1),
               (serif(4, 13, 0, True)[:], 1), (serif(4, 13, 40, False), 1)]),
    'S': (28, [([(26, 3), (26, 13), (22, 13), (18, 6), (12, 6), (10, 9), (11, 13), (22, 18), (27, 23), (28, 30),
                 (25, 37), (18, 40.5), (10, 40.5), (6, 38), (2, 40), (2, 27), (6, 27), (10, 34), (17, 34), (19, 31),
                 (17, 27), (7, 22), (2, 17), (1, 10), (4, 4), (10, 0), (18, 0), (22, 2), (26, 0)], 1)]),
    'T': (30, [([(1, 0), (29, 0), (30, 13), (26, 13), (23, 7), (7, 7), (4, 13), (0, 13)], 1),
               ([(10, 0), (20, 0), (20, 40), (10, 40)], 1), (serif(10, 20, 40, False), 1)]),
}


def mask(ch, scale=1.0, squeeze=1.0):
    """1-bit pixel mask of a letter at cap height 40*scale."""
    w, polys = L[ch]
    W, H = w + 8, 41
    im = Image.new('L', (W * S, H * S), 0)
    d = ImageDraw.Draw(im)
    for pts, on in polys:
        d.polygon([((x + 4) * S, y * S) for x, y in pts], fill=255 if on else 0)
    size = (max(1, round(W * scale * squeeze)), round(H * scale))
    im = im.resize(size, Image.BOX).point(lambda v: 255 if v >= 118 else 0)
    return im.crop((im.getbbox()[0], 0, im.getbbox()[2], size[1]))
