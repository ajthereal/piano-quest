"""Jasmine the bard - overworld sprite, 16x24. Her own look: long brown hair
with a pink bow, lavender dress with a gold sash, white socks, teal
keyboard-lyre on her back. Same frame layout as bard_overworld.py
(idle, walk_down/left/right/up), so the game uses it the same way.
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/girl_overworld.py OUT
"""
import importlib.util
import os

from pixel import Palette, Sheet, grid

_spec = importlib.util.spec_from_file_location('bard_ow', os.path.join(os.path.dirname(__file__), 'bard_overworld.py'))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)

B.PAL = Palette({
    'O': '#1d1627',
    'L': '#f8d9b4', 'S': '#dc9f7c',
    'H': '#6b3a2a', 'h': '#3a1f1f',                    # hair (warm brown) + shoes
    'R': '#ff79b0', 'r': '#c23f7d',                    # pink bow, blush
    'W': '#fdf8ec', 'w': '#bdb1d1',                    # socks, collar
    'T': '#b993f2', 't': '#7d58c8', 'k': '#46348f',    # lavender dress
    'G': '#f7d15f', 'g': '#c0862e',                    # gold sash
    'P': '#36b3a2',                                    # teal keyboard-lyre
}, ramps={'skin': 'LS', 'hair': 'Hh', 'pink': 'Rr', 'white': 'Ww',
          'lav': 'Ttk', 'gold': 'Gg'}, name='girl16')

B.DOWN = grid('''
    ..........RR....
    .........RRrR...
    .....HHHHHrRr...
    ...HHHHHHHHHh...
    ..HHHHHHHHHHHh..
    ..HHHHHHHHHHHh..
    ..HHHLLLLHHHHh..
    ..HHLLLLLLLLHh..
    ..HLLOLLLLOLLHh.
    ..HLLOLLLLOLLSH.
    ..HrLLLLLLLLrSh.
    ..hHSLLLLLLSSHh.
    ..hH.SSLLSS..Hh.
    ..hHtWWWWWWtkHh.
    ..hhkTTTTTTtkhh.
    ..LtkTTTTTTtkkS.
    ..LtkGGGGGGgkkS.
    ..StTTTTTTTTtkS.
    .ttTTTTTTTTTTtk.
''')
B.DOWN_BLINK = [r for r in B.DOWN]
B.DOWN_BLINK[8] = '..HLLLLLLLLLLHh.'
B.DOWN_BLINK[9] = '..HLLOLLLLOLLSH.'

B.LEGS_FRONT = {
    'stand': grid('''
        ...kkkkkkkkkk...
        .....WW..WW.....
        .....WW..WW.....
        ....hhh..hhh....'''),
    'a': grid('''
        ...kkkkkkkkkk...
        .....WW..WW.....
        .....WW..hhh....
        ....hhh.........'''),
    'b': grid('''
        ...kkkkkkkkkk...
        .....WW..WW.....
        ....hhh..WW.....
        .........hhh....'''),
}

B.UP = grid('''
    ..........RR....
    .........RRrR...
    .....HHHHHrRr...
    ...HHHHHHHHHh...
    ..HHHHHHHHHHHh..
    ..HHHHHHHHHHHh..
    ..HHHHHHHHHHHh..
    ..HHHHHHHHHHHh..
    ..HHHHHHHHHHHh..
    ..hHHHHHHHHHHh..
    ..hHHHHHHHHHhh..
    ..hhHHHHHHHHhh..
    ...hhHHHHHHhh...
    ...thhHHHHhhk...
    ..tkPPPPPPPPkk..
    ..LkPWOWWOWPkkS.
    ..LkPPPPPPPPkkS.
    ..StTTTTTTTTtkS.
    .ttTTTTTTTTTTtk.
''')

B.SIDE = grid('''
    ................
    ..........RR....
    .....HHHHRRrR...
    ....HHHHHHHrR...
    ...HHHHHHHHHh...
    ..HHHHHHHHHHHh..
    ..HHHHHHHHHHHh..
    ..LLHHHHHHHHHh..
    .LLOLLLHHHHHHh..
    .LLOLLLLSHHHHh..
    ..rLLLLLSHHHHh..
    ...SSLLSSHHHHh..
    ....SSS.hHHHh...
    ....tWWthHHhPP..
    ....tTTTtkhPP...
    ....LTTTtkPP....
    ....LGGgtkPP....
    ...tTTTTTtkP....
    ..ttTTTTTTtk....
''')
B.SIDE_ARM_FWD = [r for r in B.SIDE]
B.SIDE_ARM_FWD[15] = '...LtTTTtkPP....'
B.SIDE_ARM_FWD[16] = '...LtGGgtkPP....'
B.SIDE_ARM_BACK = [r for r in B.SIDE]
B.SIDE_ARM_BACK[15] = '....tTTTLkPP....'
B.SIDE_ARM_BACK[16] = '....tGGgLkPP....'

B.LEGS_SIDE = {
    'stand': grid('''
        ...kkkkkkkk.....
        .....WWWW.......
        .....WWWW.......
        ....hhhhh.......'''),
    'a': grid('''
        ...kkkkkkkk.....
        ....WWW.Ww......
        ...WWW...ww.....
        ..hhh.....hh....'''),
    'b': grid('''
        ...kkkkkkkk.....
        ....www.WW......
        ...www...WW.....
        ..hhh.....hh....'''),
}

for name, g in [('DOWN', B.DOWN), ('UP', B.UP), ('SIDE', B.SIDE)]:
    assert len(g) == 19 and all(len(r) == 16 for r in g), (name, [len(r) for r in g])


def sheet():
    f = B.frames()
    s = Sheet('girl_overworld', B.PAL, (B.W, B.H))
    s.add('idle', [(f['down'], 700), (f['down_breathe'], 500), (f['down'], 700),
                   (f['down_blink'], 120)], 'breathe + blink')
    for d in ('down', 'left', 'right', 'up'):
        s.add('walk_' + d, [(f[d + '_a'], 150), (f[d], 150), (f[d + '_b'], 150), (f[d], 150)])
    return s


def build(outdir):
    return sheet().export(outdir, scale=8)['lint']
