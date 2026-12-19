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


# ======================================================================
# Neon Alley
def sax(c, x, y, s=1, ramp='TUV', up=0):
    """a gold saxophone: neck at (x, y), bell low and to the left."""
    thick_line(c, x, y, x - 2, y + 4 * s, ramp[1], 2)
    thick_line(c, x - 2, y + 4 * s, x - 1, y + 14 * s, ramp[0], 3)
    part(c, [(x - 2, y + 13 * s), (x + 4, y + 16 * s), (x + 1, y + 20 * s), (x - 7, y + 18 * s - up), (x - 9, y + 12 * s - up)], ramp, sm=1)
    c.ellipse(x - 7, y + 14 * s - up, 2, 2, 'Q', under=False)
    for k in range(3):
        c.set(x, y + 6 * s + k * 3, 'W')


def scatcat(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 1, 0)[t % 4]
    tail = (0, 2, 3, 2)[t % 4]
    # tail curling up behind
    pts = [(44 + int(10 * math.sin(a * 2.6)) + int(a * 6), 50 - int(30 * a) - int(tail * math.sin(a * 4))) for a in [i / 12 for i in range(13)]]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        thick_line(c, x0, y0, x1, y1, 'C', 3)
    c.rect(pts[-1][0] - 1, pts[-1][1] - 1, pts[-1][0] + 2, pts[-1][1] + 1, 'B')
    # legs + shoes
    for x in (24, 36):
        c.rect(x, 50, x + 4, 58, 'B'); c.rect(x - 3, 58, x + 5, 60, 'Q')
    # body in a vest
    part(c, [(18, 52), (20, 36), (30, 30), (42, 32), (46, 44), (44, 54)], 'ABCD')
    part(c, [(24, 52), (26, 38), (32, 34), (38, 38), (40, 52)], 'KLMN', sm=1)
    c.line(32, 36, 32, 52, 'N'); c.set(31, 42, 'T'); c.set(31, 47, 'T')
    # head
    disc(c, 30, 21 + b, 12, 10, 'ABCD')
    part(c, [(20, 16 + b), (21, 4 + b), (28, 12 + b)], 'ABCD', sm=0); c.poly([(22, 13 + b), (22, 8 + b), (26, 12 + b)], 'P')
    part(c, [(34, 12 + b), (40, 3 + b), (41, 15 + b)], 'ABCD', sm=0); c.poly([(37, 12 + b), (39, 7 + b), (39, 13 + b)], 'P')
    # muzzle + whiskers
    disc(c, 23, 25 + b, 5, 4, 'FGH'); c.rect(20, 23 + b, 22, 24 + b, 'P')
    for k in (-1, 1):
        c.line(18, 25 + b + k, 12, 24 + b + 2 * k, 'w')
    # shades (cool cat) unless hurt
    if face == 'hurt':
        eye(c, 25, 18 + b, face, r=3); eye(c, 35, 18 + b, face, r=2)
    else:
        c.rect(19, 16 + b, 39, 17 + b, 'Q')
        c.rect(20, 17 + b, 27, 21 + b, 'Q'); c.rect(30, 17 + b, 37, 21 + b, 'Q')
        c.rect(21, 18 + b, 22, 18 + b, 'R'); c.rect(31, 18 + b, 32, 18 + b, 'R')
    if face == 'attack':
        c.poly([(19, 28 + b), (27, 28 + b), (25, 32 + b), (21, 32 + b)], 'Q')
        notes_fx(c, [(4, 20), (8, 10), (2, 32)], 'R')
    else:
        c.line(20, 29 + b, 25, 29 + b, 'Q')
    # sax held in front
    thick_line(c, 22, 38, 16, 44, 'B', 3)
    sax(c, 18, 30 + b, 1, up=2 if face == 'attack' else 0)
    return c


def pal_scatcat():
    return make_pal('scatcat', {'ABCDE': '#8f6ae8', 'FGH': '#efe6ff', 'KLMN': '#2a2448', 'TUV': '#ffcf4a'},
                    {'P': ['#ff8ab8'], 'R': ['#5ef0ff']})


def pigeon(face, t=0):
    c = Canvas(64, 64)
    flap = (0, 4, 7, 4)[t % 4]
    # wing behind
    part(c, [(40, 30), (58, 18 - flap), (60, 26 - flap // 2), (50, 40)], 'BCD', sm=1)
    # tail
    part(c, [(44, 40), (60, 44), (58, 50), (44, 46)], 'BCD', sm=0)
    # body
    disc(c, 34, 38, 14, 11, 'ABCD')
    disc(c, 28, 42, 7, 6, 'KLM')                  # iridescent chest
    # head
    disc(c, 22, 24, 8, 8, 'ABCD')
    c.poly([(12, 25), (15, 23), (16, 27)], 'TU'[0]); c.set(12, 25, 'U')
    eye(c, 20, 23, face, r=2, white='T')
    # headphones with static
    c.rect(19, 15, 27, 16, 'Q'); c.rect(26, 17, 29, 24, 'R'); c.rect(18, 16, 19, 18, 'Q')
    if face == 'attack':
        for k in range(4):
            c.line(8 - k, 14 + k * 5, 4 - k, 16 + k * 5, 'R'); c.line(4 - k, 16 + k * 5, 7 - k, 18 + k * 5, 'R')
    # front wing
    part(c, [(28, 36), (46, 28 - flap // 2), (48, 34), (38, 44)], 'ABCD', sm=1)
    for k in range(3):
        c.line(38 + k * 3, 32 - flap // 4 + k, 42 + k * 3, 38 + k, 'C')
    # feet
    for x in (30, 36):
        c.line(x, 48, x, 52, 'U'); c.line(x - 2, 52, x + 1, 52, 'U')
    return c


def pal_pigeon():
    return make_pal('pigeon', {'ABCDE': '#a3aec2', 'KLM': '#5fc9a8', 'TU': '#ff9d4a'},
                    {'R': ['#ff5ec4']})


def rat(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 1, 0)[t % 4]
    wag = (0, 2, 3, 1)[t % 4]
    # long tail
    pts = [(48 + i * 2, 54 - int(6 * math.sin(i / 2.0 + wag))) for i in range(8)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        thick_line(c, x0, y0, x1, y1, 'P', 2)
    # feet
    for x in (26, 38):
        c.rect(x - 2, 56, x + 4, 58, 'P')
    # body (pear)
    part(c, [(18, 56), (20, 40), (28, 32), (40, 32), (50, 44), (50, 56)], 'ABCD')
    disc(c, 32, 48, 8, 7, 'FGH')
    # head
    part(c, [(8, 30 + b), (16, 22 + b), (30, 18 + b), (38, 26 + b), (34, 36 + b), (16, 36 + b)], 'ABCD')
    disc(c, 9, 30 + b, 2, 2, 'P')                 # nose
    for k in (-1, 1):
        c.line(10, 31 + b + k, 2, 30 + b + 3 * k, 'w')
    # big round ears
    disc(c, 30, 14 + b, 7, 7, 'ABCD'); disc(c, 30, 14 + b, 4, 4, 'P')
    eye(c, 20, 26 + b, face, r=3, lid='C')
    # trumpet
    if face == 'attack':
        c.line(14, 36, 2, 36, 'T'); c.line(14, 37, 2, 37, 'U')
        part(c, [(2, 32), (6, 35), (6, 38), (2, 41), (-2, 42), (-2, 31)], 'TUV', sm=0)
        notes_fx(c, [(4, 22), (10, 14)], 'R')
    else:
        c.line(20, 40, 12, 48, 'T'); c.line(21, 40, 13, 48, 'U')
        part(c, [(12, 46), (16, 50), (12, 54), (8, 52), (8, 46)], 'TUV', sm=0)
    thick_line(c, 24, 40, 18, 42, 'B', 3)
    if face == 'hurt':
        c.line(14, 33 + b, 20, 32 + b, 'Q')
    else:
        c.rect(13, 33 + b, 14, 34 + b, 'W')
    return c


def pal_rat():
    return make_pal('rat', {'ABCDE': '#9a7fb8', 'FGH': '#e8dcf4', 'TUV': '#ffd14a'},
                    {'P': ['#ff6fb8'], 'R': ['#5ef0ff']})


def owl(face, t=0):
    S = 96
    c = Canvas(S, S)
    b = (0, 1, 2, 1)[t % 4]
    # crescent moon behind
    # wings behind (spread a little)
    part(c, [(22, 50), (10, 70 - b), (20, 86), (34, 74)], 'BCDE', sm=2)
    part(c, [(66, 50), (82, 66 - b), (76, 86), (60, 76)], 'BCDE', sm=2)
    # body
    part(c, [(28, 88), (24, 60), (30, 40), (46, 34), (62, 40), (68, 60), (64, 88)], 'ABCD')
    part(c, [(34, 88), (34, 62), (46, 54), (58, 62), (58, 88)], 'FGH')
    for y in range(64, 86, 5):                     # chest feathers
        for x in range(38, 56, 6):
            c.line(x, y, x + 2, y + 2, 'H')
    # tuxedo bow tie
    c.poly([(38, 52), (46, 56), (38, 60)], 'P'); c.poly([(54, 52), (46, 56), (54, 60)], 'P'); c.rect(45, 55, 47, 57, 'Q')
    # head with ear tufts
    part(c, [(20, 36 + b), (26, 18 + b), (46, 14 + b), (66, 18 + b), (72, 36 + b), (60, 50 + b), (32, 50 + b)], 'ABCD')
    part(c, [(24, 22 + b), (18, 6 + b), (32, 16 + b)], 'BCD', sm=0)
    part(c, [(60, 16 + b), (72, 4 + b), (70, 22 + b)], 'BCD', sm=0)
    # facial discs
    disc(c, 36, 32 + b, 9, 9, 'FGH'); disc(c, 56, 32 + b, 9, 9, 'FGH')
    if face == 'hurt':
        eye(c, 36, 32 + b, face, r=4); eye(c, 56, 32 + b, face, r=4)
    else:
        for ex in (36, 56):
            c.ellipse(ex, 32 + b, 5, 5, 'T', under=False); c.ellipse(ex - 1, 32 + b, 3, 3, 'Q', under=False)
            c.set(ex - 2, 30 + b, 'W')
        if face == 'attack':
            c.line(28, 24 + b, 42, 28 + b, 'Q'); c.line(50, 28 + b, 64, 24 + b, 'Q')
    c.poly([(43, 38 + b), (49, 38 + b), (46, 45 + b)], 'U')
    # feet
    for x in (38, 52):
        c.rect(x, 88, x + 6, 91, 'U')
    # the golden trumpet
    if face == 'attack':
        thick_line(c, 30, 60, 20, 48, 'B', 3)
        c.line(42, 44, 8, 44, 'T'); c.line(42, 45, 8, 45, 'U'); c.rect(20, 42, 26, 43, 'U')
        part(c, [(8, 40), (8, 49), (2, 53), (-2, 53), (-2, 36), (2, 36)], 'TUV', sm=0)
        notes_fx(c, [(8, 18), (16, 10), (4, 52)], 'R')
    else:
        thick_line(c, 30, 62, 18, 68, 'B', 3)
        c.line(18, 68, 6, 72, 'T'); c.line(18, 69, 6, 73, 'U')
        part(c, [(6, 66), (8, 70), (8, 75), (4, 79), (0, 79), (0, 66)], 'TUV', sm=0)
    return c


def pal_owl():
    return make_pal('owl', {'ABCDE': '#3c5bd6', 'FGH': '#c9d6ff', 'TUV': '#ffd166'},
                    {'P': ['#e0384f'], 'R': ['#fff3b0', '#e0c870'][:1], 'S': ['#e0c870']})


# ======================================================================
# Carnival Coast
def maraca(c, x, y, ramp='TUV', ang=0):
    dx, dy = int(7 * math.sin(ang)), int(7 * math.cos(ang))
    c.line(x, y, x + dx, y + dy, 'K'); c.line(x + 1, y, x + dx + 1, y + dy, 'L')
    disc(c, x - dx // 2, y - dy // 2 - 2, 4, 5, ramp)
    c.set(x - dx // 2 - 1, y - dy // 2 - 4, 'W'); c.rect(x - dx // 2 - 3, y - dy // 2 - 1, x - dx // 2 + 3, y - dy // 2 - 1, 'P')


def parrot(face, t=0):
    c = Canvas(64, 64)
    flap = (0, 4, 7, 4)[t % 4]
    # long tail feathers
    for k, col in enumerate(('KLM', 'TUV', 'BCD')):
        part(c, [(40, 40 + k * 2), (60, 52 + k * 3), (58, 56 + k * 3), (38, 46 + k * 2)], col, sm=0)
    # back wing
    part(c, [(36, 26), (54, 8 - flap), (58, 16 - flap), (46, 34)], 'KLM', sm=1)
    # body
    disc(c, 32, 36, 11, 12, 'ABCD')
    # head
    disc(c, 24, 20, 9, 9, 'ABCD')
    disc(c, 22, 21, 4, 3, 'W', bands=())
    # hooked beak
    part(c, [(16, 18), (10, 20), (9, 26), (13, 28), (16, 25)], 'FGH', sm=1)
    c.line(11, 25, 15, 24, 'H')
    eye(c, 22, 19, face, r=2)
    # crest
    for k in range(3):
        c.line(26 + k * 2, 11, 28 + k * 3, 4 + k, 'T')
    # front wing with blue and yellow bands
    part(c, [(28, 30), (48, 22 - flap // 2), (50, 30), (38, 42)], 'KLM', sm=1)
    c.line(32, 32, 48, 26 - flap // 2, 'T')
    # feet holding a maraca
    for x in (28, 34):
        c.line(x, 47, x, 50, 'G')
    if face == 'attack':
        maraca(c, 14, 40, ang=0.9)
        for k in range(3):
            c.line(4 + k * 3, 30 + k * 5, 2 + k * 3, 32 + k * 5, 'T')
        c.poly([(9, 26), (13, 30), (16, 26)], 'Q')
    else:
        maraca(c, 26, 54, ang=(0, .3, .5, .3)[t % 4])
    return c


def pal_parrot():
    return make_pal('parrot', {'ABCDE': '#ff4d4d', 'FGH': '#f2e6c8', 'KLM': '#3a7fe0', 'TUV': '#ffd84a'},
                    {'P': ['#2fbf71']})


def jelly(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 2, 1)[t % 4]
    sw = (0, 1, 0, -1)[t % 4]
    # tentacles with little bells
    for i, x in enumerate(range(18, 48, 5)):
        pts = [(x + int(3 * math.sin(k / 2.0 + i + sw)), 34 + b + k * 3) for k in range(7)]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            c.line(x0, y0, x1, y1, 'C' if i % 2 else 'D')
        ex, ey = pts[-1]
        disc(c, ex, ey + 2, 2, 2, 'TUV')
    # bell (dome)
    part(c, [(12, 36 + b), (14, 22 + b), (22, 12 + b), (34, 10 + b), (44, 14 + b), (52, 24 + b), (52, 36 + b)], 'ABCD')
    # frilly rim
    for x in range(12, 53, 4):
        c.ellipse(x, 36 + b, 2, 2, 'B', under=False)
    # inner glow spots
    for x, y in ((24, 18), (38, 16), (44, 26)):
        c.ellipse(x, y + b, 2, 2, 'K', under=False)
    for x, y in ((20, 20), (21, 19), (22, 18), (19, 22)):
        c.set(x, y + b, 'W')
    eye(c, 26, 28 + b, face, r=3, lid='C')
    eye(c, 38, 28 + b, face, r=3, lid='C')
    if face == 'attack':
        c.poly([(28, 32 + b), (36, 32 + b), (34, 35 + b), (30, 35 + b)], 'Q')
        for k in range(4):
            a = math.radians(200 + k * 25)
            c.line(int(32 + 22 * math.cos(a)), int(30 + 22 * math.sin(a)), int(32 + 26 * math.cos(a)), int(30 + 26 * math.sin(a)), 'T')
    elif face != 'hurt':
        c.line(29, 33 + b, 35, 33 + b, 'Q')
    return c


def pal_jelly():
    return make_pal('jelly', {'ABCDE': '#7fd3ff', 'KLM': '#ff9ad8', 'TUV': '#ffd84a'})


def maracacrab(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 1, 0)[t % 4]
    shake = (0, 2, -2, 0)[t % 4] if face != 'attack' else 0
    # legs
    for k in range(3):
        for side, x0 in ((-1, 22), (1, 42)):
            c.line(x0, 48, x0 + side * (6 + k * 2), 56 - k, 'C'); c.line(x0 + side * (6 + k * 2), 56 - k, x0 + side * (8 + k * 2), 60, 'D')
    # shell
    part(c, [(12, 48), (16, 36 + b), (32, 30 + b), (48, 36 + b), (52, 48), (32, 52)], 'ABCD')
    for x in range(18, 48, 6):
        c.set(x, 40 + b, 'F'); c.set(x + 1, 40 + b, 'F')
    # eye stalks
    for x in (26, 38):
        c.line(x, 32 + b, x, 24 + b, 'C')
    eye(c, 26, 22 + b, face, r=3, lid='C')
    eye(c, 38, 22 + b, face, r=3, lid='C')
    if face == 'hurt':
        c.line(28, 44 + b, 36, 42 + b, 'Q')
    else:
        c.line(28, 44 + b, 36, 44 + b, 'Q')
    # arms with maracas
    if face == 'attack':
        thick_line(c, 16, 40, 8, 24, 'B', 3); maraca(c, 8, 26, ang=-0.4)
        thick_line(c, 48, 40, 56, 24, 'B', 3); maraca(c, 56, 26, ang=0.4)
        for x, y in ((2, 10), (14, 8), (50, 8), (62, 12)):
            c.line(x, y, x + 2, y - 3, 'T')
    else:
        thick_line(c, 16, 42, 8, 36, 'B', 3); maraca(c, 7, 38 + shake, ang=-0.3)
        thick_line(c, 48, 42, 56, 36, 'B', 3); maraca(c, 57, 38 - shake, ang=0.3)
    return c


def pal_maracacrab():
    return make_pal('maracacrab', {'ABCDE': '#f2a03a', 'FGH': '#ffe3a0', 'KL': '#8a5a3a', 'TUV': '#3fd68a'},
                    {'P': ['#ff4d6d']})


def coraldragon(face, t=0):
    S = 96
    c = Canvas(S, S)
    b = (0, 1, 2, 1)[t % 4]
    sw = (0, 2, 3, 1)[t % 4]
    # sea-serpent coils behind, rising from waves
    for i, (cx, cy, rx, ry) in enumerate(((72, 74, 14, 10), (52, 80, 14, 9))):
        part(c, None, 'BCDE', ell=(cx, cy + (sw if i == 0 else -sw // 2), rx, ry), sm=0)
        part(c, None, 'FGH', ell=(cx, cy + 4 + (sw if i == 0 else 0), rx - 4, ry - 6), sm=0)
    # tail fin
    part(c, [(84, 70), (94, 58 + sw), (92, 72), (94, 84 - sw)], 'KLM', sm=0)
    # neck
    part(c, [(30, 80), (28, 56), (34, 40 + b), (46, 40 + b), (46, 60), (44, 80)], 'ABCD')
    for y in range(48, 80, 5):
        c.line(32, y, 42, y, 'G')
    # back fin along the neck
    for y in range(42, 76, 6):
        c.poly([(46, y + b // 2), (54, y + 2), (46, y + 5)], 'K')
    # head
    part(c, [(8, 34 + b), (14, 26 + b), (30, 20 + b), (44, 24 + b), (48, 34 + b), (40, 44 + b), (14, 44 + b)], 'ABCD')
    part(c, [(8, 38 + b), (30, 38 + b), (40, 44 + b), (14, 46 + b)], 'FGH', sm=1)    # jaw
    # coral horns (branching)
    for bx, h in ((30, 18), (38, 14)):
        c.line(bx, 22 + b, bx + 4, 22 + b - h, 'P'); c.line(bx + 1, 22 + b, bx + 5, 22 + b - h, 'P')
        c.line(bx + 2, 22 + b - h // 2, bx - 2, 22 + b - h // 2 - 5, 'P'); c.line(bx + 3, 22 + b - h // 2 - 2, bx + 8, 22 + b - h // 2 - 6, 'R')
    # whiskers
    c.line(10, 40 + b, 2, 46 + b, 'K'); c.line(12, 41 + b, 4, 50 + b, 'K')
    eye(c, 24, 31 + b, face, r=3, lid='C', white='T')
    c.rect(11, 32 + b, 12, 33 + b, 'Q')                   # nostril
    if face == 'attack':
        c.poly([(8, 40 + b), (34, 40 + b), (30, 48 + b), (12, 48 + b)], 'Q')
        for x in range(12, 32, 4):
            c.poly([(x, 40 + b), (x + 2, 40 + b), (x + 1, 43 + b)], 'W')
        for k in range(5):                                # bubble blast
            c.ellipse(2 + k * 0, 28 + k * 9, 2 + k % 2, 2 + k % 2, 'K', under=False)
    elif face != 'hurt':
        c.line(12, 40 + b, 30, 40 + b, 'Q')
    # waves at the base
    for x in range(30, 92, 9):
        xx = x + (t % 2) * 3
        c.line(xx, 90, xx + 4, 90, 'K'); c.set(xx + 1, 89, 'W'); c.set(xx + 5, 91, 'K')
    return c


def pal_coraldragon():
    return make_pal('coraldragon', {'ABCDE': '#ff7aa8', 'FGH': '#ffd9b8', 'KLM': '#5ec8e0'},
                    {'P': ['#ff5a5a'], 'R': ['#ffb070'], 'T': ['#fff27a']})


# ======================================================================
# Volcano Stage
def guitar(c, x, y, ang, s=1, body='PRS', neck='K'):
    """an electric guitar: body centred at (x, y), neck pointing at angle ang (radians)."""
    dx, dy = math.cos(ang), math.sin(ang)
    x1, y1 = int(x + dx * 16 * s), int(y + dy * 16 * s)
    thick_line(c, x, y, x1, y1, neck, 2)
    c.rect(x1 - 1, y1 - 1, x1 + 2, y1 + 1, 'Q')
    part(c, [(x - 6 * s, y - 3 * s), (x - 2 * s, y - 6 * s), (x + 3 * s, y - 4 * s), (x + 5 * s, y + 2 * s), (x + 1 * s, y + 6 * s), (x - 5 * s, y + 4 * s)], body, sm=1)
    c.rect(x - 1, y - 1, x + 1, y + 1, 'Q'); c.line(x - 3, y + 2, x + 2, y - 3, 'W')


def flame(c, x, y, h, ramp, t=0):
    w = h // 2
    pts = [(x - w, y), (x - w + 1, y - h // 2), (x - w // 2, y - h + (t % 2) * 2), (x, y - h // 2 - 2), (x + w // 3, y - h - 2 + (t % 2) * -2), (x + w, y - h // 2), (x + w, y)]
    part(c, pts, ramp, sm=2)


def imp(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 2, 1)[t % 4]
    # flame hair
    flame(c, 32, 22 + b, 18, 'TUV', t)
    # legs + tail
    for x in (26, 36):
        c.rect(x, 50, x + 3, 58, 'C'); c.rect(x - 2, 58, x + 4, 60, 'D')
    for k in range(10):
        c.set(46 + k, 52 - int(6 * math.sin(k / 3.0 + t)), 'C'); c.set(46 + k, 53 - int(6 * math.sin(k / 3.0 + t)), 'D')
    c.poly([(55, 44 + (t % 2)), (60, 46), (56, 49)], 'C')
    # body + head (round)
    disc(c, 32, 44, 10, 9, 'ABCD')
    disc(c, 30, 28 + b, 12, 10, 'ABCD')
    # horns
    part(c, [(20, 22 + b), (16, 12 + b), (24, 18 + b)], 'FGH', sm=0)
    part(c, [(38, 18 + b), (44, 10 + b), (42, 22 + b)], 'FGH', sm=0)
    eye(c, 25, 27 + b, face, r=3, lid='C', white='T')
    eye(c, 35, 27 + b, face, r=3, lid='C', white='T')
    if face == 'attack':
        c.poly([(22, 33 + b), (36, 33 + b), (33, 37 + b), (25, 37 + b)], 'Q')
        c.poly([(23, 33 + b), (25, 33 + b), (24, 35 + b)], 'W'); c.poly([(33, 33 + b), (35, 33 + b), (34, 35 + b)], 'W')
        for x, y in ((6, 30), (4, 44), (10, 16)):
            flame(c, x, y, 7, 'TUV', t)
    elif face == 'hurt':
        c.line(24, 34 + b, 34, 33 + b, 'Q')
    else:
        c.line(24, 34 + b, 34, 34 + b, 'Q'); c.set(23, 33 + b, 'Q'); c.set(35, 33 + b, 'Q')
        c.poly([(30, 35 + b), (32, 35 + b), (31, 37 + b)], 'W')
    # tiny guitar
    guitar(c, 22, 46, math.radians(-150 if face == 'attack' else -160), 1)
    thick_line(c, 24, 42, 18, 46, 'B', 3)
    return c


def pal_imp():
    return make_pal('imp', {'ABCDE': '#ff6b2c', 'FGH': '#3a2a2a', 'TUV': '#ffd84a', 'K': '#5a3a2a'},
                    {'PRS': ['#5ef0ff', '#2fa8d8', '#1a5a8a']})


def snail(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 1, 0)[t % 4]
    pulse = (0, 1, 2, 1)[t % 4] if face != 'attack' else 3
    # foot / body
    part(c, [(6, 56), (8, 48), (16, 40 + b), (22, 30 + b), (28, 34 + b), (26, 48), (58, 50), (60, 58)], 'ABCD')
    # eye stalks
    for x0, x1 in ((18, 14), (24, 24)):
        c.line(x0, 32 + b, x1, 20 + b, 'C'); c.line(x0 + 1, 32 + b, x1 + 1, 20 + b, 'B')
    eye(c, 14, 18 + b, face, r=3, lid='C')
    eye(c, 25, 18 + b, face, r=3, lid='C')
    if face == 'hurt':
        c.line(12, 44, 18, 42, 'Q')
    else:
        c.line(12, 44, 18, 44, 'Q')
    # shell = a loudspeaker cabinet with a round cone
    part(c, [(28, 52), (28, 26), (34, 20), (56, 20), (60, 26), (60, 52)], 'KLMN', sm=1)
    disc(c, 44, 34, 11 + pulse // 2, 11 + pulse // 2, 'FGH')
    disc(c, 44, 34, 6, 6, 'KLMN')
    c.ellipse(44, 34, 2, 2, 'Q', under=False); c.set(41, 31, 'W')
    disc(c, 54, 47, 2, 2, 'FGH'); disc(c, 34, 47, 2, 2, 'FGH')
    if face == 'attack' or t % 2:
        for k in range(1, 3 if face != 'attack' else 4):         # sound rings
            for a in range(0, 360, 2):
                r = math.radians(a)
                px, py = int(44 + (16 + k * 4) * math.cos(r)), int(34 + (16 + k * 4) * math.sin(r))
                if (a // 15) % 3 != 2 and not c.filled(px, py) and py < 50:
                    c.set(px, py, 'T')
    return c


def pal_snail():
    return make_pal('snail', {'ABCDE': '#a690c8', 'FGH': '#c8c0d8', 'KLMN': '#3a2f45'},
                    {'T': ['#ff9a3a']})


def drake(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 2, 1)[t % 4]
    flap = (0, 3, 5, 3)[t % 4]
    # wing behind
    part(c, [(36, 26), (58, 4 - flap), (62, 20 - flap), (52, 24), (58, 34), (44, 36)], 'KLM', sm=1)
    for k in range(3):
        c.line(38, 26, 52 + k * 3, 8 + k * 8 - flap, 'B')
    # tail
    for k in range(12):
        c.rect(42 + k, 50 - int(4 * math.sin(k / 3.0)), 43 + k, 52 - int(4 * math.sin(k / 3.0)), 'C')
    c.poly([(54, 44), (62, 48), (54, 52)], 'P')
    # legs
    for x in (26, 38):
        c.rect(x, 50, x + 4, 58, 'B'); c.rect(x - 2, 58, x + 5, 60, 'D')
    # body
    part(c, [(20, 52), (22, 36), (32, 28), (44, 32), (48, 46), (44, 54)], 'ABCD')
    disc(c, 32, 44, 6, 7, 'FGH')
    for y in range(38, 52, 3):
        c.line(28, y, 36, y, 'H')
    # neck + head
    part(c, [(22, 36), (20, 22 + b), (28, 18 + b), (32, 30)], 'ABCD', sm=1)
    part(c, [(4, 20 + b), (10, 14 + b), (24, 12 + b), (30, 18 + b), (26, 26 + b), (8, 26 + b)], 'ABCD')
    part(c, [(22, 12 + b), (30, 2 + b), (28, 14 + b)], 'FGH', sm=0)
    part(c, [(16, 13 + b), (20, 4 + b), (21, 13 + b)], 'FGH', sm=0)
    for x in range(30, 42, 4):                    # spikes down the back
        c.poly([(x, 28 + (x - 30) // 3), (x + 3, 24 + (x - 30) // 3), (x + 4, 30 + (x - 30) // 3)], 'P')
    eye(c, 16, 18 + b, face, r=3, lid='C', white='T')
    c.rect(6, 19 + b, 7, 20 + b, 'Q')
    if face == 'attack':
        c.poly([(4, 22 + b), (20, 22 + b), (18, 28 + b), (6, 28 + b)], 'Q')
        for k in range(5):                         # distortion zig-zag blast
            c.line(2 - k * 0, 24 + b, -4, 20 + b + k * 3, 'T')
        for x in range(0, 6, 2):
            c.line(x, 14 + x * 2, x + 3, 18 + x * 2, 'T')
    elif face != 'hurt':
        c.line(5, 23 + b, 18, 23 + b, 'Q')
    return c


def pal_drake():
    return make_pal('drake', {'ABCDE': '#d6333a', 'FGH': '#ffd08a', 'KLM': '#5a2a4a'},
                    {'P': ['#ffb347'], 'T': ['#fff27a']})


def titan(face, t=0):
    S = 96
    c = Canvas(S, S)
    b = (0, 1, 2, 1)[t % 4]
    glow = 'TU'[t % 2]
    # legs (boulders)
    for x in (32, 54):
        part(c, [(x - 6, 74), (x + 8, 74), (x + 10, 90), (x - 8, 90)], 'ABCD', sm=1)
        c.rect(x - 9, 90, x + 11, 93, 'C')
    # torso: huge rock chest
    part(c, [(20, 74), (16, 50), (24, 34 + b), (46, 28 + b), (70, 34 + b), (78, 52), (72, 74)], 'ABCD')
    # lava cracks
    for pts in (((30, 40), (36, 50), (32, 60), (38, 70)), ((60, 38), (54, 48), (62, 58)), ((46, 52), (48, 62))):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            c.line(x0, y0 + b, x1, y1 + b, glow); c.line(x0 + 1, y0 + b, x1 + 1, y1 + b, 'V')
    # head (small for his bulk), sunk between shoulders
    part(c, [(34, 32 + b), (36, 18 + b), (46, 14 + b), (58, 18 + b), (60, 32 + b)], 'ABCD')
    flame(c, 47, 16 + b, 14, 'TUV', t)                 # flaming crown
    for ex in (42, 52):
        c.rect(ex - 2, 23 + b, ex + 2, 26 + b, 'T' if face != 'hurt' else 'Q')
        if face == 'attack':
            c.line(ex - 3, 21 + b, ex + 3, 23 + b if ex < 47 else 21 + b, 'Q')
    c.rect(42, 29 + b, 52, 30 + b, 'V' if face == 'attack' else 'D')
    # arms with a flying-V guitar
    part(c, [(24, 38), (10, 50), (4, 66), (14, 72), (26, 56)], 'ABCD', sm=1)
    disc(c, 10, 70, 7, 6, 'ABCD')
    part(c, [(70, 38), (84, 50), (90, 66), (80, 72), (68, 56)], 'ABCD', sm=1)
    disc(c, 84, 70, 7, 6, 'ABCD')
    for x, y in ((12, 56), (80, 56)):
        c.line(x, y, x + 3, y + 4, 'U'); c.line(x + 1, y, x + 4, y + 4, 'V')
    if face == 'attack':
        # guitar raised over the head
        thick_line(c, 10, 40, 40, 6, 'K', 3)
        c.poly([(4, 46), (16, 34), (14, 52)], 'P'); c.poly([(4, 46), (0, 38), (12, 36)], 'R')
        for x, y in ((60, 4), (72, 10), (80, 2)):
            flame(c, x, y + 6, 8, 'TUV', t)
    else:
        thick_line(c, 14, 64, 44, 50 - b, 'K', 3)
        c.poly([(6, 70), (20, 58), (18, 74)], 'P'); c.poly([(6, 70), (2, 62), (14, 60)], 'R')
        for k in range(4):
            c.line(18, 64 + k, 44, 50 + k - b, 'W' if k == 1 else 'K')
    return c


def pal_titan():
    return make_pal('titan', {'ABCDE': '#7a5a4e', 'TUV': '#ffb347', 'K': '#2a1a1a'},
                    {'P': ['#e5383b'], 'R': ['#a01a2a']})


# ======================================================================
# Frost Cathedral
def icicle(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 2, 1)[t % 4]
    # floating ice-crystal body (gem shape)
    part(c, [(32, 18 + b), (46, 30 + b), (42, 48 + b), (32, 56 + b), (22, 48 + b), (18, 30 + b)], 'ABCD', sm=0)
    c.line(32, 18 + b, 32, 56 + b, 'B'); c.line(18, 30 + b, 46, 30 + b, 'A')
    # icicle crown
    for x, h in ((22, 10), (28, 16), (34, 18), (40, 12), (46, 8)):
        part(c, [(x - 3, 24 + b), (x, 24 + b - h), (x + 3, 24 + b)], 'ABC', sm=0)
    # small icy hands
    for x, d in ((14, -1), (50, 1)):
        disc(c, x, 40 + b - (2 if face == 'attack' else 0), 3, 3, 'ABC')
    eye(c, 27, 36 + b, face, r=3, lid='C', white='W', pupil='Q')
    eye(c, 37, 36 + b, face, r=3, lid='C', white='W', pupil='Q')
    if face == 'attack':
        c.poly([(28, 42 + b), (36, 42 + b), (34, 46 + b), (30, 46 + b)], 'Q')
        for k in range(5):                          # ice shards flying left
            y = 22 + k * 8
            c.poly([(2 + (k % 2) * 4, y), (10 + (k % 2) * 4, y - 2), (10 + (k % 2) * 4, y + 2)], 'A')
    elif face != 'hurt':
        c.line(29, 43 + b, 35, 43 + b, 'Q'); c.set(28, 42 + b, 'Q'); c.set(36, 42 + b, 'Q')
    for x, y in ((24, 26), (25, 25), (26, 24), (23, 28)):
        c.set(x, y + b, 'W')
    # snow sparkles
    for k, (x, y) in enumerate(((8, 12), (54, 16), (56, 50), (6, 52))):
        if (k + t) % 2 == 0:
            c.set(x, y, 'W'); c.set(x - 1, y, 'w'); c.set(x + 1, y, 'w'); c.set(x, y - 1, 'w'); c.set(x, y + 1, 'w')
    return c


def pal_icicle():
    return make_pal('icicle', {'ABCDE': '#a8e4ff'})


def frostowl(face, t=0):
    c = Canvas(64, 64)
    flap = (0, 4, 7, 4)[t % 4]
    # wings
    part(c, [(40, 30), (60, 18 - flap), (62, 30 - flap // 2), (50, 44)], 'BCD', sm=1)
    part(c, [(24, 30), (6, 18 - flap), (4, 30 - flap // 2), (16, 44)], 'BCD', sm=1)
    for k in range(3):
        c.line(46 + k * 4, 26 - flap // 2 + k * 2, 50 + k * 4, 34 + k, 'K')
        c.line(18 - k * 4, 26 - flap // 2 + k * 2, 14 - k * 4, 34 + k, 'K')
    # body
    disc(c, 32, 38, 12, 14, 'ABCD')
    for y in range(32, 50, 4):                     # speckles
        for x in range(26, 40, 5):
            c.set(x + (y // 4) % 2, y, 'K')
    # head with tufts
    disc(c, 32, 20, 11, 9, 'ABCD')
    c.poly([(22, 14), (20, 6), (27, 12)], 'B'); c.poly([(42, 14), (44, 6), (37, 12)], 'B')
    for ex in (27, 37):
        if face == 'hurt':
            eye(c, ex, 20, face, r=3)
        else:
            c.ellipse(ex, 20, 4, 4, 'T', under=False); c.ellipse(ex - 1, 20, 2, 2, 'Q', under=False); c.set(ex - 2, 19, 'W')
    if face == 'attack':
        c.line(23, 15, 30, 18, 'Q'); c.line(34, 18, 41, 15, 'Q')
        for k in range(4):                           # snow gust
            y = 24 + k * 6
            for x in range(2, 14, 3):
                c.set(x + k, y + (x % 2), 'W')
    c.poly([(30, 24), (34, 24), (32, 28)], 'U')
    for x in (28, 34):
        c.rect(x, 51, x + 2, 53, 'U')
    return c


def pal_frostowl():
    return make_pal('frostowl', {'ABCDE': '#f2f8ff', 'K': '#6a8aa8', 'TU': '#ffd84a'})


def gargoyle(face, t=0):
    c = Canvas(64, 64)
    b = (0, 0, 1, 1)[t % 4]
    swing = (-2, 0, 2, 0)[t % 4]
    # wings behind (stone, folded)
    part(c, [(36, 22), (56, 8), (60, 18), (54, 20), (58, 30), (44, 34)], 'BCD', sm=0)
    # pedestal
    part(c, [(12, 54), (52, 54), (54, 62), (10, 62)], 'BCDE', sm=0)
    c.rect(10, 54, 54, 55, 'A')
    # crouching body
    part(c, [(16, 54), (16, 38), (24, 28), (40, 28), (48, 40), (48, 54)], 'ABCD')
    for x in (18, 40):
        part(c, [(x, 54), (x + 2, 46), (x + 8, 46), (x + 8, 54)], 'BCD', sm=0)
    # head with horns, big mouth
    part(c, [(12, 22 + b), (18, 12 + b), (32, 10 + b), (38, 18 + b), (34, 30 + b), (16, 30 + b)], 'ABCD')
    part(c, [(18, 14 + b), (14, 2 + b), (24, 10 + b)], 'BCD', sm=0)
    part(c, [(30, 11 + b), (36, 0 + b), (36, 14 + b)], 'BCD', sm=0)
    eye(c, 20, 19 + b, face, r=3, lid='C', white='T')
    eye(c, 30, 19 + b, face, r=2, lid='C', white='T')
    if face == 'attack':
        c.poly([(12, 25 + b), (30, 25 + b), (26, 32 + b), (14, 32 + b)], 'Q')
        for x in range(14, 28, 4):
            c.poly([(x, 25 + b), (x + 2, 25 + b), (x + 1, 28 + b)], 'W')
    elif face != 'hurt':
        c.line(14, 26 + b, 28, 26 + b, 'Q')
    # bronze bell held in its claws
    bx = 12 + swing
    c.line(22, 34, bx, 38, 'B')
    part(c, [(bx - 6, 50), (bx - 4, 40), (bx, 37), (bx + 4, 40), (bx + 6, 50)], 'KLM', sm=1)
    c.rect(bx - 7, 50, bx + 7, 51, 'M'); disc(c, bx + swing // 2, 52, 2, 2, 'KLM')
    if face == 'attack' or t % 2:
        for k in (1, 2):
            for a in range(150, 231, 4):
                r = math.radians(a)
                px, py = int(bx + (10 + k * 4) * math.cos(r)), int(44 + (10 + k * 4) * math.sin(r))
                if not c.filled(px, py):
                    c.set(px, py, 'K')
    return c


def pal_gargoyle():
    return make_pal('gargoyle', {'ABCDE': '#8a9ab0', 'KLM': '#e0a84a'}, {'T': ['#9ae8ff']})


def organist(face, t=0):
    S = 96
    c = Canvas(S, S)
    b = (0, 1, 2, 1)[t % 4]
    # organ pipes behind (icy)
    for i, x in enumerate(range(48, 96, 7)):
        h = 50 + int(18 * math.sin(i * .9 + 1))
        cyl_top = 92 - h
        c.rect(x, cyl_top, x + 5, 86, 'K'); c.rect(x + 4, cyl_top, x + 5, 86, 'L'); c.rect(x, cyl_top, x + 1, 86, 'R')
        c.poly([(x + 1, cyl_top + 10), (x + 4, cyl_top + 10), (x + 2, cyl_top + 7)], 'L')
        c.rect(x, 80, x + 5, 82, 'S')
        c.poly([(x, cyl_top), (x + 5, cyl_top), (x + 3, cyl_top - 3)], 'R')
    # icicles hanging from the pipes
    for x in range(50, 94, 5):
        c.poly([(x, 86), (x + 3, 86), (x + 1, 92)], 'R')
    # robed phantom
    part(c, [(16, 92), (20, 60), (26, 40 + b), (44, 36 + b), (54, 50), (58, 92)], 'ABCD')
    for x in range(20, 58, 6):                       # robe folds
        c.line(x + 2, 60, x, 90, 'C')
    c.rect(16, 90, 58, 92, 'C')
    # hood + pale face
    part(c, [(22, 40 + b), (26, 20 + b), (38, 12 + b), (50, 20 + b), (50, 40 + b), (36, 46 + b)], 'BCDE')
    disc(c, 34, 30 + b, 8, 9, 'FGH')
    if face == 'hurt':
        eye(c, 31, 28 + b, face, r=3); eye(c, 39, 28 + b, face, r=2)
    else:
        for ex in (30, 38):
            c.rect(ex - 2, 27 + b, ex + 1, 29 + b, 'T'); c.set(ex - 2, 27 + b, 'W')
    if face == 'attack':
        c.poly([(30, 34 + b), (38, 34 + b), (36, 38 + b), (32, 38 + b)], 'Q')
    else:
        c.line(31, 35 + b, 37, 35 + b, 'H')
    # long frozen fingers on a keyboard (raised on attack, with a frost blast)
    c.rect(4, 64, 40, 70, 'Q'); c.rect(5, 64, 39, 66, 'W')
    for x in range(6, 40, 3):
        c.set(x, 64, 'Q')
    if face == 'attack':
        thick_line(c, 24, 52, 10, 40, 'B', 4); thick_line(c, 44, 52, 54, 36, 'B', 4)
        for k in range(6):
            y = 20 + k * 7
            for x in range(0, 12, 2):
                c.set(x + (k % 2), y + (x % 4 == 0), 'R')
        notes_fx(c, [(64, 18), (76, 10), (86, 22)], 'T')
    else:
        thick_line(c, 24, 52, 14, 62 - b, 'B', 4); thick_line(c, 44, 52, 30, 62 + b, 'B', 4)
        for x, y in ((12, 63 - b), (28, 63 + b)):
            for k in range(4):
                c.line(x + k * 2, y, x + k * 2, y + 2, 'G')
    return c


def pal_organist():
    return make_pal('organist', {'ABCDE': '#5a7aa8', 'FGH': '#e8f6ff', 'KL': '#9fd6ff'},
                    {'R': ['#e8f8ff'], 'T': ['#7ff0ff'], 'S': ['#c8a24a']})


# ======================================================================
# Starlight Arcade
def glitch_blocks(c, t, n, cols, area=(0, 0, 64, 64), seed=0):
    import random as _r
    r = _r.Random(seed * 7 + t)
    for _ in range(n):
        x, y = r.randrange(area[0], area[2] - 4), r.randrange(area[1], area[3] - 2)
        c.rect(x, y, x + r.randrange(2, 6), y + r.randrange(0, 2), r.choice(cols))


def glitch(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 1, 0)[t % 4]
    # legs
    for i, x0 in enumerate((20, 29, 39, 48)):
        d = -1 if i < 2 else 1
        thick_line(c, x0, 44, x0 + d * 4, 52, 'C', 2); c.line(x0 + d * 4, 53, x0 + d * 3, 58, 'D'); c.line(x0 + d * 4 + 1, 53, x0 + d * 3 + 1, 58, 'D')
    # shell
    part(c, [(14, 46), (18, 30 + b), (34, 24 + b), (50, 30 + b), (54, 46)], 'ABCD')
    c.line(34, 25 + b, 34, 46, 'D')
    # pixel squares on the shell
    for x, y in ((24, 32), (40, 30), (28, 40), (44, 38)):
        c.rect(x, y + b, x + 2, y + 2 + b, 'K')
    # head
    disc(c, 14, 40 + b, 7, 6, 'ABCD')
    for k in (0, 1):
        c.line(12 + k * 4, 34 + b, 8 + k * 6, 26 + b, 'D'); c.rect(7 + k * 6, 25 + b, 8 + k * 6, 26 + b, 'K')
    eye(c, 12, 40 + b, face, r=2, white='K')
    if face == 'attack':
        c.rect(6, 44 + b, 12, 46 + b, 'Q')
    # the glitch: corrupted slices shifted sideways
    if face != 'hurt':
        y0 = (t * 9) % 30 + 22
        for x in range(10, 54):
            px = c.get(x, y0)
            if px:
                c.set(x + 3, y0, px)
    glitch_blocks(c, t, 5 if face != 'attack' else 12, 'KPR', (2, 16, 62, 52), seed=1)
    return c


def pal_glitch():
    return make_pal('glitch', {'ABCDE': '#2ee6a6', 'K': '#fff27a'}, {'P': ['#ff5ec4'], 'R': ['#5ef0ff']})


def bitbat(face, t=0):
    c = Canvas(64, 64)
    flap = t % 2
    # deliberately chunky: 2x2 "big pixels"
    g = ['.........X......X.........',
         '........XX......XX........',
         '........XXXXXXXXXX........',
         'XX.....XXXXXXXXXXXX.....XX',
         'XXXX..XXXEEXXXXEEXXX..XXXX',
         'XXXXXXXXXEEXXXXEEXXXXXXXXX',
         '.XXXXXXXXXXXXXXXXXXXXXXXX.',
         '..XXXXXXXXXFXXFXXXXXXXXX..',
         '...XXX.XXXXXXXXXXXX.XXX...',
         '....X...XXXXXXXXXX...X....',
         '..........XXXXXX..........',
         '...........X..X...........']
    if flap:
        g = ['.........X......X.........',
             '........XX......XX........',
             '........XXXXXXXXXX........',
             '.......XXXXXXXXXXXX.......',
             '......XXXEEXXXXEEXXX......',
             '...XXXXXXEEXXXXEEXXXXXX...',
             '.XXXXXXXXXXXXXXXXXXXXXXXX.',
             'XXXXXXXXXXXFXXFXXXXXXXXXXX',
             'XXXX.XXXXXXXXXXXXXXXX.XXXX',
             'XX.X....XXXXXXXXXX....X.XX',
             'X.........XXXXXX.........X',
             '...........X..X...........']
    ox, oy = 6, 12
    for y, row in enumerate(g):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            col = {'X': 'B' if y < 6 else 'C', 'E': 'K', 'F': 'W'}[ch]
            if ch == 'X' and (x + y) % 7 == 0:
                col = 'A'
            if face == 'hurt' and ch == 'E':
                col = 'Q'
            c.rect(ox + x * 2, oy + y * 3, ox + x * 2 + 1, oy + y * 3 + 2, col)
    if face == 'attack':
        for k in range(4):
            c.rect(2, 20 + k * 6, 5, 21 + k * 6, 'K')
            c.rect(0, 23 + k * 6, 2, 24 + k * 6, 'P')
    glitch_blocks(c, t, 3, 'KP', (4, 10, 60, 50), seed=2)
    return c


def pal_bitbat():
    return make_pal('bitbat', {'ABCDE': '#a6ff4d', 'K': '#ff5ec4'}, {'P': ['#5ef0ff']})


def robo(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 0, 1)[t % 4]
    # treads
    c.rect(14, 54, 50, 60, 'Q'); c.rect(16, 55, 48, 59, 'K')
    for x in range(16 + (t % 2) * 2, 48, 4):
        c.rect(x, 56, x + 1, 58, 'Q')
    # rook body: tower with battlements
    part(c, [(18, 54), (20, 26 + b), (44, 26 + b), (46, 54)], 'ABCD', sm=0)
    for x in (18, 26, 34, 42):
        part(c, [(x, 26 + b), (x, 16 + b), (x + 5, 16 + b), (x + 5, 26 + b)], 'ABCD', sm=0)
    c.rect(18, 26 + b, 46, 27 + b, 'D')
    # visor screen face
    c.rect(22, 30 + b, 42, 42 + b, 'Q')
    if face == 'hurt':
        c.line(25, 34 + b, 29, 38 + b, 'P'); c.line(29, 34 + b, 25, 38 + b, 'P')
        c.line(35, 34 + b, 39, 38 + b, 'P'); c.line(39, 34 + b, 35, 38 + b, 'P')
    else:
        c.rect(25, 33 + b, 28, 36 + b, 'R'); c.rect(35, 33 + b, 38, 36 + b, 'R')
        if face == 'attack':
            c.line(24, 31 + b, 29, 33 + b, 'R'); c.line(34, 33 + b, 39, 31 + b, 'R')
            c.rect(27, 39 + b, 36, 40 + b, 'R')
        else:
            c.rect(29, 39 + b, 34, 39 + b, 'R')
    # bolts + panel lines
    for x, y in ((21, 46), (42, 46), (21, 50), (42, 50)):
        c.set(x, y, 'A')
    c.line(22, 44, 42, 44, 'C')
    # arms: a speaker cannon
    thick_line(c, 18, 36, 8, 42 - (6 if face == 'attack' else 0), 'B', 3)
    disc(c, 6, 42 - (6 if face == 'attack' else 0), 5, 5, 'KLM'); c.ellipse(6, 42 - (6 if face == 'attack' else 0), 2, 2, 'Q', under=False)
    if face == 'attack':
        for k in (1, 2, 3):
            for a in range(140, 221, 5):
                r = math.radians(a)
                px, py = int(6 + (5 + k * 4) * math.cos(r)), int(36 + (5 + k * 4) * math.sin(r))
                c.set(px, py, 'R')
    thick_line(c, 46, 36, 54, 44, 'B', 3); disc(c, 55, 46, 3, 3, 'KLM')
    # antenna
    c.line(32, 16 + b, 32, 8 + b, 'K'); c.rect(31, 6 + b, 33, 8 + b, 'P' if t % 2 else 'R')
    return c


def pal_robo():
    return make_pal('robo', {'ABCDE': '#9fb4c7', 'KLM': '#5a6a7a'}, {'P': ['#ff5ec4'], 'R': ['#5ef0ff']})


def mecha(face, t=0):
    S = 96
    c = Canvas(S, S)
    b = (0, 1, 2, 1)[t % 4]
    # legs
    for x in (32, 54):
        c.rect(x, 70, x + 8, 88, 'K'); c.rect(x + 6, 70, x + 8, 88, 'L'); c.rect(x - 2, 88, x + 10, 93, 'B')
        c.rect(x + 1, 76, x + 7, 78, 'C')
    # torso
    part(c, [(24, 72), (20, 44 + b), (30, 34 + b), (66, 34 + b), (76, 44 + b), (72, 72)], 'ABCD', sm=1)
    c.rect(36, 46 + b, 60, 64 + b, 'Q')                     # chest screen: an EQ
    for i, x in enumerate(range(38, 59, 4)):
        h = 4 + int(6 * abs(math.sin(i + t * .9)))
        c.rect(x, 62 + b - h, x + 2, 62 + b, 'RP'[i % 2] if face != 'hurt' else 'K')
    # shoulder pads
    disc(c, 22, 44 + b, 7, 6, 'TUV'); disc(c, 74, 44 + b, 7, 6, 'TUV')
    # head
    part(c, [(36, 34 + b), (34, 16 + b), (40, 10 + b), (56, 10 + b), (62, 16 + b), (60, 34 + b)], 'ABCD', sm=0)
    c.rect(38, 18 + b, 58, 26 + b, 'Q')
    if face == 'hurt':
        c.line(40, 20 + b, 46, 24 + b, 'P'); c.line(50, 24 + b, 56, 20 + b, 'P')
    else:
        c.rect(40, 20 + b, 56, 22 + b, 'R')
        c.rect(40 + (t * 4) % 14, 20 + b, 42 + (t * 4) % 14, 22 + b, 'W')      # scanning visor
    for x in (38, 58):
        c.line(x, 10 + b, x - 4 if x < 48 else x + 4, 2 + b, 'U'); c.rect(x - 5 if x < 48 else x + 3, 0 + b, x - 3 if x < 48 else x + 5, 2 + b, 'T')
    # arms holding a keytar
    if face == 'attack':
        thick_line(c, 22, 50, 10, 30, 'K', 5); thick_line(c, 74, 50, 86, 30, 'K', 5)
        part(c, [(2, 24), (40, 14), (44, 22), (6, 32)], 'TUV', sm=0)
        for x in range(8, 40, 3):
            c.line(x, 27 - (x - 8) // 4, x + 1, 25 - (x - 8) // 4, 'W')
        notes_fx(c, [(58, 6), (70, 14), (84, 6)], 'R')
        for k in range(5):
            c.rect(0, 40 + k * 7, 6, 41 + k * 7, 'RP'[k % 2])
    else:
        thick_line(c, 22, 50, 18, 66, 'K', 5); thick_line(c, 74, 50, 60, 68, 'K', 5)
        part(c, [(4, 70), (66, 62), (68, 70), (6, 78)], 'TUV', sm=0)
        for x in range(10, 60, 3):
            c.line(x, 72 - (x - 10) // 8, x + 1, 70 - (x - 10) // 8, 'W')
        c.rect(2, 66, 10, 74, 'U')
    return c


def pal_mecha():
    return make_pal('mecha', {'ABCDE': '#5fd3ff', 'KL': '#3a4a6a', 'TUV': '#ffe14d'},
                    {'P': ['#ff5ec4'], 'R': ['#7fff9a']})


# ======================================================================
# Noise King's Castle
def knight(face, t=0):
    c = Canvas(64, 64)
    b = (0, 0, 1, 1)[t % 4]
    # cape behind
    part(c, [(28, 22), (46, 22), (54, 58), (40, 54), (32, 60)], 'KLM', sm=1)
    # legs (armour)
    for x in (24, 34):
        c.rect(x, 46, x + 5, 58, 'B'); c.rect(x + 4, 46, x + 5, 58, 'C'); c.rect(x - 1, 58, x + 6, 60, 'D')
    # torso plate
    part(c, [(20, 48), (20, 30 + b), (28, 24 + b), (40, 24 + b), (46, 32 + b), (44, 48)], 'ABCD', sm=0)
    c.line(32, 26 + b, 32, 46, 'C'); c.rect(20, 44, 44, 46, 'D')
    # helmet with a visor slit glowing
    part(c, [(22, 22 + b), (22, 10 + b), (28, 4 + b), (36, 4 + b), (42, 10 + b), (42, 22 + b)], 'ABCD', sm=0)
    c.rect(24, 13 + b, 40, 15 + b, 'Q')
    if face == 'hurt':
        c.line(26, 14 + b, 30, 14 + b, 'W')
    else:
        c.rect(26, 13 + b, 29, 14 + b, 'P'); c.rect(33, 13 + b, 36, 14 + b, 'P')
    for y in range(17, 22, 2):
        c.line(26, y + b, 38, y + b, 'C')
    # plume
    part(c, [(32, 4 + b), (40, -2 + b), (50, 2 + b), (44, 8 + b)], 'KLM', sm=1)
    # shield (purple with a broken-note crest) and a spiky tuning-fork lance
    part(c, [(8, 30), (20, 28), (22, 40), (14, 50), (6, 40)], 'KLM', sm=0)
    c.line(12, 34, 12, 42, 'P'); c.rect(10, 42, 12, 43, 'P'); c.line(12, 34, 16, 36, 'P')
    if face == 'attack':
        thick_line(c, 44, 34, 2, 22, 'B', 2); c.line(44, 34, 2, 22, 'A')
        c.line(2, 22, 0, 18, 'P'); c.line(5, 21, 3, 17, 'P')
        for x, y in ((8, 12), (2, 30), (14, 8)):
            c.line(x, y, x + 3, y + 2, 'P'); c.line(x + 3, y + 2, x + 1, y + 4, 'P')
    else:
        thick_line(c, 48, 56, 48, 8 - b, 'B', 2); c.line(48, 56, 48, 8 - b, 'A')
        c.line(46, 8 - b, 46, 2 - b, 'P'); c.line(50, 8 - b, 50, 2 - b, 'P'); c.rect(46, 8 - b, 50, 9 - b, 'P')
    return c


def pal_knight():
    return make_pal('knight', {'ABCDE': '#6a6a8a', 'KLM': '#5a3a7a'}, {'P': ['#c9a0ff']})


def wyvern(face, t=0):
    c = Canvas(64, 64)
    flap = (0, 5, 9, 5)[t % 4]
    # big wings (membrane)
    part(c, [(30, 26), (44, 2 - flap // 2), (62, 6 - flap), (58, 20 - flap // 2), (50, 24), (54, 36), (40, 38)], 'KLM', sm=1)
    for k in range(3):
        c.line(32, 28, 46 + k * 6, 4 + k * 8 - flap // 2, 'B')
    # tail with a speaker-cone tip
    for k in range(14):
        x, y = 40 + k * 1.5, 44 + 6 * math.sin(k / 4.0 + t)
        c.rect(int(x), int(y), int(x) + 1, int(y) + 1, 'C')
    disc(c, 61, 46, 3, 3, 'PRS')
    # body
    part(c, [(18, 44), (22, 32), (34, 28), (44, 36), (44, 46), (30, 50)], 'ABCD')
    disc(c, 30, 42, 6, 5, 'FGH')
    # legs
    for x in (24, 36):
        c.line(x, 48, x - 2, 56, 'C'); c.line(x - 2, 56, x - 5, 56, 'D'); c.line(x - 2, 56, x, 57, 'D')
    # long neck + head
    part(c, [(22, 34), (16, 20), (20, 14), (26, 22), (30, 32)], 'ABCD', sm=1)
    part(c, [(2, 16), (8, 10), (20, 8), (26, 14), (20, 20), (6, 20)], 'ABCD')
    part(c, [(16, 9), (22, 0), (21, 10)], 'FGH', sm=0)
    eye(c, 14, 13, face, r=2, white='P')
    if face == 'attack':
        c.poly([(2, 17), (16, 17), (14, 22), (4, 22)], 'Q')
        for k in range(4):                             # feedback squeal rings
            for a in range(150, 211, 6):
                r = math.radians(a)
                c.set(int(6 + (6 + k * 4) * math.cos(r)), int(19 + (6 + k * 4) * math.sin(r)), 'P')
    elif face != 'hurt':
        c.line(3, 18, 14, 18, 'Q')
    return c


def pal_wyvern():
    return make_pal('wyvern', {'ABCDE': '#7a3a9a', 'FGH': '#e0b8f0', 'KLM': '#3a2a5a'},
                    {'PRS': ['#ff5ec4', '#c03a8a', '#6a1a4a']})


def specter(face, t=0):
    c = Canvas(64, 64)
    b = (0, 1, 2, 1)[t % 4]
    # wispy tail
    for k in range(5):
        disc(c, 34 + k * 4, 48 + b + k * 2 - (t % 2), 7 - k, 5 - k // 2, 'BCD' if k % 2 else 'ABCD')
    # hooded body
    part(c, [(14, 52 + b), (16, 30 + b), (22, 14 + b), (34, 10 + b), (44, 18 + b), (48, 36 + b), (44, 52 + b), (30, 46 + b)], 'ABCD')
    # face hole
    disc(c, 28, 26 + b, 8, 9, 'Q', bands=())
    if face == 'hurt':
        c.line(22, 24 + b, 26, 28 + b, 'P'); c.line(26, 24 + b, 22, 28 + b, 'P')
        c.line(30, 24 + b, 34, 28 + b, 'P'); c.line(34, 24 + b, 30, 28 + b, 'P')
    else:
        c.rect(23, 24 + b, 25, 26 + b, 'P'); c.rect(31, 24 + b, 33, 26 + b, 'P')
        if face == 'attack':
            c.ellipse(28, 31 + b, 3, 2, 'P', under=False)
    # ghostly arms
    thick_line(c, 18, 34 + b, 8, 40 + b - (8 if face == 'attack' else 0), 'B', 3)
    for k in range(3):
        c.line(8, 40 + b - (8 if face == 'attack' else 0), 3 + k * 2, 44 + b - (8 if face == 'attack' else 0) + k, 'A')
    # static noise flecks drifting
    for k in range(8):
        x, y = (k * 13 + t * 5) % 60 + 2, (k * 29 + t * 3) % 50 + 4
        if not c.filled(x, y):
            c.set(x, y, 'P' if k % 2 else 'A')
    if face == 'attack':
        for k in range(3):
            for a in range(150, 211, 5):
                r = math.radians(a)
                c.set(int(8 + (6 + k * 5) * math.cos(r)), int(32 + (6 + k * 5) * math.sin(r)), 'A')
    return c


def pal_specter():
    return make_pal('specter', {'ABCDE': '#8a7ab8'}, {'P': ['#ff5ec4']})


DRAWS = {
    'conductor': (conductor, pal_conductor, 96),
    'kappa': (kappa, pal_kappa, 64),
    'dragonfly': (dragonfly, pal_dragonfly, 64),
    'oni': (oni, pal_oni, 64),
    'kitsune': (kitsune, pal_kitsune, 96),
    'scatcat': (scatcat, pal_scatcat, 64),
    'pigeon': (pigeon, pal_pigeon, 64),
    'rat': (rat, pal_rat, 64),
    'owl': (owl, pal_owl, 96),
    'parrot': (parrot, pal_parrot, 64),
    'jelly': (jelly, pal_jelly, 64),
    'maracacrab': (maracacrab, pal_maracacrab, 64),
    'coraldragon': (coraldragon, pal_coraldragon, 96),
    'imp': (imp, pal_imp, 64),
    'snail': (snail, pal_snail, 64),
    'drake': (drake, pal_drake, 64),
    'titan': (titan, pal_titan, 96),
    'icicle': (icicle, pal_icicle, 64),
    'frostowl': (frostowl, pal_frostowl, 64),
    'gargoyle': (gargoyle, pal_gargoyle, 64),
    'organist': (organist, pal_organist, 96),
    'glitch': (glitch, pal_glitch, 64),
    'bitbat': (bitbat, pal_bitbat, 64),
    'robo': (robo, pal_robo, 64),
    'mecha': (mecha, pal_mecha, 96),
    'knight': (knight, pal_knight, 64),
    'wyvern': (wyvern, pal_wyvern, 64),
    'specter': (specter, pal_specter, 64),
}
FLYERS = {'dragonfly', 'pigeon', 'parrot', 'jelly', 'icicle', 'frostowl', 'bitbat', 'wyvern', 'specter'}
