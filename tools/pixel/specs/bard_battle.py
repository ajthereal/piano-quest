"""Jayden the bard - battle sprite, 48x48, faces right (enemies stand on the
right in Piano Quest). Holds his lyre-keyboard at the waist.

Animations: idle (breathe + blink), cast (plays the keys, gem lights up,
notes fly; one frame per half-beat so it can follow the music), hurt, and
from bard_moves.py: walk, kneel, bow, play_front.
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/bard_battle.py OUT
"""
import importlib.util
import os
import types

from pixel import Palette, Canvas, Sheet, grid

GIRL = False


def _moves():
    spec = importlib.util.spec_from_file_location('bard_moves', os.path.join(os.path.dirname(__file__), 'bard_moves.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod

PAL = Palette({
    'O': '#1d1627',                                   # outline, black keys
    'L': '#f8d9b4', 'S': '#dc9f7c',                   # skin
    'H': '#8a5434', 'h': '#4d2b22',                   # hair, boots, belt shade
    'R': '#ec5a3f', 'r': '#a3304a',                   # cap (shadow leans purple)
    'W': '#fdf8ec', 'w': '#b8acc4',                   # keys, feather, collar
    'T': '#5cc4a0', 't': '#2c8277', 'k': '#1d4a5a',   # tunic (shadows lean blue)
    'G': '#f7d15f',                                   # gold, notes
    'P': '#6a4fc0',                                   # instrument body
    'C': '#8ff0ff',                                   # gem / magic
}, ramps={'skin': 'LSh', 'hair': 'Hh', 'red': 'Rrh', 'white': 'WwO',
          'teal': 'TtkO', 'gold': 'GHO', 'purple': 'PO', 'cyan': 'CPO', 'line': 'O'},
    name='bard48')

# the parts below are drawn with a few extra letters for readability; they
# fold into the 15-colour palette at the end of pose()
FOLD = {'E': 'W', 'K': 'O', 'D': 'S', 'q': 'P', 'p': 'O', 'g': 'H', 'c': 'P'}

SIZE = 48

HEAD = grid('''
    ..WW.................
    .WWWw................
    ..WwwW...............
    ....wwW...RRRRRR.....
    ......wwRRRRRRRRRR...
    .....RRRRRRRRRRRRRrr.
    ...rRRRRRRRRRRRRRRrrr
    ..rRRRRRRRRRRRRRRrrrr
    .rRrrrrrrrrrrrrrrrrrr
    rr.hHHHHHHHHHHHHHHHh.
    r..hHHHHHHHHHLHHHHHH.
    ...hHHHHHHLLLLLLLHLLH
    ...hHHHSSLLLLLLLLLLLL
    ...hHHSDSLLLEOLLLLEOL
    ...hHHSDSLLLOOLLLLOOLS
    ...hHHSSLLLLOOLLLLOOLS
    ....hHHSLLLLLLLLLLLLLS
    .....hHSLLLLLLLLLLDDS.
    ......hSSLLLLLLLLLLS..
    .......SSLLLLLLLLSS...
    .........SSSSSSSS.....
''')
EYES = {  # rows 13-15 of HEAD, columns 12-13 (near eye) and 18-19 (far eye)
    'open': (['EO', 'OO', 'OO'], ['EO', 'OO', 'OO']),
    'blink': (['LL', 'LL', 'OO'], ['LL', 'LL', 'OO']),
    'happy': (['LL', 'OO', 'LL'], ['LL', 'OO', 'LL']),
    'hurt': (['OL', 'LO', 'OL'], ['LO', 'OL', 'LO']),
}
MOUTH = {  # row 17 columns 18-19
    'smile': 'Sh', 'open': 'hh', 'none': 'LL',
}

TORSO = grid('''
    ....wWWWWWWw....
    ..tTTwwwwwwtGt..
    .tTTTTttttttGtt.
    tTTTTTTTTTTtGttk
    tTTTTTTTTTTtGttk
    tTTTTTTTTTttGtkk
    tTTTTTTTTTttGtkk
    ttTTTTTTTTttGtkk
    tGGGGGGGGGGGGggk
    ttTTTTTTTTttGtkk
    ttTTTTTTTTttGtkk
    tttTTTTTTTttGtkk
    ttttTTTTTTttGtkkk
    kttttttttttttGtkkk
    .kkkkkkkkkkkkgkkk.
''')
LEGS = grid('''
    ..tkkkk...tkkkk..
    ..tkkk.....tkkk..
    ..tkk......tkkk..
    ..HHH......HHHH..
    ..HHH......HHHH..
    .HHHh......HHHHh.
    .HHHh......HHHHh.
    hhhhh......HHHHHH
    hhhhhh.....hhhhhhh
''')
KEYS = grid('''
    ..........................GG
    .qGGGGGGGGGGGGGGGGGGGGGGq.G.
    pPEKEKEwEKEKEKEwEKEKEwEPPpCc
    pPEKEKEwEKEKEKEwEKEKEwEPPCCc
    pPEwEwEwEwEwEwEwEwEwEwEPPcCc
    .pqqqqqqqqqqqqqqqqqqqqqp.cc.
''')
ARM_BACK = grid('''
    .kt.
    ktt.
    ktt.
    ktt.
    kkt.
    .kk.
''')
HAND_BACK = grid('''
    LLL.
    LLLS
    S.S.
''')
ARM_FRONT = grid('''
    .OTTt......
    OTTTtt.....
    OTTttt.....
    OTtttk.....
    OttttkO....
    .OtttkkLLL.
    ..OkkkLLLLS
    ....O..S.S.
''')
# hands lifted high between notes (bigger playing motion)
HAND_BACK_HIGH = grid('''
    .LL.
    LLLS
    LLLS
    .kt.
''')
ARM_FRONT_HIGH = grid('''
    .OTTt.......
    OTTTtt......
    OTTtttt.LLL.
    OTttttkkLLLS
    OttttkkkLLS.
    .OtttkkO....
    ..OkkkO.....
''')
LEGS_HURT = grid('''
    ..tkkkk...tkkkk..
    ..tkkk.....tkkk..
    ..tkk.......tkkk.
    ..HHH.......HHHH.
    ..HHH........HHHH
    .HHHh........HHHH
    .HHHh.........hhh
    hhhhh............
    hhhhhh...........
''')
STARS = grid('''
    ..G...G..
    ...G.G...
    GG..W..GG
    ...G.G...
    ..G...G..
''')
SWEAT = grid('''
    .C.
    CWC
    .C.
''')
# arms thrown up in surprise (hurt)
ARM_FRONT_UP = grid('''
    .......LL..
    ......LLLS.
    .OTt..tLS..
    OTTTttkt...
    OTTttkkt...
    OTttkkk....
    Ottkkk.....
    .Okk.......
''')
NOTE = grid('''
    .GGG
    .G.G
    .G..
    GG..
    GG..
''')
NOTE2 = grid('''
    .GG
    .Gg
    .G.
    GG.
    GG.
''')
SPARK = grid('''
    .C.
    CEC
    .C.
''')
SPARK_BIG = grid('''
    ..C..
    ..C..
    CCECC
    ..C..
    ..C..
''')


def head(eyes='open', mouth='smile'):
    g = [list(r) for r in HEAD]
    near, far = EYES[eyes]
    for i in range(3):
        g[13 + i][12:14] = near[i]
        g[13 + i][18:20] = far[i]
    g[17][18:20] = MOUTH[mouth]
    if eyes in ('open', 'happy'):                 # brows
        g[12][11:14] = 'HHL' if eyes == 'open' else 'LHH'
        g[12][17:20] = 'HHL' if eyes == 'open' else 'LHH'
    if eyes == 'hurt':
        g[12][11:14] = 'LHH'; g[12][17:20] = 'HHL'
    g[16][13:15] = 'SL'                           # soft cheek shade
    return [''.join(r) for r in g]


def pose(dy=0, x=0, eyes='open', mouth='smile', back_hand=0, front_hand=0,
         gem=0, arms='play', keys_lift=0, fx=(), flash=False, head_dx=0, head_dy=0,
         lean=0, legs=None, tilt=0):
    """Compose one battle frame.

    dy: upper body bob (head, torso, arms, keys). x: whole-body shift.
    back_hand/front_hand: +1 presses a key, -1 lifts. gem: 0 off, 1 lit, 2 flash.
    fx: list of (grid, x, y) particles drawn on top.
    lean: tip the upper body back (negative) or forward; legs stay planted.
    """
    c = Canvas(SIZE, SIZE)
    c.stamp(legs or LEGS, 15 + x, 37)
    head_dx += lean
    x += (lean > 0) - (lean < 0)
    c.stamp(ARM_BACK, 12 + x, 25 + dy)
    c.stamp(TORSO, 15 + x, 22 + dy)
    tor = {(px, py) for py in range(22 + dy, 37 + dy) for px in range(15 + x, 34 + x)
           if c.get(px, py) in ('T', 't', 'k')}
    c.form(tor, 'TTtk', bands=(0.72, 0.5, 0.25), roundness=0.3)
    c.stamp(head(eyes, mouth), 13 + x + head_dx, 1 + dy + head_dy)
    hx0, hy0 = 13 + x + head_dx, 1 + dy + head_dy
    cap = {(px, py) for py in range(hy0 + 3, hy0 + 10) for px in range(hx0, hx0 + 22)
           if c.get(px, py) in ('R', 'r')}
    c.form(cap, 'RRr', bands=(0.6, 0.3), roundness=0.2, rim=False)
    ky = 31 + dy + keys_lift
    c.stamp(KEYS, 12 + x, ky - 1)
    if tilt:  # drop the front half of the keyboard: a tipped instrument
        c = c.shifted(0, tilt, region=(26 + x, ky, 41 + x, ky + 5))
    # pressed keys go grey under the hand
    if back_hand > 0:
        c.set(17 + x, ky + 1, 'w'); c.set(17 + x, ky + 2, 'w')
    if front_hand > 0:
        c.set(33 + x, ky + 1, 'w'); c.set(33 + x, ky + 2, 'w')
    if gem:
        lit = {'c': 'C', 'C': 'E'} if gem == 2 else {'c': 'C'}
        for yy in range(ky + 1, ky + 5):
            for xx in range(36 + x, 40 + x):
                ch = c.get(xx, yy)
                if ch in lit:
                    c.set(xx, yy, lit[ch])
    if arms == 'play':
        if back_hand <= -2:
            c.stamp(HAND_BACK_HIGH, 15 + x, 25 + dy)
        else:
            c.stamp(HAND_BACK, 15 + x, 29 + dy + back_hand)
        if front_hand <= -2:
            c.stamp(ARM_FRONT_HIGH, 26 + x, 24 + dy)
        else:
            c.stamp(ARM_FRONT, 26 + x, 24 + dy + front_hand)
    else:  # 'up'
        c.stamp(HAND_BACK, 13 + x, 26 + dy)
        c.stamp(ARM_FRONT_UP, 26 + x, 20 + dy)
    for g, px, py in fx:
        c.stamp(g, px, py)
    for a, z in FOLD.items():
        c.replace(a, z)
    if flash:
        c = c.flashed('W')
        c.outline('O')
        return c
    c.selout(PAL)
    return c


def sheet():
    s = Sheet('bard_battle', PAL, (SIZE, SIZE))
    s.add('idle', [
        (pose(), 450),
        (pose(dy=1), 400),
        (pose(), 450),
        (pose(eyes='blink'), 110),
    ], 'breathe + blink')
    # cast: frames 1-4 loop on the beat while a phrase is played; 0 = wind-up,
    # 5 = release (spell fires)
    s.add('cast', [
        (pose(back_hand=1, front_hand=-2, gem=1, fx=[(NOTE, 40, 24)]), 120),
        (pose(dy=1, back_hand=-2, front_hand=1, gem=1,
              fx=[(NOTE, 41, 18), (NOTE2, 35, 22)]), 120),
        (pose(back_hand=1, front_hand=-2, gem=1,
              fx=[(NOTE, 42, 12), (NOTE2, 36, 16), (SPARK, 41, 27)]), 120),
        (pose(dy=1, back_hand=-2, front_hand=1, gem=1,
              fx=[(NOTE, 43, 6), (NOTE2, 37, 10), (SPARK, 34, 18)]), 120),
    ], 'loop, one frame per half-beat while he plays')
    s.add('cast_start', [(pose(dy=-1, back_hand=-2, front_hand=-2), 120)], 'wind-up before the loop')
    s.add('cast_release', [
        (pose(dy=1, back_hand=1, front_hand=1, gem=2, eyes='happy', mouth='open',
              fx=[(NOTE, 43, 6), (NOTE2, 37, 10), (SPARK_BIG, 40, 25), (SPARK, 34, 18)]), 140),
        (pose(gem=1, eyes='happy', back_hand=-2, front_hand=-2,
              fx=[(NOTE2, 38, 4), (SPARK, 44, 14)]), 160),
    ], 'the spell fires')
    s.add('hurt', [
        (pose(flash=True), 70),
        (pose(lean=-5, eyes='hurt', mouth='open', back_hand=-2, front_hand=-2,
              keys_lift=3, head_dy=1, legs=LEGS_HURT,
              fx=[(STARS, 30, 0), (SWEAT, 37, 8)]), 200),
        (pose(lean=-3, eyes='hurt', mouth='open', back_hand=-1, front_hand=-1,
              keys_lift=2, fx=[(SWEAT, 36, 10)]), 200),
        (pose(lean=-1, eyes='blink', keys_lift=1), 160),
    ], 'white flash, knocked back, recover')
    return _moves().add(types.SimpleNamespace(**globals()), s, GIRL)


def build(outdir):
    return sheet().export(outdir, scale=6)['lint']
