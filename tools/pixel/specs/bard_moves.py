"""Walk, kneel, bow and play_front for both bards, at battle size (48x48,
feet on row 45 like the battle sprite). M is the bard_battle module with the
parts of one bard loaded into it; girl=True uses her legs, hair and hands.

bard_battle.sheet() calls add(); specs/heroes.py rebuilds the sheets and the manifest.
"""
from pixel import Canvas, grid

# ------------------------------------------------------------------ parts
# near arm, swinging. (grid, column of the shoulder)
ARM = {
    'fwd': (grid('''
        .OTTO......
        OTTTtO.....
        .OTTttO....
        ..OTtttOO..
        ...OwwkkLL.
        ....OOwLLLS
        ......O.SS.
    '''), 2),
    'mid': (grid('''
        .OTTO.
        OTTTtO
        OTTttO
        OTTttO
        OTtttO
        OwwwwO
        .LLLO.
        .LLSO.
        ..OO..
    '''), 2),
    'back': (grid('''
        ....OTTO
        ...OTTTtO
        ..OTTttO.
        .OTTttO..
        OTtttO...
        OwwOO....
        LLLO.....
        .SS......
    '''), 6),
}
FAR = {'T': 't', 't': 'k', 'L': 'S'}              # the far arm sits in shade
ARM_CHEST = grid('''
    OTTO......
    OTTTtO....
    OTTtttOOO.
    .OTttttkLLL
    ..OOkkkkLLS
    ....OOOOO..
''')
ARM_KNEE = grid('''
    OTTO....
    OTTTtO..
    .OTTttO.
    ..OTtttO
    ...OkkkO
    ....LLLL
    ....LLSS
''')

# boots / shoes: (grid, column of the ankle). The last row is the sole.
BOOT = {
    'flat': (grid('''
        HHH...
        HHH...
        HHHHH.
        hhhhhh
    '''), 1),
    'heel': (grid('''
        HHH..h
        HHHHHh
        HHHHh.
        hhh...
    '''), 1),
    'toe': (grid('''
        HHH..
        HHHH.
        .hHHH
        ..hhh
    '''), 1),
    'lift': (grid('''
        .HHH.
        HHHH.
        HHhh.
        hh...
    '''), 1),
}
SHOE = {
    'flat': (grid('''
        HHHh.
        hhhhh
    '''), 1),
    'heel': (grid('''
        HHHhh
        hhh..
    '''), 1),
    'toe': (grid('''
        hHH..
        .hhhh
    '''), 1),
    'lift': (grid('''
        HH..
        hhh.
    '''), 1),
}

# one leg: hip x, ankle x, ankle row, shoe
F = {  # contact (near leg leads), down, passing
    'contact': ((24, 30, 42, 'heel'), (21, 14, 42, 'toe')),
    'down':    ((23, 27, 42, 'flat'), (21, 14, 40, 'lift')),
    'pass':    ((22, 22, 42, 'flat'), (22, 22, 40, 'lift')),
}
CYCLE = [  # (near leg, far leg, upper body bob, near arm, far arm, follow-through)
    (F['contact'][0], F['contact'][1], 0, 'back', 'fwd', 0),
    (F['down'][0], F['down'][1], 1, 'back', 'fwd', -1),
    (F['pass'][0], (22, 24, 39, 'lift'), -1, 'mid', 'mid', 0),
    (F['contact'][1][:1] + (15, 42, 'toe'), (24, 29, 42, 'heel'), 0, 'fwd', 'back', 0),
    ((21, 15, 40, 'lift'), F['down'][0], 1, 'fwd', 'back', -1),
    ((22, 24, 39, 'lift'), F['pass'][0], -1, 'mid', 'mid', 0),
]


def limb(c, x0, y0, x1, y1, w, ch, edge=None):
    """A thick straight leg from (x0, y0) down to (x1, y1), w pixels wide."""
    n = max(1, abs(y1 - y0))
    for i in range(n + 1):
        x = round(x0 + (x1 - x0) * i / n)
        y = y0 + (1 if y1 >= y0 else -1) * i
        for k in range(w):
            c.set(x - w // 2 + 1 + k, y, edge if edge and k == w - 1 else ch)


def leg(M, c, spec, far, girl):
    hx, ax, ay, kind = spec
    boot, col = (SHOE if girl else BOOT)[kind]
    if far and girl:
        boot = [r.replace('H', 'h') for r in boot]
    top = 36 if not girl else 38
    if girl:
        sock = 2
        limb(c, hx, top, ax, ay + 1 if ay < 42 else 43, sock, 'w' if far else 'W')
        by = ay + 2 if ay >= 42 else ay + 1
    else:
        limb(c, hx, top, ax, ay, 3, 'k' if far else 't', None if far else 'k')
        by = ay
    layer = Canvas(c.w, c.h)
    layer.stamp(boot, ax - col, by)
    if far and not girl:
        layer.replace('H', 'h')
    layer.outline('O')
    for x, y in layer.mask():                 # outline only over the other leg
        ch = layer.get(x, y)
        if ch != 'O' or c.filled(x, y):
            c.set(x, y, ch)


SLUNG = grid('''
    ..CC..........
    .CCPG.........
    .PPPPG........
    PWWPPPG.......
    PKKWWPPG......
    .PWWWWPPG.....
    ..PWKKWPPG....
    ...PWWWWPPG...
    ....PWKKWPPG..
    .....PWWWWPPG.
    ......PWKKWPPG
    .......PWWWWPP
    ........PPPPPP
    .........PPPP.
''')


def slung(M, c, dx, dy, girl):
    """The keyboard-lyre carried on the back: a slanted row of keys that shows
    over the shoulder."""
    k = Canvas(c.w, c.h)
    k.stamp(SLUNG, 7 + dx, 21 + dy)
    k.outline('O')
    c.stamp(k, 0, 0)


def strap(c, x, dy):
    """from the far shoulder to the near hip"""
    for i in range(8):
        px, py = x + 17 + i, 24 + dy + i
        if c.get(px, py) in ('T', 't', 'k', 'G', 'g'):
            c.set(px, py, 'h')
            if c.get(px + 1, py) in ('T', 't', 'k'):
                c.set(px + 1, py, 'H')


def torso(M, c, dx, dy, lean=0, drop=()):
    """The battle torso with its shading; lean shears the top forward, drop removes rows."""
    g = [r for i, r in enumerate(M.TORSO) if i not in drop]
    t = Canvas(c.w, c.h)
    n = len(g)
    for i, row in enumerate(g):
        t.stamp([row], 15 + dx + round(lean * (n - 1 - i) / (n - 1)), 22 + dy + i)
    pts = {p for p in t.mask() if t.get(*p) in ('T', 't', 'k')}
    t.form(pts, 'TTtk', bands=(0.72, 0.5, 0.25), roundness=0.3)
    c.stamp(t, 0, 0)


def head(M, c, x, y, eyes='open', mouth='smile', sway=0, girl=False):
    """The battle head; sway lets the feather or the long hair trail behind."""
    g = [list(r) for r in M.head(eyes, mouth)]
    h = Canvas(c.w, c.h)
    h.stamp([''.join(r) for r in g], x, y)
    if sway:
        if girl:
            h = h.shifted(sway, 0, region=(x, y + 17, x + 5, y + 23))
        else:
            h = h.shifted(sway, 0, region=(x, y, x + 8, y + 2))
    cap = {p for p in h.mask() if y + 3 <= p[1] < y + 10 and h.get(*p) in ('R', 'r')}
    if not girl:
        h.form(cap, 'RRr', bands=(0.6, 0.3), roundness=0.2, rim=False)
    c.stamp(h, 0, 0)


def near_arm(c, pose, sx, sy, far=False):
    g, col = ARM[pose]
    if far:
        g = [''.join(FAR.get(ch, ch) for ch in r) for r in g]
    c.stamp(g, sx - col, sy)


def finish(M, c):
    for a, z in M.FOLD.items():
        c.replace(a, z)
    c.selout(M.PAL)
    return c


# ------------------------------------------------------------------ walk
def walk_frame(M, i, girl):
    near, far, dy, arm_n, arm_f, sway = CYCLE[i]
    c = Canvas(48, 48)
    slung(M, c, 0, dy + (1 if i in (1, 4) else 0), girl)
    near_arm(c, arm_f, {'fwd': 29, 'mid': 24, 'back': 19}[arm_f], 25 + dy, far=True)
    leg(M, c, far, True, girl)
    leg(M, c, near, False, girl)
    torso(M, c, 0, dy)
    if girl:                                   # the skirt hem swings with the step
        c.stamp(M.LEGS[:2], 15 - (i in (1, 4)), 37 + dy)
    strap(c, 0, dy)
    head(M, c, 13 + (1 if i in (1, 4) else 0), 1 + dy, sway=sway, girl=girl)
    near_arm(c, arm_n, {'fwd': 23, 'mid': 22, 'back': 21}[arm_n], 25 + dy)
    return finish(M, c)


# ------------------------------------------------------------------ kneel
def kneel_frame(M, i, girl):
    dy, lean, eyes, hdy = [(3, 1, 'open', 0), (6, 2, 'blink', 1), (6, 3, 'blink', 3)][i]
    c = Canvas(48, 48)
    slung(M, c, -1, dy - 1, girl)
    near_arm(c, 'mid', 30, 25 + dy, far=True)
    cloth, far_cloth = ('W', 'w') if girl else ('t', 'k')
    w = 2 if girl else 3
    boot = (SHOE if girl else BOOT)
    by = 44 if girl else 42
    if i == 0:                                  # going down: both knees bent
        leg(M, c, (22, 16, 42, 'toe'), True, girl)
        leg(M, c, (24, 28, 42, 'flat'), False, girl)
    else:
        limb(c, 20, 39, 19, 43, w, far_cloth)            # back thigh down to the knee
        for k in range(w):                               # shin lying back along the ground
            c.line(12, 45 - k, 19, 45 - k, far_cloth)
        c.stamp([r.replace('H', 'h') for r in boot['lift'][0]], 8, by)
        limb(c, 30, 39, 31, 43, w, cloth)                # front shin, upright
        for k in range(w):                               # front thigh, level
            c.line(24, 39 + k, 30, 39 + k, cloth)
        c.stamp(boot['flat'][0], 30, by)
    torso(M, c, 0, dy, lean=lean, drop=(10, 11) if i else (11,))
    if girl:
        c.stamp(M.LEGS[:2], 14, min(39, 36 + dy))
    strap(c, lean, dy)
    head(M, c, 13 + lean, 1 + dy + hdy, eyes, 'none' if i == 2 else 'smile', sway=-1 if i == 0 else 0, girl=girl)
    if i:
        c.stamp(ARM_KNEE, 24 + lean, 26 + dy)
    else:
        near_arm(c, 'fwd', 25, 25 + dy)
    return finish(M, c)


# ------------------------------------------------------------------ bow
def bow_frame(M, i, girl):
    lean, hdx, hdy, drop, eyes = [(2, 2, 2, (), 'open'), (5, 6, 6, (10,), 'happy'), (6, 7, 8, (10, 11), 'happy')][i]
    dy = len(drop)
    c = Canvas(48, 48)
    slung(M, c, -2 + i, dy + i, girl)
    near_arm(c, 'back', [17, 16, 15][i] + lean, 25 + dy + i, far=True)   # far arm swept back
    c.stamp(M.LEGS, 15, 37)
    torso(M, c, 0, dy, lean=lean, drop=drop)
    strap(c, lean // 2, dy)
    head(M, c, 13 + hdx, 1 + hdy, eyes, sway=1 if i == 1 else 0, girl=girl)
    c.stamp(ARM_CHEST, 20 + lean, 28 + hdy // 2 + i)                       # hand on the heart
    return finish(M, c)


# ------------------------------------------------------------------ play_front
FRONT_HEAD = grid('''
    ......................
    ......................
    ......................
    ........RRRRRR........
    .....RRRRRRRRRRRR.....
    ...RRRRRRRRRRRRRRRR...
    ..RRRRRRRRRRRRRRRRRR..
    .rRRRRRRRRRRRRRRRRRRr.
    .rrRRRRRRRRRRRRRRRRrr.
    rrrrrrrrrrrrrrrrrrrrrr
    r.hHHHHHHHHHHHHHHHHh.r
    ..hHHHHHHHHHHHHHHHHh..
    ..hHHHLLLHHHHLLLHHHh..
    ..hHLLLLLLLLLLLLLLHh..
    .SSHLLLLLLLLLLLLLLHSS.
    .SSLLLLLLLLLLLLLLLLSS.
    ..SLLLLLLLLLLLLLLLLS..
    ...LLLLLLLLLLLLLLLL...
    ...SLLLLLLLLLLLLLLS...
    ....SSLLLLLLLLLLSS....
    ......SSSSSSSSSS......
''')
FRONT_FEATHER = grid('''
    ..WW...
    .WWWw..
    .WwwW..
    ...wwW.
    ....wwW
''')
FRONT_HAIR = grid('''
    ........HHHHHH........
    .....HHHHHHHHHHHH.....
    ...HHHHHHHHHHHHHHHH...
    ..HHHHHHHHHHHHHHHHHH..
    .HHHHHHHHHHHHHHHHHHHH.
    .HHHHHHHHHHHHHHHHHHHH.
    hHHHHHHHHHHHHHHHHHHHHh
    hHHHHHHHHHHHHHHHHHHHHh
    hHHHHHHHHHHHHHHHHHHHHh
    hHHHHHHHHHLHHHHHHHHHHh
    hHHHHHHHLLLLLHHHHHHHHh
    hHHHHLLLLLLLLLLLHHHHHh
    hHHHLLLLLLLLLLLLLLHHHh
    hHHHLLLLLLLLLLLLLLHHHh
    hHHHLLLLLLLLLLLLLLHHHh
    hHHSLLLLLLLLLLLLLLSHHh
    hHHhLLLLLLLLLLLLLLhHHh
    hHHh.SLLLLLLLLLLS.hHHh
    hHHh..SSLLLLLLSS..hHHh
    hHHh....SSSSSS....hHHh
    .hh................hh.
''')
FRONT_BOW = grid('''
    RR..RR
    RRrrRR
    RrrrrR
    .r..r.
''')
FRONT_TORSO = grid('''
    ....wWWWWWWw....
    ..tTTTwwwwTTTt..
    .tTTTTTwwTTTTtt.
    tTTTTTTGGTTTTttt
    tTTTTTTGGTTTTttk
    tTTTTTTGGTTTTttk
    tTTTTTTGGTTTTttk
    tTTTTTTGGTTTTttk
    tGGGGGGGGGGGGggk
    tTTTTTTGGTTTTttk
    tTTTTTTGGTTTTttk
    tTTTTTTGGTTTTttk
    tTTTTTTTTTTTTttk
    ttTTTTTTTTTTtttk
    .kkkkkkkkkkkkkk.
''')
FRONT_LEGS = grid('''
    ..tttk....tttk..
    ..ttkk....ttkk..
    ..ttk......ttk..
    ..HHH......HHH..
    ..HHH......HHH..
    .HHHh......HHHh.
    .HHHh......HHHh.
    HHHHh......HHHHh
    hhhhh......hhhhh
''')
FRONT_LEGS_GIRL = grid('''
    tTTTTTTTTTTTTtkk
    GGGGGGGGGGGGGGgg
    ....WW....WW....
    ....WW....WW....
    ....WW....WW....
    ....wW....wW....
    ....WW....WW....
    ...hhh....hhh...
    ..hhhh....hhhh..
''')
HAND = {  # on the keys: down, or lifted above them
    'down': grid('''
        OTTO.
        OTTtO
        OTttO
        OkkkO
        LLLLO
        LSLSO
    '''),
    'up': grid('''
        OTTO.
        OTttO
        LLLLO
        LSLSO
        .....
        .....
    '''),
}


def front_frame(M, i, girl):
    bob, tilt, eyes, mouth, lh, rh = [
        (0, 0, 'open', 'smile', 'down', 'up'),
        (1, -1, 'happy', 'open', 'up', 'down'),
        (0, 0, 'open', 'smile', 'down', 'up'),
        (1, 1, 'happy', 'open', 'up', 'down'),
    ][i]
    c = Canvas(48, 48)
    if girl:
        c.stamp(FRONT_LEGS_GIRL, 16, 37)
    else:
        c.stamp(FRONT_LEGS, 16, 37)
    torso_c = Canvas(48, 48)
    torso_c.stamp(FRONT_TORSO, 16, 22 + bob)
    pts = {p for p in torso_c.mask() if torso_c.get(*p) in ('T', 't', 'k')}
    torso_c.form(pts, 'TTtk', bands=(0.72, 0.5, 0.2), roundness=0.3)
    c.stamp(torso_c, 0, 0)

    h = Canvas(48, 48)
    hx, hy = 13 + tilt, 2 + bob
    h.stamp(FRONT_HAIR if girl else FRONT_HEAD, hx, hy)
    if not girl:
        cap = {p for p in h.mask() if h.get(*p) in ('R', 'r')}
        h.form(cap, 'RRr', bands=(0.6, 0.3), roundness=0.2, rim=False)
        h.stamp(FRONT_FEATHER, hx + 1 - (i == 1), hy)
    else:
        h.stamp(FRONT_BOW, hx + 1, hy + 1)
    ey = hy + 13
    for ex in (hx + 6, hx + 14):              # eyes, two wide
        if eyes == 'open':
            h.stamp(grid('EO\nOO\nOO'), ex, ey)
            h.stamp(grid('HH'), ex, ey - 1)
        else:
            h.stamp(grid('.OO.\nO..O'), ex - 1, ey + 1)
    for x in (hx + 4, hx + 16):               # cheeks
        h.stamp(grid('SS'), x, ey + 4)
    if mouth == 'open':
        h.stamp(grid('hhhh\n.hh.'), hx + 9, ey + 4)
    else:
        h.stamp(grid('S..S\n.SS.'), hx + 9, ey + 4)
    c.stamp(h, 0, 0)

    ky = 31 + bob
    c.stamp(M.KEYS, 9, ky - 1)
    for side, pose, x in (('l', lh, 13), ('r', rh, 29)):
        c.stamp(HAND[pose], x, 26 + bob, mirror=(side == 'r'))
        if pose == 'down':
            c.set(x + 1, ky + 2, 'w'); c.set(x + 3, ky + 2, 'w')
    nx, ny = [(40, 20), (41, 14), (4, 20), (3, 14)][i]
    c.stamp(M.NOTE, nx, ny)
    c.stamp(M.SPARK, [6, 3, 40, 42][i], [14, 10, 12, 8][i])
    return finish(M, c)


def add(M, s, girl=False):
    s.add('walk', [(walk_frame(M, i, girl), 110) for i in range(6)], 'side walk, facing right')
    s.add('kneel', [(kneel_frame(M, 0, girl), 160), (kneel_frame(M, 1, girl), 220), (kneel_frame(M, 2, girl), 600)],
          'down on one knee; play with hold')
    s.add('bow', [(bow_frame(M, 0, girl), 140), (bow_frame(M, 1, girl), 180), (bow_frame(M, 2, girl), 700)],
          'after a concert; play with hold, or once')
    s.add('play_front', [(front_frame(M, i, girl), 220) for i in range(4)], 'facing the audience')
    return s
