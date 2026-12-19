"""Jayden the bard - overworld sprite, 16x24, SNES-style (15 colours + clear).

Views: down, up, left (right = mirrored left). Walk = 4 beats (step A,
stand, step B, stand), the FF6 pattern. Idle = breathe + blink.
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/bard_overworld.py OUT
"""
from pixel import Palette, Canvas, Sheet, grid, recolor

PAL = Palette({
    'O': '#1d1627',                 # outline / eyes
    'L': '#f8d9b4', 'S': '#dc9f7c',  # skin light, shade
    'H': '#8a5434', 'h': '#4d2b22',  # hair + boots, light / dark
    'R': '#e8553e', 'r': '#a5303a',  # cap red, light / dark
    'W': '#fbf6e9', 'w': '#bdb1bf',  # feather + collar
    'T': '#56bd9c', 't': '#2f8371', 'k': '#1f4f53',  # tunic teal ramp
    'G': '#f7d15f', 'g': '#c0862e',  # gold belt
    'P': '#6a4fc0',                 # lyre-keyboard on his back
}, ramps={'skin': 'LS', 'hair': 'Hh', 'red': 'Rr', 'white': 'Ww',
          'teal': 'Ttk', 'gold': 'Gg'}, name='bard16')

W, H = 16, 24
LEG_Y = 19

# ---- down (facing the player) -------------------------------------------
DOWN = grid('''
    .W..............
    .WW.............
    ..Ww..RRRRr.....
    ...wRRRRRRRrr...
    ...RRRRRRRRRrrr.
    ..RRRRRRRRRRRrRr
    ..rrrrrrrrrrrr.r
    ..hHHHHHHHHHHHh.
    ..HHLLHLLLHLLHh.
    ..HLLOLLLLOLLSH.
    ..hLLOLLLLOLLSh.
    ..hSLLLLLLLLSSh.
    ....SSLLLLSSS...
    ....tWWWWWWtk...
    ...tkTTTTTTtkk..
    ..LtkTTTTTTtkkS.
    ..LtkGGGGGggkkS.
    ...SktTTTTTtkS..
    ....ktTTkTTtk...
''')
# blink: eyes become a short lash line
DOWN_BLINK = [r for r in DOWN]
DOWN_BLINK[9] = '..HLLLLLLLLLLSH.'
DOWN_BLINK[10] = '..hLLOLLLLOLLSh.'

LEGS_FRONT = {
    'stand': grid('''
        ....kkkk.kkkk...
        ....HHH...HHh...
        ....HHH...HHh...
        ....hhh...hhh...'''),
    'a': grid('''
        ....kkkk.kkkk...
        ....HHH...HHh...
        ....HHH...hhh...
        ....hhh.........'''),
    'b': grid('''
        ....kkkk.kkkk...
        ....HHH...HHh...
        ....hhh...HHh...
        ..........hhh...'''),
}

# ---- up (back to the player) ---------------------------------------------
UP = grid('''
    ................
    ..............W.
    .....RRRRr..WW..
    ...rRRRRRRRRwr..
    ..rRRRRRRRRRRrr.
    .rRRRRRRRRRRRrr.
    r.rrrrrrrrrrrrr.
    ..hHHHHHHHHHHHh.
    ..hHHHHHHHHHHhh.
    ..hHHHHHHHHHHhh.
    ...hHHHHHHHHhh..
    ....hhHHHHhh....
    .....SSSSSS.....
    ....ttTTTTTtt...
    ...tPPPPPPPPkk..
    ..LtPWOWWOWPkkS.
    ..LtPPPPPPPPkkS.
    ...SktTTTTTtkS..
    ....ktTTtTTtk...
''')

# ---- left (side) -----------------------------------------------------------
SIDE = grid('''
    .............W..
    ............Ww..
    .....RRRRrrWw...
    ....RRRRRRRrr...
    ...RRRRRRRRRrr..
    ..RRRRRRRRRRRrR.
    ..rrrrrrrrrrrr.R
    ..HHHHHHHHHHHh..
    ..LLHHHHHHHHHh..
    .LLOLLLHHHHHHh..
    .LLOLLLLSHHHh...
    ..LLLLLLSSHh....
    ...SSLLSS.......
    ....tWWttkPP....
    ....tTTTtkPP....
    ....LTTTtkPP....
    ....LGGgtkPP....
    ....tTTTtkP.....
    ....tTTTtk......
''')
SIDE_ARM_FWD = [r for r in SIDE]       # arm swings forward on step A
SIDE_ARM_FWD[15] = '...LtTTTtkPP....'
SIDE_ARM_FWD[16] = '...LtGGgtkPP....'
SIDE_ARM_BACK = [r for r in SIDE]      # arm swings back on step B
SIDE_ARM_BACK[15] = '....tTTTLkPP....'
SIDE_ARM_BACK[16] = '....tGGgLkPP....'

LEGS_SIDE = {
    'stand': grid('''
        .....kkkkk......
        .....HHHH.......
        .....HHHH.......
        ....hhhhh.......'''),
    'a': grid('''
        .....kkkkk......
        ....HHH.Hh......
        ...HHH...hh.....
        ..hhh.....hh....'''),
    'b': grid('''
        .....kkkkk......
        ....hhh.HH......
        ...hhh...HH.....
        ..hhh.....HH....'''),
}


def frame(upper, legs, dy=0):
    """Upper body (rows 0-18) + legs (rows 19-22), then the auto outline."""
    c = Canvas(W, H)
    c.stamp(legs, 0, LEG_Y)
    c.stamp(upper, 0, dy)
    c.outline('O')
    return c


def frames():
    f = {}
    f['down'] = frame(DOWN, LEGS_FRONT['stand'])
    f['down_a'] = frame(DOWN, LEGS_FRONT['a'])
    f['down_b'] = frame(DOWN, LEGS_FRONT['b'])
    f['down_breathe'] = frame(DOWN, LEGS_FRONT['stand'], dy=1)
    f['down_blink'] = frame(DOWN_BLINK, LEGS_FRONT['stand'])
    f['up'] = frame(UP, LEGS_FRONT['stand'])
    f['up_a'] = frame(UP, LEGS_FRONT['a'])
    f['up_b'] = frame(UP, LEGS_FRONT['b'])
    f['left'] = frame(SIDE, LEGS_SIDE['stand'])
    f['left_a'] = frame(SIDE_ARM_FWD, LEGS_SIDE['a'])
    f['left_b'] = frame(SIDE_ARM_BACK, LEGS_SIDE['b'])
    for k in ('left', 'left_a', 'left_b'):
        f[k.replace('left', 'right')] = f[k].mirrored()
    return f


def sheet():
    f = frames()
    s = Sheet('bard_overworld', PAL, (W, H))
    s.add('idle', [(f['down'], 700), (f['down_breathe'], 500), (f['down'], 700),
                   (f['down_blink'], 120)], 'breathe + blink')
    for d in ('down', 'left', 'right', 'up'):
        s.add('walk_' + d, [(f[d + '_a'], 150), (f[d], 150), (f[d + '_b'], 150), (f[d], 150)])
    return s


def build(outdir):
    return sheet().export(outdir, scale=8)['lint']
