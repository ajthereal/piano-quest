"""Enemies for worlds 2 to 8 (and the Meadow guardian), drawn the monsters2.py way:
shaped silhouettes, form shading from one top-left light, hue-shifted ramps,
selective outlines. All face left. Regular enemies 64x64, guardians 96x96.
Each draw(face, t) returns a Canvas; face is idle / attack / hurt, t the idle frame."""
import math
import os

from pixel import Canvas

_here = os.path.dirname(os.path.abspath(__file__))
_ns = {'__file__': os.path.join(_here, 'monsters2.py'), '__name__': 'monsters2'}
with open(os.path.join(_here, 'monsters2.py')) as _f:
    exec(compile(_f.read(), 'monsters2.py', 'exec'), _ns)
make_pal, eye, thick_line = _ns['make_pal'], _ns['eye'], _ns['thick_line']
from pixel import shape


def part(c, pts=None, ramp='ABCD', ell=None, sm=2, **kw):
    m = shape(c.w, c.h, pts=pts, ellipse=ell, smooth_n=sm)
    c.form(m, ramp, **kw)
    return m


def disc(c, cx, cy, rx, ry, ramp, **kw):
    return part(c, None, ramp, ell=(cx, cy, rx, ry), sm=0, **kw)


def notes_fx(c, pts, ch):
    """little eighth-note shapes (sound the monster makes)."""
    for x, y in pts:
        c.rect(x, y, x + 1, y + 1, ch); c.line(x + 1, y - 4, x + 1, y, ch); c.line(x + 1, y - 4, x + 3, y - 3, ch)


# ======================================================================
# Melody Meadow guardian: the Clockwork Conductor (96x96)
def conductor(face, t=0):
    S = 96
    c = Canvas(S, S)
    sw = (0, 1, 2, 1)[t % 4]
    # coat tails behind
    part(c, [(26, 44), (36, 36), (64, 36), (74, 44), (80, 86), (66, 90), (58, 76), (42, 76), (34, 90), (20, 86)], 'FGHI')
    # legs (thin brass)
    for x in (44, 56):
        c.rect(x, 74, x + 3, 90, 'K'); c.rect(x + 3, 76, x + 3, 90, 'M')
        c.rect(x - 4, 90, x + 4, 93, 'H')
    # body: a big clock case (round belly)
    disc(c, 50, 56, 20, 22, 'KLMN')
    disc(c, 48, 56, 14, 15, 'ABCD')              # clock face (cream)
    for a in range(0, 360, 30):                  # hour marks
        r = math.radians(a)
        c.set(int(48 + 12 * math.cos(r)), int(56 + 13 * math.sin(r)), 'Q')
    ang = math.radians(-90 + 30 * ((t * 2) % 12)) if face != 'hurt' else math.radians(160)
    c.line(48, 56, int(48 + 9 * math.cos(ang)), int(56 + 9 * math.sin(ang)), 'Q')
    c.line(48, 56, 48, 48, 'Q')
    c.rect(47, 55, 49, 57, 'P')
    # head: top-hat gear with a face
    disc(c, 46, 26, 12, 12, 'KLMN')
    for a in range(0, 360, 45):                  # gear teeth
        r = math.radians(a + sw * 8)
        x, y = int(46 + 13 * math.cos(r)), int(26 + 13 * math.sin(r))
        c.rect(x - 1, y - 1, x + 1, y + 1, 'L')
    disc(c, 45, 27, 8, 8, 'ABCD')
    part(c, [(37, 13), (38, 0), (54, 0), (55, 13)], 'FGHI', sm=0)   # top hat
    c.rect(32, 12, 60, 14, 'H'); c.rect(32, 12, 60, 12, 'G')
    c.rect(38, 9, 54, 10, 'P')
    eye(c, 41, 26, face, r=3, lid='H', white='W')
    eye(c, 50, 26, face, r=2, lid='H', white='W')
    if face == 'attack':
        c.poly([(41, 32), (49, 32), (47, 35), (43, 35)], 'Q')
    elif face == 'hurt':
        c.line(41, 34, 49, 32, 'Q')
    else:
        c.line(43, 33, 47, 33, 'Q')
    # mustache (brass)
    for x0, d in ((44, -1), (46, 1)):
        c.line(x0, 30, x0 + 5 * d, 30, 'Q'); c.set(x0 + 6 * d, 29, 'Q'); c.set(x0 + 6 * d, 28, 'Q')
    # arm with baton (raised on attack)
    if face == 'attack':
        thick_line(c, 32, 48, 20, 34, 'FGHI'[1], 3)
        c.line(20, 34, 6, 14, 'W'); c.line(21, 34, 7, 14, 'w')
        for x, y in ((10, 6), (4, 22), (18, 8)):
            c.set(x, y, 'P'); c.set(x + 1, y, 'P'); c.set(x, y + 1, 'P')
    else:
        thick_line(c, 32, 50, 18, 54 - sw, 'FGHI'[1], 3)
        c.line(18, 54 - sw, 2, 46 - sw * 2, 'W'); c.line(18, 55 - sw, 2, 47 - sw * 2, 'w')
    notes_fx(c, [(72, 20 + sw), (80, 30 - sw)], 'P')
    return c


def pal_conductor():
    return make_pal('conductor', {'ABCD': '#f4e6c4', 'FGHI': '#3d2a4f', 'KLMN': '#d6a23c'},
                    {'P': ['#ff5e7a']})


# ======================================================================
# Bamboo Isles
def kappa(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 1, 0)[t % 4]
    crash = face == 'attack'
    # shell on the back
    disc(c, 44, 40 + b, 14, 15, 'KLMN')
    for x, y in ((40, 32), (48, 36), (42, 44), (50, 46)):
        c.rect(x, y + b, x + 3, y + 1 + b, 'M')
    # legs + webbed feet
    for x in (24, 36):
        c.rect(x, 52, x + 4, 58, 'B'); c.rect(x - 3, 58, x + 5, 60, 'C')
    # body
    part(c, [(16, 50), (18, 34), (28, 28), (40, 30), (44, 44), (40, 56), (22, 58)], 'ABCD')
    disc(c, 28, 46, 8, 8, 'ghi')                  # pale belly
    # head
    disc(c, 26, 20 + b, 13, 12, 'ABCD')
    # head dish with water + a ring of hair
    disc(c, 26, 9 + b, 9, 3, 'RS')
    for x in range(15, 39, 3):
        c.poly([(x, 10 + b), (x + 2, 14 + b), (x + 3, 10 + b)], 'D')
    # beak
    part(c, [(8, 24 + b), (14, 20 + b), (20, 22 + b), (18, 28 + b), (10, 28 + b)], 'FGH', sm=1)
    c.line(10, 26 + b, 18, 25 + b, 'H')
    eye(c, 22, 18 + b, face, r=3, lid='C')
    eye(c, 31, 17 + b, face, r=2, lid='C')
    # cymbals (gold), clashed together on the attack
    if crash:
        thick_line(c, 18, 38, 10, 42, 'B'); thick_line(c, 22, 44, 14, 44, 'B')
        disc(c, 8, 43, 6, 5, 'TUV'); disc(c, 12, 43, 6, 5, 'TUV')
        for a in range(0, 360, 40):
            r = math.radians(a); c.set(int(10 + 10 * math.cos(r)), int(43 + 9 * math.sin(r)), 'T')
    else:
        o = (0, 2, 4, 2)[t % 4]
        thick_line(c, 18, 38, 10, 40 - o // 2, 'B'); thick_line(c, 22, 44, 18 + o, 48, 'B')
        disc(c, 7, 41 - o // 2, 6, 5, 'TUV'); disc(c, 16 + o, 49, 6, 5, 'TUV')
        c.set(5, 39 - o // 2, 'W'); c.set(14 + o, 47, 'W')
    if face == 'hurt':
        c.line(12, 27 + b, 18, 26 + b, 'Q')
    return c


def pal_kappa():
    return make_pal('kappa', {'ABCDE': '#5fb79a', 'FGH': '#f58f3e', 'KLMN': '#8a5a3a', 'TUV': '#ffd84a'},
                    {'RS': ['#bfeaff', '#5fa8d8'], 'ghi': ['#f4f0c8', '#d8d2a0', '#a8a070']})


def dragonfly(face, t=0):
    c = Canvas(64, 64)
    flap = (0, 5, 9, 5)[t % 4]
    yb = (0, -1, -2, -1)[t % 4]
    # wings: four long panes (back pair first)
    for (x0, y0, x1, y1, col) in ((30, 26, 58, 10 + flap, 'v'), (32, 28, 60, 22 + flap // 2, 'v'),
                                 (28, 26, 50, 4 + flap, 'V'), (30, 28, 56, 18 + flap // 2, 'V')):
        c.poly([(x0, y0 + yb), (x1, y1 + yb), (x1 + 3, y1 + 3 + yb), (x0 + 4, y0 + 3 + yb)], col)
        c.line(x0, y0 + yb, x1, y1 + yb, 'W')
    # long segmented tail
    for i in range(7):
        x = 34 + i * 4
        disc(c, x, 32 + yb + i // 2, 3, 2, 'ABCD')
        c.set(x + 2, 32 + yb + i // 2, 'D')
    # thorax
    disc(c, 26, 30 + yb, 7, 6, 'ABCD')
    # head with huge eyes
    disc(c, 14, 28 + yb, 7, 7, 'ABCD')
    disc(c, 11, 24 + yb, 5, 5, 'KLM')
    disc(c, 17, 23 + yb, 4, 4, 'KLM')
    c.set(9, 22 + yb, 'W'); c.set(16, 21 + yb, 'W')
    if face == 'attack':
        for k in range(3):                       # a buzzing drone wave
            for y in range(20, 40, 2):
                c.set(2 - k * 0 + (y % 4), y + yb, 'P')
    if face == 'hurt':
        c.line(8, 22 + yb, 13, 27 + yb, 'Q'); c.line(13, 22 + yb, 8, 27 + yb, 'Q')
    # legs
    for x in (22, 26, 30):
        c.line(x, 35 + yb, x - 3, 42 + yb, 'C')
    # mandible + propeller-like buzz
    c.rect(6, 31 + yb, 9, 32 + yb, 'D')
    return c


def pal_dragonfly():
    return make_pal('dragonfly', {'ABCDE': '#3fa7d6', 'KLM': '#ff7b54'},
                    {'Vv': ['#d6f6ff', '#9ad8ee'], 'P': ['#fff27a']})


def oni(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 2, 1)[t % 4]
    slam = face == 'attack'
    # legs
    part(c, [(22, 48), (32, 48), (32, 60), (20, 60)], 'BCD', sm=0)
    part(c, [(38, 48), (48, 48), (50, 60), (38, 60)], 'BCD', sm=0)
    # tiger-stripe loincloth
    part(c, [(18, 44), (52, 44), (50, 52), (20, 52)], 'TUV', sm=0)
    for x in range(22, 50, 5):
        c.line(x, 45, x + 2, 51, 'V')
    # body
    part(c, [(16, 44), (18, 26), (30, 20 + b), (46, 22 + b), (54, 32), (52, 46)], 'ABCD')
    # head
    disc(c, 32, 16 + b, 11, 10, 'ABCD')
    # horns
    part(c, [(22, 10 + b), (18, 0), (25, 6 + b)], 'FGH', sm=0)
    part(c, [(40, 8 + b), (44, -1), (45, 9 + b)], 'FGH', sm=0)
    # wild hair
    for x in range(22, 44, 4):
        c.poly([(x, 9 + b), (x + 2, 3 + b), (x + 4, 9 + b)], 'Q')
    eye(c, 27, 16 + b, face, r=3, lid='C', white='Y')
    eye(c, 37, 16 + b, face, r=3, lid='C', white='Y')
    c.line(23, 12 + b, 30, 14 + b, 'Q'); c.line(34, 14 + b, 41, 12 + b, 'Q')
    if face == 'hurt':
        c.line(26, 23 + b, 38, 21 + b, 'Q')
    else:
        c.rect(26, 21 + b, 38, 24 + b, 'Q')
        c.poly([(27, 21 + b), (29, 21 + b), (28, 24 + b)], 'W'); c.poly([(35, 21 + b), (37, 21 + b), (36, 24 + b)], 'W')
    # a big taiko drum + beater
    disc(c, 54, 40, 9, 11, 'KLM')
    disc(c, 50, 40, 5, 9, 'FGH')
    c.ellipse(50, 39, 2, 2, 'A', under=False); c.line(51, 41, 49, 44, 'A')
    c.line(46, 30, 46, 50, 'M')
    if slam:
        thick_line(c, 18, 28, 8, 16, 'B', 4); thick_line(c, 8, 16, 3, 2, 'K', 4); c.rect(1, 0, 5, 3, 'T')
        for a in range(200, 340, 25):
            r = math.radians(a); c.set(int(50 + 14 * math.cos(r)), int(40 + 14 * math.sin(r)), 'Y')
    else:
        thick_line(c, 18, 30, 10, 40 - b, 'B', 4); thick_line(c, 10, 40 - b, 4, 56 - b, 'K', 4); c.rect(2, 55 - b, 6, 58 - b, 'T')
    return c


def pal_oni():
    return make_pal('oni', {'ABCDE': '#e0574a', 'FGH': '#f2e2c4', 'KLM': '#8a4a2a', 'TUV': '#f2b33d'},
                    {'Y': ['#fff27a']})


def plume(c, base, ctrl, tip, w0, w1, ramp, tipramp='FGH'):
    def pt(t):
        x = (1 - t) ** 2 * base[0] + 2 * (1 - t) * t * ctrl[0] + t * t * tip[0]
        y = (1 - t) ** 2 * base[1] + 2 * (1 - t) * t * ctrl[1] + t * t * tip[1]
        return x, y

    def poly(t0, t1, n=10):
        L, R = [], []
        for i in range(n + 1):
            t = t0 + (t1 - t0) * i / n
            x, y = pt(t)
            x2, y2 = pt(min(1, t + .02)); x1, y1 = pt(max(0, t - .02))
            dx, dy = x2 - x1, y2 - y1; d = math.hypot(dx, dy) or 1
            w = (w0 + (w1 - w0) * t) * (1 + .35 * math.sin(math.pi * t)) / 2
            if t > .85:
                w *= max(.2, (1 - t) / .15)
            L.append((int(x - dy / d * w), int(y + dx / d * w))); R.append((int(x + dy / d * w), int(y - dx / d * w)))
        return L + R[::-1]
    part(c, poly(0, 1), ramp, sm=1)
    part(c, poly(.72, 1, 5), tipramp, sm=1)


def kitsune(face, t=0):
    S = 96
    c = Canvas(S, S)
    sw = (0, 2, 4, 2)[t % 4]
    # nine tails fanned behind (the back ones darker)
    tips = [(66, 16), (80, 18), (86, 36), (82, 56)]
    for i, (tx, ty) in enumerate(tips):
        ramp = 'BCDE' if i % 2 == 0 else 'ABCD'
        plume(c, (58, 68), (tx + 6, ty + 28 + sw), (tx, ty + sw), 16, 11, ramp)
    # body (sitting)
    part(c, [(28, 88), (30, 64), (40, 50), (58, 52), (66, 70), (64, 88)], 'ABCD')
    part(c, [(36, 88), (38, 68), (46, 60), (52, 70), (52, 88)], 'FGH')   # cream chest
    # front legs
    for x in (36, 48):
        c.rect(x, 78, x + 5, 92, 'B'); c.rect(x - 1, 90, x + 6, 93, 'C')
    # head
    part(c, [(16, 40), (24, 28), (40, 24), (50, 30), (50, 44), (40, 52), (26, 50)], 'ABCD')
    part(c, [(10, 44), (18, 38), (28, 42), (24, 48), (14, 48)], 'FGH', sm=1)   # muzzle
    c.rect(9, 43, 11, 45, 'Q')                                             # nose
    # ears
    part(c, [(26, 30), (28, 12), (36, 26)], 'ABCD', sm=0); c.poly([(29, 26), (29, 17), (33, 25)], 'P')
    part(c, [(38, 26), (46, 10), (48, 28)], 'ABCD', sm=0); c.poly([(41, 25), (46, 15), (46, 26)], 'P')
    # red markings
    c.line(34, 30, 38, 34, 'P'); c.line(40, 30, 44, 33, 'P')
    eye(c, 30, 37, face, r=3, lid='C', white='Y')
    eye(c, 41, 36, face, r=2, lid='C', white='Y')
    if face == 'attack':
        c.poly([(12, 47), (24, 46), (20, 51), (14, 51)], 'Q')
        for x, y in ((6, 30), (2, 40), (8, 56)):     # fox-fire wisps
            disc(c, x + 4, y, 3, 4, 'KLM')
    elif face != 'hurt':
        c.line(13, 47, 22, 47, 'Q')
    # static sparks on the tails (the noise curse)
    for x, y in ((70, 20), (88, 34), (84, 60)):
        c.line(x, y, x + 3, y + 2, 'K'); c.line(x + 3, y + 2, x + 1, y + 4, 'K')
    # koto bell on a cord
    c.line(40, 52, 40, 58, 'P'); disc(c, 40, 60, 3, 3, 'KLM')
    return c


def pal_kitsune():
    return make_pal('kitsune', {'ABCDE': '#f2a541', 'FGH': '#fff1dc', 'KLM': '#7ff0ff'},
                    {'P': ['#e0384f'], 'Y': ['#fff27a']})


DRAWS = {
    'conductor': (conductor, pal_conductor, 96),
    'kappa': (kappa, pal_kappa, 64),
    'dragonfly': (dragonfly, pal_dragonfly, 64),
    'oni': (oni, pal_oni, 64),
    'kitsune': (kitsune, pal_kitsune, 96),
}
FLYERS = {'dragonfly'}
