"""The Piano Quest logo. python3 tools/pixel/brand/logo.py assets/ui [sketch_dir]"""
import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from letters import mask

INK, DEEP = '#17122b', '#5a2a1c'
GOLD = ['#fff6c8', '#ffe588', '#ffcf5c', '#f0a83a', '#d9861f', '#b9771a']
PAPER, SHADE, CYAN, CYAN2 = '#fbf5e4', '#b8acc4', '#8ff0ff', '#3fa8d8'
RED, RED2 = '#ec5a3f', '#a3304a'


def grow(m, n=1, corners=False):
    for _ in range(n):
        out = m.copy()
        steps = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (-1, -1), (1, -1), (-1, 1)] if corners else [])
        for dx, dy in steps:
            s = Image.new('L', m.size, 0)
            s.paste(m, (dx, dy))
            out = ImageChops.lighter(out, s)
        m = out
    return m


def paint(canvas, m, colour):
    canvas.paste(Image.new('RGBA', canvas.size, colour), (0, 0), m)


def gold_word(canvas, word, x, y, scale, gap=2, arc=0, keys=None, squeeze=1.0):
    """Paint a word with outline, depth and banded gold. Returns its box.
    keys: index of the letter that is made of piano keys."""
    ms = [mask(c, scale, squeeze) for c in word]
    total = sum(m.width for m in ms) + gap * (len(ms) - 1)
    if x is None:
        x = (canvas.width - total) // 2
    full = Image.new('L', canvas.size, 0)
    places = []
    cx = x
    for i, m in enumerate(ms):
        t = (cx + m.width / 2 - (x + total / 2)) / (total / 2)
        yy = y + round(arc * t * t)
        full.paste(255, (cx, yy), m)
        places.append((cx, yy, m))
        cx += m.width + gap
    h = places[0][2].height
    depth = Image.new('L', canvas.size, 0)
    for k in range(1, 4):
        s = Image.new('L', canvas.size, 0)
        s.paste(full, (0, k))
        depth = ImageChops.lighter(depth, s)
    paint(canvas, grow(ImageChops.lighter(full, depth), 2), INK)
    paint(canvas, depth, DEEP)
    for i, (lx, ly, m) in enumerate(places):
        face = Image.new('RGBA', m.size)
        d = ImageDraw.Draw(face)
        for row in range(m.height):
            f = row / (m.height - 1)
            band = 1 if f < 0.24 else 2 if f < 0.5 else 3 if f < 0.56 else 2 if f < 0.72 else 3 if f < 0.86 else 4
            d.line([(0, row), (m.width, row)], fill=GOLD[band])
        canvas.paste(face, (lx, ly), m)
        # warm highlight on edges facing up and left, shade on edges facing down
        up = Image.new('L', m.size, 0); up.paste(m, (0, 1))
        lf = Image.new('L', m.size, 0); lf.paste(m, (1, 0))
        dn = Image.new('L', m.size, 0); dn.paste(m, (0, -1))
        canvas.paste(Image.new('RGBA', m.size, GOLD[5]), (lx, ly), ImageChops.subtract(m, dn))
        canvas.paste(Image.new('RGBA', m.size, GOLD[0]), (lx, ly), ImageChops.lighter(ImageChops.subtract(m, up), ImageChops.subtract(m, lf)))
        if keys == i:
            key_letter(canvas, lx, ly, m)
    return (x, y, x + total, y + h)


def key_letter(canvas, x, y, m):
    """The letter becomes a little upright keyboard: ivory with black keys."""
    face = Image.new('RGBA', m.size, PAPER)
    d = ImageDraw.Draw(face)
    for row in range(5, m.height - 4, 6):
        d.line([(0, row + 3), (m.width, row + 3)], fill=SHADE)
        d.rectangle([0, row, m.width * 6 // 11, row + 2], fill=INK)
    d.line([(m.width - 1, 0), (m.width - 1, m.height)], fill=SHADE)
    canvas.paste(face, (x, y), m)


def keyboard(canvas, x0, y0, w, h, lift=0):
    """a curved plank of keys; lift bends the middle up"""
    d = ImageDraw.Draw(canvas)
    for x in range(x0 - 2, x0 + w + 2):
        t = (x - x0 - w / 2) / (w / 2)
        y = y0 + round(lift * t * t)
        d.line([(x, y - 2), (x, y + h + 3)], fill=INK)
    for x in range(x0, x0 + w):
        t = (x - x0 - w / 2) / (w / 2)
        y = y0 + round(lift * t * t)
        i = x - x0
        d.line([(x, y), (x, y + h - 1)], fill=PAPER)
        d.line([(x, y + h), (x, y + h + 1)], fill=GOLD[3])
        if i % 6 == 5:
            d.line([(x, y), (x, y + h - 1)], fill=SHADE)
        if (i // 6) % 7 in (0, 1, 3, 4, 5) and i % 6 in (4, 5, 0) and 3 < i < w - 4:
            d.line([(x, y), (x, y + h * 3 // 5)], fill=INK)


def quill(canvas, x0, y0, x1, y1):
    """a white feather from the nib (x0, y0) to the tip (x1, y1)"""
    feather = Image.new('L', canvas.size, 0)
    d = ImageDraw.Draw(feather)
    dx, dy = x1 - x0, y1 - y0
    n = math.hypot(dx, dy)
    px, py = -dy / n, dx / n
    top, bot = [], []
    for i in range(0, 21):
        t = 0.22 + 0.78 * i / 20
        wid = 9 * math.sin(math.pi * min(1, i / 20 * 0.93 + 0.04)) ** 0.7
        bend = 4 * math.sin(math.pi * i / 20)
        bx, by = x0 + dx * t + px * bend, y0 + dy * t + py * bend
        notch = 3 if i in (7, 13) else 0
        top.append((bx + px * (wid - notch), by + py * (wid - notch)))
        bot.append((bx - px * wid * 0.55, by - py * wid * 0.55))
    d.polygon(top + bot[::-1], fill=255)
    shaft = Image.new('L', canvas.size, 0)
    sd = ImageDraw.Draw(shaft)
    pts = [(x0 + dx * i / 20 + px * 4 * math.sin(math.pi * max(0, i / 20 - .22) / .78),
            y0 + dy * i / 20 + py * 4 * math.sin(math.pi * max(0, i / 20 - .22) / .78)) for i in range(20)]
    sd.line(pts, fill=255, width=2)
    paint(canvas, grow(ImageChops.lighter(feather, shaft), 2), INK)
    paint(canvas, feather, PAPER)
    half = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(half).polygon(bot + pts[::-1][:15], fill=255)
    paint(canvas, ImageChops.multiply(half, feather), SHADE)
    paint(canvas, shaft, GOLD[3])


def note(canvas, x, y, colour=CYAN, colour2=CYAN2):
    m = Image.new('L', canvas.size, 0)
    d = ImageDraw.Draw(m)
    d.ellipse([x, y + 13, x + 8, y + 19], fill=255)
    d.rectangle([x + 7, y, x + 8, y + 16], fill=255)
    d.polygon([(x + 8, y), (x + 14, y + 5), (x + 14, y + 11), (x + 12, y + 7), (x + 8, y + 5)], fill=255)
    paint(canvas, grow(m, 2), INK)
    paint(canvas, m, colour)
    ImageDraw.Draw(canvas).rectangle([x + 3, y + 17, x + 6, y + 18], fill=colour2)


def star(canvas, x, y, r=3, colour='#fff6c8'):
    d = ImageDraw.Draw(canvas)
    d.line([(x - r, y), (x + r, y)], fill=colour)
    d.line([(x, y - r), (x, y + r)], fill=colour)
    d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=colour)


def sketch_a():
    """two straight lines, the I made of keys, the feather as the tail of the Q"""
    c = Image.new('RGBA', (300, 110))
    gold_word(c, 'PIANO', None, 5, 1.1, gap=1, keys=1)
    b = gold_word(c, 'QUEST', None, 58, 1.1, gap=1)
    quill(c, b[0] + 22, b[1] + 30, b[0] - 16, b[1] - 6)
    return c


def sketch_b():
    """one arched line resting on a long keyboard"""
    c = Image.new('RGBA', (300, 110))
    gold_word(c, 'PIANO', 4, 30, 0.72, gap=0, arc=8, squeeze=0.95)
    gold_word(c, 'QUEST', 156, 30, 0.72, gap=0, arc=8, squeeze=0.95)
    keyboard(c, 20, 74, 260, 16, 10)
    note(c, 143, 4)
    return c


def sketch_c():
    """PIANO small over a big arched QUEST, keys below, a crystal note"""
    c = Image.new('RGBA', (300, 110))
    gold_word(c, 'QUEST', None, 45, 1.3, gap=1, arc=4)
    keyboard(c, 72, 100, 156, 6, -2)
    gold_word(c, 'PIANO', None, 5, 0.85, gap=3, keys=1, arc=4)
    quill(c, 66, 66, 14, 8)
    note(c, 250, 14)
    star(c, 278, 42)
    star(c, 232, 9, 2)
    return c


def final():
    c = Image.new('RGBA', (300, 110))
    a = gold_word(c, 'PIANO', None, 4, 1.02, gap=2, keys=1, arc=3)
    b = gold_word(c, 'QUEST', None, 56, 1.16, gap=1, arc=3)
    quill(c, b[0] - 5, b[1] + 41, b[0] - 46, b[1] - 34)
    note(c, b[2] + 14, b[1] - 36)
    star(c, b[2] + 22, b[1] + 1, 4)
    star(c, a[2] + 8, 8, 2)
    star(c, b[0] - 18, b[1] + 22, 3, CYAN)
    return c


def small():
    """for narrow screens: one line each, no small ornaments"""
    c = Image.new('RGBA', (150, 58))
    gold_word(c, 'PIANO', None, 3, 0.56, gap=2, keys=1)
    gold_word(c, 'QUEST', None, 30, 0.6, gap=2)
    return c


def save(im, path):
    a = im.getchannel('A').point(lambda v: 255 if v > 127 else 0)
    im.putalpha(a)
    q = im.quantize(colors=32, method=Image.FASTOCTREE, dither=Image.NONE)
    q.save(path, optimize=True)


if __name__ == '__main__':
    out = sys.argv[1]
    if len(sys.argv) > 2:
        sheet = Image.new('RGBA', (1200 * 1, 1320), '#2c3a82')
        for i, f in enumerate((sketch_a, sketch_b, sketch_c)):
            sheet.alpha_composite(f().resize((1200, 440), Image.NEAREST), (0, i * 440))
        sheet.save(os.path.join(sys.argv[2], 'logo_sketches.png'))
    os.makedirs(out, exist_ok=True)
    save(final(), os.path.join(out, 'logo.png'))
    save(small(), os.path.join(out, 'logo_small.png'))
