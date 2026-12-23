"""Jasmine the bard - battle sprite, 48x48, faces right. Long brown hair with
a pink bow, lavender dress, white socks, teal keyboard-lyre with a little grey
cat charm; her magic sparkles pink. Uses the pose system and animations of
bard_battle.py (idle, cast, cast_start, cast_release, hurt) with her own parts.
Build:  python3 tools/pixel/pixel.py build tools/pixel/specs/girl_battle.py OUT
"""
import importlib.util
import os

from pixel import Palette, grid

_spec = importlib.util.spec_from_file_location('bard_bt', os.path.join(os.path.dirname(__file__), 'bard_battle.py'))
B = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(B)

B.PAL = Palette({
    'O': '#1d1627',
    'L': '#f8d9b4', 'S': '#dc9f7c',
    'H': '#6b3a2a', 'h': '#3a1f1f',                   # hair, shoes
    'R': '#ff79b0', 'r': '#c23f7d',                   # bow
    'W': '#fdf8ec', 'w': '#b8acc4',                   # keys, socks, collar, cat charm
    'T': '#b993f2', 't': '#7d58c8', 'k': '#46348f',   # lavender dress
    'G': '#f7d15f',                                   # gold trim, notes
    'P': '#36b3a2',                                   # instrument body
    'C': '#ffc2ec',                                   # pink magic
}, ramps={'skin': 'LSh', 'hair': 'Hh', 'red': 'Rrh', 'white': 'WwO',
          'teal': 'TtkO', 'gold': 'GHO', 'purple': 'PO', 'cyan': 'CPO', 'line': 'O'},
    name='girl48')

B.GIRL = True
B.HEAD = grid('''
    .RR.RR................
    RRRrRRR...............
    RRrRrRR.HHHHH.........
    .RRrRRHHHHHHHHH.......
    ..rRHHHHHHHHHHHHH.....
    ..rHHHHHHHHHHHHHHH....
    ..HHHHHHHHHHHHHHHHH...
    .hHHHHHHHHHHHHHHHHHH..
    .hHHHHHHHHHHHHHHHHHHH.
    .hHHHHHHHHHHHHHHHHHHH.
    .hHHHHHHHHHHHLHHHHHHH.
    .hHHHHHHHHLLLLLLHLLLH.
    .hHHHHHSSLLLLLLLLLLLL.
    .hHHHHSDSLLLEOLLLLEOL.
    .hHHHHSDSLLLOOLLLLOOLS
    .hHHHHSSLLLLOOLLLLOOLS
    .hHHHHHSLLLLLLLLLLLLLS
    .hHHHhHSLLLLLLLLLLDDS.
    .hHHHh.SSLLLLLLLLLLS..
    .hHHh..SSLLLLLLLLSS...
    .hHHh....SSSSSSSS.....
    .hHHh.................
    .hHHh.................
    ..hh..................
''')

B.TORSO = grid('''
    ....wWWWWWWw........
    ..tTTwwRRwwtTt......
    .tTTTTTRRtttTtt.....
    tTTTTTTTTTTtTttk....
    tTTTTTTTTTTtTttk....
    tTTTTTTTTTttTtkk....
    tTTTTTTTTTttTtkk....
    ttTTTTTTTTttTtkk....
    tGGGGGGGGGGGGggk....
    ttTTTTTTTTTTTtkk....
    tTTTTTTTTTTTTtkkk...
    tTTTTTTTTTTTTTtkkk..
    tTTTTTTTTTTTTTTtkkk.
    ttTTTTTTTTTTTTTttkkk
    tTTTTTTTTTTTTTTttkkk
''')

B.LEGS = grid('''
    tTTTTTTTTTTTTTtkkk
    .GGGGGGGGGGGGGGgg.
    ...wW......Ww....
    ...WW......WW....
    ...WW......WW....
    ...wW......Ww....
    ...WW......WW....
    ..hhhh....hhhhh..
    .hhhhhh...hhhhhh.
''')

B.LEGS_HURT = grid('''
    tTTTTTTTTTTTTTtkkk
    .GGGGGGGGGGGGGGgg.
    ...wW.......Ww...
    ...WW........WW..
    ...WW........WW..
    ...wW.........Ww.
    ...WW.........WW.
    ..hhhh.......hhhh
    .hhhhhh......hhhh
''')

# her keyboard-lyre, with a little grey cat charm hanging from the left end
B.KEYS = grid('''
    ..........................GG
    .qGGGGGGGGGGGGGGGGGGGGGGq.G.
    pPEKEKEwEKEKEKEwEKEKEwEPPpCc
    pPEKEKEwEKEKEKEwEKEKEwEPPCCc
    pPEwEwEwEwEwEwEwEwEwEwEPPcCc
    .pqqqqqqqqqqqqqqqqqqqqqp.cc.
    .w..........................
    .w..........................
    w.w.........................
    www.........................
    OwO.........................
''')


def sheet():
    s = B.sheet()
    s.name = 'girl_battle'
    return s


def build(outdir):
    return sheet().export(outdir, scale=6)['lint']
