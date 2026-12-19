"""Enemies, second pass: shaped silhouettes, form shading, coloured outlines."""
import math

from pixel import Palette, Canvas, Sheet, grid, hue_ramp, shape, smooth

S = 64


def ramp5(base, shift=16):
    return hue_ramp(base, 1, 3, shift)          # hl, base, shade, deep, line


def make_pal(name, mats, extra=None):
    """mats: {'ABCDE': '#hex', ...} each 5 letters (or 4) -> ramp."""
    cols, ramps = {}, {}
    for letters, base in mats.items():
        r = hue_ramp(base, 1, len(letters) - 2, 16)
        cols.update(dict(zip(letters, r)))
        ramps[letters] = letters
    cols.update({'W': '#ffffff', 'w': '#c9c3dd', 'Q': '#1a1020'})
    ramps['Ww'] = 'WwQ'
    if extra:
        for letters, hexes in extra.items():
            cols.update(dict(zip(letters, hexes)))
            ramps[letters] = letters
    return Palette(cols, ramps=ramps, name=name)


def part(c, pts=None, ramp='ABCD', ell=None, sm=2, **kw):
    m = shape(c.w, c.h, pts=pts, ellipse=ell, smooth_n=sm)
    c.form(m, ramp, **kw)
    return m


def eye(c, x, y, face, r=3, look=-1, lid='D', white='W', pupil='Q'):
    """Hand-drawn eye looking left; r=2..4."""
    if face == 'hurt':
        for i in range(-r + 1, r):
            c.set(x - 1 + abs(i), y + i, pupil)
        return
    c.ellipse(x, y, r, r - (1 if r > 2 else 0), white, under=False)
    pr = max(1, r - 2)
    px = x + look * (r - pr - 1) - (1 if r > 2 else 0)
    c.rect(px, y - pr + 1, px + pr, y + pr, pupil)
    c.set(px, y - pr + 1, white)                  # catchlight
    if face == 'attack':                          # angry lid slanting down to the front
        for i in range(-r, r + 1):
            yy = y - r + (r - i) // 2
            for k in range(yy - 1, min(y, yy + 1)):
                c.set(x + i, k, lid)


def thick_line(c, x0, y0, x1, y1, ch, w=2):
    for d in range(w):
        c.line(x0, y0 + d, x1, y1 + d, ch)
        c.line(x0 + d, y0, x1 + d, y1, ch)


# ======================================================================
# Static Slime
def static_slime(face, t=0):
    c = Canvas(S, S)
    sq = (0, 1, 2, 1)[t % 4]
    body = [(6, 58), (8, 46), (14, 34), (24, 24), (34, 16), (40, 8), (48, 6), (50, 10),
            (44, 14), (46, 22), (54, 32), (59, 44), (60, 58)]
    body = [(x, y + (sq * (58 - y) // 40)) for x, y in body]
    m = part(c, body, 'ABCD')
    # inner core (darker, gives the jelly depth)
    part(c, [(22, 52), (24, 40), (34, 34), (46, 40), (50, 52)], 'BCD', under=False)
    # puddle base
    part(c, [(2, 61), (4, 57), (20, 56), (44, 56), (62, 57), (62, 61)], 'BCDE', sm=1)
    # speculars
    for x, y in ((16, 36), (17, 35), (18, 34), (19, 33), (20, 33), (15, 38), (15, 39)):
        c.set(x, y + sq, 'W')
    c.set(24, 30 + sq, 'W'); c.set(25, 29 + sq, 'A')
    # static crackle at the tip
    sp = [(48, 6), (52, 2), (50, 0), (55, 1)] if t % 2 == 0 else [(48, 6), (53, 4), (51, 1), (56, 3)]
    for (a, b), (cc, d) in zip(sp, sp[1:]):
        c.line(a, b, cc, d, 'Y')
    if face == 'attack':
        for x, y in ((10, 30), (8, 40), (56, 26)):
            c.line(x, y, x - 3, y + 2, 'Y'); c.line(x - 3, y + 2, x - 1, y + 4, 'Y')
    ey = 40 + sq
    eye(c, 18, ey, face, r=4, lid='C')
    eye(c, 31, ey - 1, face, r=3, lid='C')
    # mouth
    my = 49 + sq
    if face == 'attack':
        c.poly([(12, my - 1), (34, my - 2), (30, my + 5), (16, my + 5)], 'Q')
        for x in range(14, 32, 3):
            c.set(x, my - 1, 'W'); c.set(x + 1, my, 'W')
        c.rect(19, my + 3, 26, my + 4, 'p')
    elif face == 'hurt':
        c.line(14, my + 1, 20, my - 1, 'Q'); c.line(20, my - 1, 28, my + 1, 'Q')
    else:
        c.line(15, my, 28, my, 'Q'); c.set(14, my - 1, 'Q'); c.set(29, my - 1, 'Q')
        c.set(22, my + 1, 'p'); c.set(23, my + 1, 'p')
    return c


def pal_slime():
    return make_pal('static_slime', {'ABCDE': '#7bd389'},
                    {'Yy': ['#fff27a', '#e0a12e'], 'p': ['#ff7aa2']})


# ======================================================================
# Buzz Beetle
def buzz_beetle(face, t=0):
    c = Canvas(S, S)
    # wings (translucent, behind)
    wa = (0, 6, 2, 8)[t % 4]
    for off, col in ((0, 'V'), (5, 'v')):
        c.poly(smooth([(34, 26), (58 - off, 6 + wa), (63 - off, 14 + wa), (46, 30)], 1), col)
    c.line(36, 26, 58, 9 + wa, 'W')
    # far legs (darker)
    for x in (30, 42, 52):
        thick_line(c, x, 46, x + 3, 54, 'H')
        c.rect(x + 3, 54, x + 4, 58, 'H')
    # shell (elytra) - big domed oval with a ridge
    part(c, [(24, 34), (30, 24), (44, 20), (58, 26), (61, 38), (54, 48), (36, 50), (24, 46)], 'ABCD')
    c.line(30, 30, 58, 36, 'D')                       # elytra seam
    c.line(31, 29, 57, 35, 'A')
    for x, y in ((38, 26), (39, 26), (40, 25), (46, 24), (47, 24)):
        c.set(x, y, 'W')                              # shell speculars
    # head + pronotum
    part(c, [(10, 40), (14, 32), (24, 28), (32, 32), (32, 46), (22, 50), (12, 48)], 'FGHI')
    # horn: long, curving up and forward
    horn = [(12, 36), (6, 28), (3, 18), (5, 10), (9, 8), (8, 14), (11, 22), (17, 29), (24, 31)]
    part(c, horn, 'FGHI', sm=1)
    c.poly([(5, 10), (1, 5), (4, 4), (9, 8)], 'F')     # forked tip
    c.poly([(9, 8), (12, 3), (13, 7)], 'G')
    # near legs (2px, jointed)
    for x in (16, 26, 38):
        thick_line(c, x, 48, x - 4, 54, 'G')
        thick_line(c, x - 4, 54, x - 3, 59, 'G')
        c.rect(x - 6, 59, x - 2, 60, 'H')
    # mandibles
    if face == 'attack':
        thick_line(c, 10, 44, 3, 41, 'G'); thick_line(c, 10, 47, 3, 50, 'G')
    else:
        thick_line(c, 11, 45, 6, 46, 'G'); thick_line(c, 11, 47, 7, 49, 'G')
    eye(c, 18, 38, face, r=3, lid='H', white='Y')
    return c


def pal_beetle():
    return make_pal('buzz_beetle', {'ABCDE': '#d4a373', 'FGHIJ': '#7a4a2c'},
                    {'Vv': ['#c9f6ff', '#86d6ee'], 'Y': ['#ffe9a0']})


# ======================================================================
# Grumble Toad
def grumble_toad(face, t=0):
    c = Canvas(S, S)
    puff = (0, 1, 2, 1)[t % 4]
    # back leg
    part(c, [(42, 56), (44, 44), (56, 42), (62, 52), (60, 60), (44, 60)], 'BCDE')
    # body
    part(c, [(8, 50), (10, 36), (18, 26), (34, 22), (50, 26), (58, 38), (56, 54), (40, 60), (16, 60)], 'ABCD')
    # throat pouch (inflates)
    part(c, [(10, 46), (16, 42 - puff), (30, 42 - puff), (34, 50), (28, 58 + puff), (14, 58 + puff), (8, 54)], 'FGH')
    # eye bumps
    for ex, ey, r in ((18, 24, 7), (34, 21, 6)):
        part(c, None, 'ABCD', ell=(ex, ey, r, r - 1), sm=0)
    # warts
    for x, y in ((42, 30), (48, 36), (38, 40), (52, 46), (44, 50)):
        c.set(x, y, 'A'); c.set(x + 1, y, 'B'); c.set(x, y + 1, 'C'); c.set(x + 1, y + 1, 'D')
    # front arm
    part(c, [(14, 54), (18, 48), (24, 52), (22, 61), (10, 61)], 'BCDE', sm=1)
    for x in (10, 14, 18):
        c.rect(x, 60, x + 2, 61, 'C')
    # grumpy heavy lids
    eye(c, 18, 25, face, r=4, lid='C')
    eye(c, 34, 22, face, r=3, lid='C')
    if face != 'hurt':
        c.line(13, 21, 23, 23, 'D'); c.line(13, 22, 23, 24, 'C')     # heavy lid line
        c.line(30, 19, 38, 21, 'D')
    # mouth: wide frown across the face
    if face == 'attack':
        c.poly([(6, 37), (31, 36), (29, 47), (12, 49), (7, 44)], 'Q')
        c.poly([(9, 39), (28, 38), (26, 45), (13, 46)], 'P')
        for x in range(1, 16):                     # tongue lash with a curl
            yy = 42 + int(2 * math.sin(x / 3.0))
            c.rect(x, yy, x, yy + 2, 'p')
        c.ellipse(2, 41, 2, 2, 'p', under=False); c.set(1, 40, 'W')
    else:
        pts = [(7, 39), (12, 37), (22, 36), (30, 37)]
        for (a, b), (cc, d) in zip(pts, pts[1:]):
            c.line(a, b, cc, d, 'Q')
        c.set(7, 40, 'Q')
    return c


def pal_toad():
    return make_pal('grumble_toad', {'ABCDE': '#90be6d', 'FGHI': '#f9c74f'},
                    {'pP': ['#ff7aa2', '#c23f6a']})


# ======================================================================
# Clatter Bat
def clatter_bat(face, t=0):
    c = Canvas(S, S)
    up = t % 2 == 0
    for sd in (-1, 1):
        wx, wy = 32 + sd * 9, 28
        if up:
            tips = [(32 + sd * 30, 6), (32 + sd * 31, 20), (32 + sd * 24, 32)]
        else:
            tips = [(32 + sd * 30, 40), (32 + sd * 28, 48), (32 + sd * 18, 50)]
        elbow = (32 + sd * 20, 14 if up else 34)
        mem = [(wx, wy - 2), elbow, tips[0]]
        for i in range(1, 3):                       # scalloped trailing edge
            ax, ay = tips[i - 1]; bx, by = tips[i]
            mem.append(((ax + bx) / 2 - sd * 2, (ay + by) / 2 + 3))
            mem.append((bx, by))
        mem.append((wx - sd * 2, 40))
        part(c, mem, 'FGHI', sm=1)
        thick_line(c, wx, wy - 2, elbow[0], elbow[1], 'C', 2)       # arm bone
        for tx, ty in tips:
            c.line(elbow[0], elbow[1], tx, ty, 'C')                 # finger bones
        c.set(elbow[0], elbow[1] - 1, 'A'); c.set(elbow[0] - sd, elbow[1] - 2, 'A')   # thumb claw
    # ears
    part(c, [(22, 26), (19, 10), (24, 14), (29, 22)], 'ABCD', sm=0)
    part(c, [(35, 22), (41, 9), (44, 16), (42, 26)], 'ABCD', sm=0)
    c.line(21, 14, 25, 22, 'p'); c.line(41, 14, 40, 21, 'p')
    # body
    part(c, [(21, 30), (26, 22), (38, 22), (44, 30), (42, 42), (32, 47), (22, 42)], 'ABCD')
    part(c, [(29, 40), (32, 38), (35, 40), (34, 45), (30, 45)], 'KLM', sm=1)   # chest tuft
    eye(c, 27, 30, face, r=3, lid='C')
    eye(c, 37, 30, face, r=3, lid='C')
    if face == 'attack':
        c.poly([(28, 35), (36, 35), (34, 40), (30, 40)], 'Q')
        c.set(29, 36, 'W'); c.set(35, 36, 'W'); c.set(30, 39, 'W'); c.set(34, 39, 'W')
    else:
        c.line(28, 36, 36, 36, 'Q'); c.set(29, 37, 'W'); c.set(35, 37, 'W')
    for x in (28, 35):                               # dangling feet
        c.rect(x, 47, x + 1, 49, 'C')
    return c


def pal_bat():
    return make_pal('clatter_bat', {'ABCDE': '#6c5ce7', 'FGHIJ': '#3f3a85', 'KLM': '#b9b0ff'},
                    {'p': ['#ff8fb8']})


# ======================================================================
# Mute Moth
def mute_moth(face, t=0):
    c = Canvas(S, S)
    open_ = t % 2 == 0
    for sd in (-1, 1):
        sp = 1.0 if open_ else 0.7
        def X(dx):
            return 32 + sd * int(dx * sp)
        fore = [(X(4), 30), (X(14), 12), (X(29), 4), (X(31), 12), (X(26), 26), (X(6), 36)]
        hind = [(X(4), 34), (X(22), 34), (X(24), 46), (X(14), 54), (X(6), 46)]
        part(c, hind, 'FGHI')
        part(c, fore, 'ABCD')
        # pattern band + eye spot
        c.line(X(9), 22, X(26), 10, 'H')
        c.line(X(9), 23, X(26), 11, 'H')
        cx, cy = X(19), 20
        c.ellipse(cx, cy, 3, 3, 'G', under=False)
        c.ellipse(cx, cy, 2, 2, 'K', under=False)
        c.set(cx, cy, 'Q'); c.set(cx - 1 if sd < 0 else cx, cy - 1, 'W')
        c.line(X(9), 44, X(20), 46, 'H')
    # body: fuzzy segmented
    part(c, [(28, 26), (32, 22), (36, 26), (36, 44), (32, 52), (28, 44)], 'KLM')
    for y in range(32, 50, 4):
        c.line(29, y, 35, y, 'M')
    # collar fluff
    part(c, [(25, 30), (28, 25), (36, 25), (39, 30), (36, 34), (28, 34)], 'WwK', sm=1)
    # feathery antennae
    for sd in (-1, 1):
        x0, y0 = 32 + sd * 2, 22
        x1, y1 = 32 + sd * 10, 8
        c.line(x0, y0, x1, y1, 'H')
        for k in range(3, 14, 3):
            xx = x0 + sd * k * 8 // 14
            yy = y0 - k
            c.set(xx + sd, yy, 'G'); c.set(xx + 2 * sd, yy + 1, 'G')
    # head with big dark compound eyes, stitched-shut mouth
    part(c, None, 'FGHI', ell=(32, 26, 6, 5), sm=0)
    if face == 'hurt':
        eye(c, 29, 26, face, r=2); eye(c, 36, 26, face, r=2)
    else:
        for ex in (28, 36):
            c.ellipse(ex, 25, 2, 2, 'Q', under=False)
            c.set(ex - 1, 24, 'W')
        if face == 'attack':
            c.line(26, 22, 30, 23, 'I'); c.line(34, 23, 38, 22, 'I')
    if face == 'attack':
        for x, y in ((12, 30), (8, 38), (16, 42), (6, 24), (14, 22)):   # hush dust
            c.set(x, y, 'W'); c.set(x + 1, y, 'K'); c.set(x, y + 1, 'K')
    c.line(29, 29, 35, 29, 'I')
    for x in (30, 32, 34):
        c.set(x, 28, 'w'); c.set(x, 30, 'w')
    return c


def pal_moth():
    return make_pal('mute_moth', {'ABCDE': '#c8b6ff', 'FGHI': '#9a7fd6', 'KLM': '#f1e6ff'})


# ======================================================================
# Rattle Wolf
def rattle_wolf(face, t=0):
    c = Canvas(S, S)
    br = (0, 1, 0, -1)[t % 4]
    # bushy tail raised behind, ending in a rattle of bone beads
    tail = [(48, 30), (52, 22), (55, 16), (58, 12), (61, 14), (60, 18), (63, 20), (60, 26),
            (62, 30), (57, 34), (56, 40), (50, 38)]
    part(c, tail, 'ABCD', sm=0)
    for i, (x, y) in enumerate(((58, 9), (59, 5), (60, 1))):
        part(c, None, 'KLM', ell=(x, y + 1 + br, 2, 2), sm=0)
    # far legs
    part(c, [(44, 40), (50, 46), (52, 56), (51, 60), (46, 60), (47, 54), (42, 46)], 'CDE', sm=1)
    part(c, [(20, 42), (22, 52), (21, 60), (17, 60), (17, 52), (16, 44)], 'CDE', sm=1)
    # body
    body = [(16, 30), (24, 22), (34, 21 + br), (46, 23), (55, 30), (54, 40), (46, 44), (34, 41), (26, 45), (16, 42)]
    part(c, body, 'ABCD')
    part(c, [(28, 22), (40, 22 + br), (50, 26), (44, 29), (32, 27)], 'FGH', sm=1)   # dark saddle
    # near legs (thick, with paws)
    part(c, [(47, 37), (55, 45), (56, 55), (59, 59), (59, 61), (51, 61), (51, 56), (45, 46)], 'ABCD', sm=1)
    part(c, [(24, 40), (28, 50), (28, 58), (31, 60), (31, 61), (22, 61), (22, 50), (19, 42)], 'ABCD', sm=1)
    for x in (24, 53):
        c.line(x + 1, 60, x + 1, 61, 'D'); c.line(x + 3, 60, x + 3, 61, 'D')       # toes
    # shaggy mane: jagged fur around the neck
    mane = [(12, 20), (15, 14), (18, 17), (21, 11), (24, 17), (28, 14), (29, 21), (33, 22),
            (30, 28), (33, 33), (28, 35), (29, 41), (24, 39), (22, 45), (18, 40), (13, 43), (14, 36), (10, 32)]
    part(c, mane, 'KLMN', sm=0)
    # head: big skull, long snout, heavy jaw
    jaw = 4 if face == 'attack' else 0
    part(c, [(6, 22), (10, 15), (18, 13), (24, 18), (24, 26), (18, 31), (9, 30)], 'ABCD', sm=1)
    part(c, [(9, 21), (2, 22), (0, 25), (1, 28), (10, 29)], 'ABCD', sm=0)           # snout
    c.line(2, 22, 9, 21, 'A')
    part(c, [(10, 29), (2, 28 + jaw), (3, 31 + jaw), (12, 32)], 'BCD', sm=0)        # jaw
    if jaw:
        c.poly([(10, 28), (2, 27), (3, 28 + jaw), (11, 30)], 'Q')
        c.poly([(9, 29), (4, 29), (5, 28 + jaw), (9, 30)], 'p')
        for x in (3, 6, 9):
            c.set(x, 27, 'W'); c.set(x + 1, 28 + jaw, 'W')
    c.rect(0, 23, 1, 24, 'Q')                                                     # nose
    c.set(1, 23, 'w')
    # ears, laid back and pointed
    part(c, [(12, 16), (15, 4), (20, 13)], 'ABCD', sm=0)
    part(c, [(17, 15), (23, 5), (24, 16)], 'BCD', sm=0)
    c.line(15, 8, 16, 13, 'G')
    eye(c, 11, 20, face, r=2, lid='D', white='Y')
    if face != 'hurt':
        c.line(8, 16, 14, 18, 'E'); c.line(8, 17, 13, 19, 'D')                     # brow ridge
    return c


def pal_wolf():
    return make_pal('rattle_wolf', {'ABCDE': '#8d99ae', 'FGH': '#3a3d5c', 'KLMN': '#d9dde8'},
                    {'Y': ['#ffd84a'], 'p': ['#d9506e']})

# ======================================================================
# Crackle Crab: fiddler crab with one huge crackling claw
def crackle_crab(face, t=0):
    c = Canvas(S, S)
    snap = face == 'attack'
    # far legs
    for i, x in enumerate((40, 46, 52)):
        part(c, [(x, 46), (x + 6, 50), (x + 8, 58), (x + 6, 59), (x + 3, 52), (x - 1, 49)], 'CDE', sm=0)
    # small claw (back)
    part(c, [(48, 36), (56, 30), (60, 34), (56, 40)], 'BCD', sm=1)
    # shell
    part(c, [(16, 44), (20, 34), (32, 28), (46, 30), (54, 38), (52, 50), (34, 54), (20, 52)], 'ABCD')
    for x0 in (26, 34, 42):                                    # ridges
        c.line(x0, 33, x0 + 3, 31, 'A'); c.line(x0, 34, x0 + 3, 32, 'C')
    # near legs
    for x in (22, 28, 34):
        part(c, [(x, 48), (x - 6, 52), (x - 9, 59), (x - 6, 60), (x - 3, 55), (x + 2, 52)], 'BCD', sm=0)
    # eye stalks
    for ex, h in ((26, 14), (34, 12)):
        c.rect(ex, h + 4, ex + 1, 31, 'C'); c.line(ex, h + 4, ex, 31, 'B')
        part(c, None, 'ABCD', ell=(ex, h + 1, 3, 3), sm=0)
        eye(c, ex, h + 1, face, r=2, lid='D')
    # the big claw: arm, palm, fixed upper finger and a hinged lower finger
    ax = -3 if snap else 0
    part(c, [(22, 40), (14, 38), (12, 32), (16, 30), (20, 34), (26, 36)], 'BCD', sm=0)       # arm
    part(c, [(12 + ax, 20), (20 + ax, 18), (24 + ax, 26), (20 + ax, 34), (12 + ax, 34), (10 + ax, 26)], 'ABCD', sm=1)  # palm
    part(c, [(12 + ax, 21), (6 + ax, 18), (1 + ax, 19), (0 + ax, 22), (4 + ax, 24), (12 + ax, 27)], 'ABCD', sm=0)      # upper finger
    drop = 6 if snap else 0
    part(c, [(12 + ax, 28), (4 + ax, 28 + drop // 2), (1 + ax, 31 + drop), (5 + ax, 33 + drop), (12 + ax, 33)], 'BCD', sm=0)  # lower finger
    for x in range(3 + ax, 11 + ax, 3):                          # teeth
        c.set(x, 24, 'W'); c.set(x + 1, 28 + drop // 2 + (1 if snap else 0), 'W')
    # electric crackle around the claw
    if snap or t % 2:
        for pts in ([(2, 14), (5, 11), (3, 8), (6, 5)], [(20, 14), (23, 12), (22, 9)]):
            pts = [(x + ax, y) for x, y in pts]
            for (a, b), (cc, d) in zip(pts, pts[1:]):
                c.line(a, b, cc, d, 'Y')
    # mouth
    if snap:
        c.rect(28, 46, 33, 48, 'Q'); c.set(29, 46, 'W'); c.set(32, 46, 'W')
    else:
        c.line(28, 47, 33, 47, 'Q')
    return c


def pal_crab():
    return make_pal('crackle_crab', {'ABCDE': '#e76f51', 'FGH': '#f4a261'},
                    {'Yy': ['#fff27a', '#e0a12e']})


# ======================================================================
# Echo Golem: faceted rock giant with glowing runes
def echo_golem(face, t=0):
    c = Canvas(S, S)
    slam = face == 'attack'
    glow = 'K' if face != 'hurt' else 'D'
    br = (0, 1, 0, 1)[t % 4]
    # back arm + fist
    part(c, [(46, 22), (56, 24), (58, 38), (54, 44), (48, 36)], 'BCD', sm=0)
    part(c, [(48, 42), (58, 40), (62, 50), (56, 56), (48, 52)], 'BCD', sm=0)
    # legs
    part(c, [(18, 46), (28, 46), (30, 60), (16, 60)], 'BCD', sm=0)
    part(c, [(36, 46), (46, 46), (48, 60), (36, 60)], 'BCD', sm=0)
    # torso: angular facets
    part(c, [(14, 26), (24, 18 + br), (44, 18 + br), (52, 28), (48, 46), (30, 50), (16, 44)], 'ABCD', sm=0)
    part(c, [(22, 22 + br), (34, 20 + br), (32, 30), (22, 32)], 'ABC', sm=0)      # chest plate facet
    # crystal growths on shoulders
    for x, y in ((18, 20), (46, 18)):
        part(c, [(x - 3, y + 4), (x - 1, y - 6), (x + 2, y - 8), (x + 4, y + 4)], 'KLM', sm=0)
    # head sunk between shoulders
    part(c, [(24, 14 + br), (28, 6 + br), (38, 6 + br), (42, 14 + br), (38, 20 + br), (28, 20 + br)], 'FGHI', sm=0)
    c.rect(27, 12 + br, 37, 13 + br, 'Q')
    c.rect(28, 12 + br, 30, 12 + br, glow); c.rect(34, 12 + br, 36, 12 + br, glow)
    if slam:
        c.line(26, 10 + br, 31, 11 + br, 'I'); c.line(33, 11 + br, 38, 10 + br, 'I')
    # rune cracks
    for pts in ([(30, 34), (34, 38), (32, 42), (36, 46)], [(20, 34), (24, 36), (22, 40)], [(42, 30), (44, 34)]):
        for (a, b), (cc, d) in zip(pts, pts[1:]):
            c.line(a, b + br, cc, d + br, glow)
    # echo rings from the chest
    if slam or t % 2:
        for r in (4, 7):
            for a in range(150, 211, 12):
                rad = math.radians(a)
                c.set(int(14 + r * math.cos(rad)), int(34 + r * math.sin(rad)), 'L')
    # front arm + big fist (raised for the slam)
    if slam:
        part(c, [(16, 24), (10, 12), (14, 8), (22, 20)], 'ABCD', sm=0)
        part(c, [(2, 2), (14, 0), (18, 8), (14, 14), (4, 14), (0, 8)], 'ABCD', sm=0)
    else:
        part(c, [(16, 26), (8, 32), (8, 42), (14, 44), (18, 34)], 'ABCD', sm=0)
        part(c, [(2, 42), (14, 40), (18, 48), (14, 56), (4, 56), (0, 50)], 'ABCD', sm=0)
        c.line(4, 48, 12, 47, 'D'); c.line(4, 52, 12, 51, 'D')               # knuckles
    return c


def pal_golem():
    return make_pal('echo_golem', {'ABCDE': '#8a9099', 'FGHI': '#b7bec8', 'KLM': '#7ff0ff'})


# ======================================================================
# Feedback Wyrm: amp-finned serpent dragon
def feedback_wyrm(face, t=0):
    c = Canvas(S, S)
    sw = (0, 1, 0, -1)[t % 4]
    atk = face == 'attack'
    # coiled tail at the back
    part(c, [(40, 56), (50, 48), (60, 50), (62, 58), (56, 62), (44, 62)], 'BCDE', sm=2)
    part(c, [(54, 52), (60, 54), (58, 58), (52, 58)], 'CDE', sm=1)
    # body: thick S-curve built as one smooth polygon
    hx = -4 if atk else 0
    spine = [(44, 58), (34, 54), (26, 46 + sw), (26, 36 + sw), (30, 28), (28, 20), (22 + hx, 16)]
    left = [(x - w, y) for (x, y), w in zip(spine, (6, 7, 7, 7, 6, 5, 4))]
    right = [(x + w, y) for (x, y), w in zip(spine, (6, 7, 7, 7, 6, 5, 4))]
    body = left + right[::-1]
    part(c, body, 'ABCD', sm=2)
    # belly plates down the front edge
    for (x, y), w in zip(spine[1:6], (7, 7, 7, 6, 5)):
        c.rect(x - w + 1, y - 1, x - w + 3, y + 1, 'F'); c.line(x - w + 1, y + 2, x - w + 3, y + 2, 'H')
    # dorsal fins like little speaker cones
    for (x, y), w in zip(spine[1:5], (7, 7, 7, 6)):
        part(c, [(x + w - 1, y - 3), (x + w + 6, y - 6), (x + w + 4, y + 2)], 'FGH', sm=0)
    # head
    ox = 22 + hx
    part(c, [(ox - 2, 10), (ox + 6, 6), (ox + 12, 10), (ox + 12, 18), (ox + 4, 22), (ox - 4, 18)], 'ABCD', sm=1)
    part(c, [(ox + 6, 8), (ox + 14, 0), (ox + 12, 8)], 'FGH', sm=0)                # horn
    jaw = 5 if atk else 1
    part(c, [(ox - 2, 12), (ox - 12, 13), (ox - 12, 16), (ox, 17)], 'ABCD', sm=0)  # snout
    part(c, [(ox, 18), (ox - 11, 17 + jaw), (ox - 10, 19 + jaw), (ox + 3, 21)], 'BCD', sm=0)
    if atk:
        c.poly([(ox - 1, 17), (ox - 11, 16), (ox - 10, 17 + jaw), (ox, 19)], 'Q')
        for x in range(ox - 10, ox, 3):
            c.set(x, 16, 'W'); c.set(x + 1, 17 + jaw, 'W')
        for r in (5, 9, 13):                                                     # feedback rings
            for a in range(140, 221, 10):
                rad = math.radians(a)
                c.set(int(ox - 12 + r * math.cos(rad)), int(17 + r * math.sin(rad)), 'Y')
    c.set(ox - 11, 13, 'Q')
    eye(c, ox + 2, 11, face, r=2, lid='D', white='Y')
    return c


def pal_wyrm():
    return make_pal('feedback_wyrm', {'ABCDE': '#2a9d8f', 'FGHI': '#e9c46a'},
                    {'Y': ['#fff27a']})


# ======================================================================
# The Noise King: 128x128 armoured tyrant with speaker pauldrons
K = 128


def noise_king(face, t=0):
    c = Canvas(K, K)
    atk = face == 'attack'
    br = (0, 1, 2, 1)[t % 4]
    eye_c = 'P' if face != 'hurt' else 'G'
    # cape (behind), wide and tattered
    cape = [(64, 30), (100, 50), (118, 96), (124, 124), (110, 120), (100, 126), (88, 120), (76, 126),
            (64, 120), (52, 126), (40, 120), (28, 126), (18, 120), (6, 124), (12, 96), (28, 50)]
    part(c, cape, 'FGHI', sm=0)
    # legs / armored boots
    part(c, [(44, 92), (60, 92), (60, 124), (40, 124), (42, 110)], 'ABCD', sm=0)
    part(c, [(68, 92), (84, 92), (88, 124), (68, 124)], 'BCD', sm=0)
    # body armour
    part(c, [(38, 50 + br), (64, 44 + br), (90, 50 + br), (92, 80), (84, 98), (44, 98), (36, 80)], 'ABCD', sm=1)
    # speaker grille in the chest (pulses)
    cx, cy = 64, 72 + br
    part(c, None, 'GHI', ell=(cx, cy, 13, 12), sm=0)
    c.ellipse(cx, cy, 9, 8, 'Q', under=False)
    ring = (3, 5, 7)[t % 3] if not atk else 8
    c.ellipse(cx, cy, ring, ring - 1, 'P', under=False)
    c.ellipse(cx, cy, max(1, ring - 2), max(1, ring - 3), 'Q', under=False)
    c.ellipse(cx, cy, 2, 2, 'p', under=False)
    # belt
    c.rect(42, 92, 86, 96, 'J'); c.rect(60, 91, 68, 97, 'K')
    # speaker pauldrons
    for px, sd in ((34, -1), (94, 1)):
        part(c, None, 'ABCD', ell=(px, 50 + br, 14, 12), sm=0)
        c.ellipse(px, 50 + br, 9, 8, 'D', under=False)
        c.ellipse(px, 50 + br, 6, 5, 'Q', under=False)
        c.ellipse(px, 50 + br, 2, 2, 'P', under=False)
        for k in range(4):                                                         # rivets
            a = math.radians(45 + 90 * k)
            c.set(int(px + 12 * math.cos(a)), int(50 + br + 10 * math.sin(a)), 'K')
    # head: dark helm with glowing eyes
    hy = 22 + br
    part(c, [(50, hy + 4), (56, hy - 6), (72, hy - 6), (78, hy + 4), (76, hy + 22), (64, hy + 28), (52, hy + 22)], 'ABCD', sm=1)
    c.poly([(54, hy + 6), (74, hy + 6), (72, hy + 20), (64, hy + 24), (56, hy + 20)], 'Q')
    if face == 'hurt':
        c.line(56, hy + 9, 61, hy + 13, eye_c); c.line(56, hy + 13, 61, hy + 9, eye_c)
        c.line(67, hy + 9, 72, hy + 13, eye_c); c.line(67, hy + 13, 72, hy + 9, eye_c)
    else:
        for ex in (58, 70):
            c.poly([(ex - 3, hy + 10), (ex + 3, hy + 9 if ex < 64 else hy + 11), (ex + 2, hy + 13), (ex - 2, hy + 13)], eye_c)
            c.set(ex - 1, hy + 11, 'W')
    # mouth grille
    for x in range(58, 71, 3):
        h = 3 if atk else (1, 2, 3, 2, 1)[(x // 3 + t) % 5]
        c.rect(x, hy + 20 - h, x + 1, hy + 20, 'p')
    # crown of jagged tuning-fork spikes
    crown = [(50, hy - 4), (50, hy - 16), (54, hy - 10), (57, hy - 24), (61, hy - 12), (64, hy - 30),
             (67, hy - 12), (71, hy - 24), (74, hy - 10), (78, hy - 16), (78, hy - 4)]
    part(c, crown, 'KLMN', sm=0)
    c.rect(50, hy - 6, 78, hy - 3, 'L'); c.line(50, hy - 3, 78, hy - 3, 'N')
    for x in (55, 64, 73):
        c.rect(x - 1, hy - 6, x + 1, hy - 4, 'P')
    # arms: back fist, front arm with megaphone sceptre
    part(c, [(92, 58), (104, 64), (106, 84), (98, 88), (94, 70)], 'BCD', sm=0)
    part(c, [(96, 86), (108, 84), (110, 96), (100, 98)], 'BCD', sm=0)
    if atk:
        part(c, [(36, 58), (24, 44), (20, 30), (28, 30), (32, 42), (42, 56)], 'ABCD', sm=0)
        sx, sy = 18, 14
    else:
        part(c, [(36, 58), (22, 66), (18, 80), (26, 82), (30, 70), (42, 64)], 'ABCD', sm=0)
        sx, sy = 14, 50
    c.rect(sx + 4, sy + 14, sx + 6, sy + 70, 'L')                                   # sceptre staff
    c.line(sx + 4, sy + 14, sx + 4, sy + 70, 'K')
    part(c, [(sx - 8, sy - 4), (sx + 18, sy - 4), (sx + 9, sy + 14), (sx + 1, sy + 14)], 'KLMN', sm=0)   # megaphone
    c.ellipse(sx + 5, sy - 4, 13, 3, 'Q', under=False)
    part(c, None, 'ABCD', ell=(sx + 5, sy + 26 if not atk else sy + 22, 6, 5), sm=0)   # hand
    if atk:
        for r in (16, 24, 32, 40):                                                   # noise blast
            for a in range(190, 260, 6):
                rad = math.radians(a)
                x = int(sx + 5 + r * math.cos(rad) * 0.5); y = int(sy - 4 + r * math.sin(rad) * 0.25)
                c.set(x, y, 'P'); c.set(x, y + 1, 'p')
    return c


def pal_king():
    return make_pal('noise_king', {'ABCDE': '#5b2a63', 'FGHIJ': '#3a1238', 'KLMN': '#ffd24a'},
                    {'Pp': ['#ff3b8f', '#ffd1e6']})


DRAWS = {
    'static_slime': (static_slime, pal_slime),
    'buzz_beetle': (buzz_beetle, pal_beetle),
    'grumble_toad': (grumble_toad, pal_toad),
    'clatter_bat': (clatter_bat, pal_bat),
    'mute_moth': (mute_moth, pal_moth),
    'rattle_wolf': (rattle_wolf, pal_wolf),
    'crackle_crab': (crackle_crab, pal_crab),
    'echo_golem': (echo_golem, pal_golem),
    'feedback_wyrm': (feedback_wyrm, pal_wyrm),
    'noise_king': (noise_king, pal_king),
}
