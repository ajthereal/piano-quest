"""Poster (key art) and web app icon, built from the game's pixel art.

    python3 tools/pixel/pixel.py build tools/pixel/specs/promo.py assets

Everything is drawn at native pixel size and scaled up by whole numbers:
poster 216x270 x5 = 1080x1350, landscape 384x216 x5 = 1920x1080, icon 32x32
(x6 = 192, x16 = 512) and a 36x36 version x5 = 180 for the Apple touch icon.
The title lettering is an original 5x7 pixel alphabet drawn here.
"""
import json
import math
import os
import random

from PIL import Image

from pixel import Palette, Canvas, hue_ramp, shape

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- pixel alphabet (original)
GLYPHS = {
    'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'I': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'N': ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
    'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'Q': ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
    'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'H': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    'G': ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
    ' ': ['...', '...', '...', '...', '...', '...', '...'],
}


def text_mask(txt, scale=1, gap=1):
    """Mask (set of points) and size for a string in the pixel alphabet."""
    pts, x = set(), 0
    for ch in txt:
        g = GLYPHS[ch]
        for j, row in enumerate(g):
            for i, v in enumerate(row):
                if v == '#':
                    for a in range(scale):
                        for b in range(scale):
                            pts.add((x + i * scale + a, j * scale + b))
        x += (len(g[0]) + gap) * scale
    return pts, x - gap * scale, 7 * scale


def draw_title(c, txt, x0, y0, scale, fill, outline='O', shadow='s', shine=None):
    """Gradient-banded letters with a 1px outline and a 2px drop shadow."""
    pts, w, h = text_mask(txt, scale)
    pts = {(x + x0, y + y0) for x, y in pts}
    for x, y in pts:                               # drop shadow
        for d in (1, 2):
            c.set(x + d, y + d, shadow)
    n = len(fill)
    for x, y in pts:
        band = min(n - 1, int((y - y0) / h * n))
        c.set(x, y, fill[band])
    if shine:
        for x, y in pts:
            if (x, y - 1) not in pts and (y - y0) < h // 2:
                c.set(x, y, shine)
    src = c.copy()
    for x, y in list(pts):
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            if (x + a, y + b) not in pts and src.get(x + a, y + b) != outline:
                if src.get(x + a, y + b) != shadow or (a, b) in ((1, 0), (0, 1), (1, 1)):
                    c.set(x + a, y + b, outline)
    return w, h


# ---------------------------------------------------------------- palette
def pal():
    cols = {'O': '#120a1c', 's': '#2a0f33', 'W': '#ffffff'}
    groups = {
        'ABCDE': '#5a2a8a',   # dusk sky (light -> dark)
        'FGHI': '#ff6fa8',    # horizon glow / aura
        'JKLM': '#2f5a4a',    # hills, forest
        'NPR': '#1b2a3a',     # far silhouettes
        'TUVX': '#ffcf4a',    # title gold
        'abc': '#8ff0ff',     # magic cyan
        'def': '#6b4a3a',     # cliff rock
        'ghi': '#ffe7f3',     # subtitle
    }
    for letters, base in groups.items():
        cols.update(dict(zip(letters, hue_ramp(base, 1, len(letters) - 2, 18))))
    return Palette(cols, name='promo')


def sheet_frame(path, fw, fh, col, row):
    s = Image.open(path).convert('RGBA')
    return s.crop((col * fw, row * fh, (col + 1) * fw, (row + 1) * fh))


def sky(c, h_line, rnd):
    order = ['E', 'D', 'D', 'C', 'C', 'B', 'A', 'I', 'H', 'G']
    n = len(order)
    for y in range(h_line):
        i = min(n - 1, int(y * n / h_line))
        wob = int(1.5 * math.sin(y * 0.7))
        for x in range(c.w):
            ii = min(n - 1, max(0, int((y + (wob if x % 7 < 3 else 0)) * n / h_line)))
            c.set(x, y, order[ii])
    for _ in range(int(c.w * h_line / 260)):
        x, y = rnd.randrange(c.w), rnd.randrange(int(h_line * 0.45))
        c.set(x, y, 'W' if rnd.random() < .3 else 'g')
        if rnd.random() < .15:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                c.set(x + a, y + b, 'h')


def aura(c, cx, cy, rx, ry):
    for k, col in ((1.0, 'I'), (0.8, 'H'), (0.62, 'G')):
        for y in range(int(cy - ry * k), int(cy + ry * k) + 1):
            for x in range(int(cx - rx * k), int(cx + rx * k) + 1):
                if ((x - cx) / (rx * k)) ** 2 + ((y - cy) / (ry * k)) ** 2 <= 1 and c.get(x, y) in tuple('ABCDEI H'):
                    c.set(x, y, col)


def land(c, horizon, rnd):
    W, H = c.w, c.h
    # far mountains with a castle silhouette
    for x in range(W):
        h = horizon - 10 - int(8 * abs(math.sin(x / 17.0)) + 5 * math.sin(x / 7.0 + 1))
        for y in range(h, horizon + 1):
            c.set(x, y, 'P' if y > h + 1 else 'N')
    # mid hills with forest canopy bumps, lit pink from the glow
    for x in range(W):
        h = horizon - int(4 * math.sin(x / 23.0)) + 2
        for y in range(h, H):
            c.set(x, y, 'L')
        c.set(x, h, 'J'); c.set(x, h + 1, 'K')
    for x in range(0, W, 6):
        cx = x + rnd.randrange(-1, 2)
        cy = horizon - int(4 * math.sin(cx / 23.0)) + 2
        m = shape(W, H, ellipse=(cx, cy, 4, 3))
        c.form(m, 'JKLM', bands=(0.75, 0.45, 0.2), roundness=0.2)
    # near ground: two darker bands with a rim of light, grass tufts and flowers
    for x in range(W):
        h1 = horizon + 16 + int(3 * math.sin(x / 19.0 + 2))
        for y in range(h1, H):
            c.set(x, y, 'M')
        c.set(x, h1, 'K')
    for _ in range(W // 2):
        x, y = rnd.randrange(W), rnd.randrange(horizon + 6, H)
        if c.get(x, y) in ('L', 'M'):
            c.set(x, y, 'K'); c.set(x + 1, y - 1, 'K'); c.set(x + 2, y, 'K')
    for _ in range(W // 6):
        x, y = rnd.randrange(W), rnd.randrange(horizon + 8, H)
        if c.get(x, y) in ('L', 'M'):
            c.set(x, y, rnd.choice('FGg'))


def cliff(c, x0, x1, top, rnd):
    pts = [(x0, c.h + 2), (x0 + 4, top + 6), (x0 + 12, top), (x1 - 10, top + 1), (x1, top + 8), (x1 + 6, c.h + 2)]
    m = shape(c.w, c.h, pts=pts, smooth_n=1)
    c.form(m, 'def', bands=(0.65, 0.32), roundness=0.15)
    for x in range(x0 + 10, x1 - 6):                 # grassy lip with hanging tufts
        if c.get(x, top + 1) in ('d', 'e', 'f'):
            c.set(x, top, 'J'); c.set(x, top + 1, 'K'); c.set(x, top + 2, 'K' if x % 3 else 'e')
            if x % 5 == 0:
                c.set(x, top + 3, 'K')
    for y in range(top + 6, c.h, 5):                 # rock strata
        for x in range(x0, x1 + 6):
            if c.get(x, y) == 'e' and (x + y) % 7 < 4:
                c.set(x, y, 'f')


def note_stream(c, x0, y0, x1, y1, rnd, n=7):
    for i in range(n):
        t = (i + 0.5) / n
        x = int(x0 + (x1 - x0) * t)
        y = int(y0 + (y1 - y0) * t - 34 * math.sin(math.pi * t))
        if i % 2 == 0:                               # eighth note
            c.rect(x + 2, y - 5, x + 2, y, 'T'); c.rect(x + 3, y - 5, x + 4, y - 4, 'T')
            c.rect(x, y, x + 2, y + 1, 'T'); c.set(x, y, 'W')
            for a, b in ((x - 1, y), (x - 1, y + 1), (x, y + 2), (x + 1, y + 2), (x + 2, y + 2),
                         (x + 3, y + 1), (x + 3, y), (x + 3, y - 1), (x + 1, y - 1), (x + 1, y - 5),
                         (x + 2, y - 6), (x + 3, y - 6), (x + 4, y - 6), (x + 5, y - 5), (x + 5, y - 4)):
                if c.get(a, b) not in ('T', 'W'):
                    c.set(a, b, 'O')
        else:                                        # sparkle
            for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
                c.set(x + a, y + b, 'a' if (a or b) else 'W')
            c.set(x + 2, y - 2, 'b'); c.set(x - 2, y + 2, 'b')


def compose(W, H, layout):
    P = pal()
    rnd = random.Random(12)
    c = Canvas(W, H)
    horizon = layout['horizon']
    sky(c, horizon + 1, rnd)
    kx, ky = layout['king']
    aura(c, kx + 64, ky + 64, 78, 70)
    land(c, horizon, rnd)
    cliff(c, layout['cliff'][0], layout['cliff'][1], layout['cliff'][2], rnd)
    bx, by = layout['bard']
    note_stream(c, bx + 44, by + 18, kx + 40, ky + 70, rnd, layout.get('notes', 7))
    # title
    tx, ty, ts = layout['title']
    tw, th = draw_title(c, 'PIANO QUEST', tx, ty, ts, 'TTUVX', shine='W')
    sx, sy, ss = layout['subtitle']
    draw_title(c, 'THE STOLEN SONGS', sx, sy, ss, 'ghi')
    img = c.to_image(P)
    # sprites from the game sheets (1x, same pixel grid)
    root = layout['assets']
    king = sheet_frame(os.path.join(root, 'sprites/enemies/noise_king_sheet.png'), 128, 128, 1, 1)   # attack pose
    bard = sheet_frame(os.path.join(root, 'sprites/bard/bard_battle_sheet.png'), 48, 48, 1, 1)       # mid-cast
    img.alpha_composite(king, (kx, ky))
    img.alpha_composite(bard, (bx, by))
    # title drawn again on top so the king never covers it
    over = Canvas(W, H)
    draw_title(over, 'PIANO QUEST', tx, ty, ts, 'TTUVX', shine='W')
    draw_title(over, 'THE STOLEN SONGS', sx, sy, ss, 'ghi')
    img.alpha_composite(over.to_image(P))
    return img


# ---------------------------------------------------------------- icon
def icon(size=32, pad=0):
    """The bard's face in his red feathered cap with a gold note, on a
    dusk-purple tile. Built from the battle sprite's own head drawing."""
    P = pal()
    n = size + 2 * pad
    c = Canvas(n, n)
    for y in range(n):
        for x in range(n):
            c.set(x, y, 'DCCBBA'[min(5, y * 6 // n)])
    for x, y in ((3 + pad, 4 + pad), (27 + pad, 6 + pad), (5 + pad, 24 + pad)):
        c.set(x, y, 'g')
    img = c.to_image(P)
    ns = {'__file__': os.path.join(HERE, 'bard_battle.py'), '__name__': 'bard_battle'}
    with open(os.path.join(HERE, 'bard_battle.py')) as f:
        exec(compile(f.read(), 'bard_battle.py', 'exec'), ns)
    head = Canvas(26, 24)
    head.stamp(ns['head']('open', 'smile'), 2, 1)
    cap = {(x, y) for y in range(4, 11) for x in range(26) if head.get(x, y) in ('R', 'r')}
    head.form(cap, 'RRr', bands=(0.6, 0.3), roundness=0.2, rim=False)
    for a, z in ns['FOLD'].items():
        head.replace(a, z)
    head.selout(ns['PAL'])
    himg = head.to_image(ns['PAL'])
    img.alpha_composite(himg, (pad + 2, pad + 3))
    # gold note top-right
    nc = Canvas(n, n)
    x, y = pad + 25, pad + 10
    nc.rect(x + 2, y - 6, x + 2, y, 'T'); nc.rect(x + 3, y - 6, x + 4, y - 5, 'T'); nc.set(x + 5, y - 4, 'T')
    nc.rect(x, y, x + 2, y + 1, 'T'); nc.set(x, y, 'W')
    nc.outline('O')
    img.alpha_composite(nc.to_image(P))
    return img


def build(outdir):
    promo = os.path.join(outdir, 'promo')
    icons = os.path.join(outdir, 'icons')
    os.makedirs(promo, exist_ok=True)
    os.makedirs(icons, exist_ok=True)
    portrait = compose(216, 270, {
        'assets': outdir, 'horizon': 168, 'king': (78, 40), 'bard': (18, 184),
        'cliff': (-6, 84, 229), 'title': (17, 8, 3), 'subtitle': (39, 38, 1), 'notes': 11})
    landscape = compose(384, 216, {
        'assets': outdir, 'horizon': 150, 'king': (236, 30), 'bard': (60, 146),
        'cliff': (20, 150, 185), 'title': (14, 14, 3), 'subtitle': (36, 44, 1), 'notes': 13})
    portrait.save(os.path.join(promo, 'poster_216x270.png'))
    portrait.resize((1080, 1350), Image.NEAREST).save(os.path.join(promo, 'poster_1080x1350.png'))
    landscape.save(os.path.join(promo, 'poster_wide_384x216.png'))
    landscape.resize((1920, 1080), Image.NEAREST).save(os.path.join(promo, 'poster_wide_1920x1080.png'))
    ic = icon(32)
    ic.save(os.path.join(icons, 'icon_32.png'))
    ic.resize((192, 192), Image.NEAREST).save(os.path.join(icons, 'icon-192.png'))
    ic.resize((512, 512), Image.NEAREST).save(os.path.join(icons, 'icon-512.png'))
    icon(32, pad=2).resize((180, 180), Image.NEAREST).convert('RGB').save(os.path.join(icons, 'apple-touch-icon.png'))
    icon(32, pad=4).resize((480, 480), Image.NEAREST).resize((512, 512), Image.NEAREST).save(os.path.join(icons, 'icon-maskable-512.png'))
    ic.resize((64, 64), Image.NEAREST).save(os.path.join(icons, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    ic.save(os.path.join(icons, 'favicon-32.png'))
    manifest_icons = {
        'icons': [
            {'src': 'assets/icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': 'assets/icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': 'assets/icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
        'theme_color': '#2d1450', 'background_color': '#1a0f2e',
        'html_head': [
            '<link rel="icon" href="assets/icons/favicon.ico" sizes="any">',
            '<link rel="icon" type="image/png" sizes="32x32" href="assets/icons/favicon-32.png">',
            '<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">',
            '<meta name="theme-color" content="#2d1450">',
            '<meta name="apple-mobile-web-app-title" content="Piano Quest">',
        ],
    }
    with open(os.path.join(icons, 'manifest-icons.json'), 'w') as f:
        json.dump(manifest_icons, f, indent=2)
    return {'promo': sorted(os.listdir(promo)), 'icons': sorted(os.listdir(icons))}
