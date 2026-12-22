#!/usr/bin/env python3
"""The interface kit: window and button frames (9-slice, drawn at 1x, shown at 3x).  python3 tools/pixel/ui/kit.py"""
import os
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'assets', 'ui')
def h(c): c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (int(c[6:8], 16) if len(c) == 8 else 255,)
def grid(name, rows, pal):
    rows = [r.replace(' ', '') for r in rows.strip().split('\n')]; w = len(rows[0]); assert all(len(r) == w for r in rows), name
    im = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != '.': im.putpixel((x, y), h(pal[c]))
    im.save(os.path.join(OUT, name + '.png'), optimize=True); print(name, im.size)
# window: ink edge, parchment-gold line, inner shadow, corner studs
WIN = '''
..kkkkkkkkkkkkkk..
.kgggggggggggggGk.
kgGkkkkkkkkkkkkGdk
kgkLggkkkkkkgggkdk
kgkgyGppppppGygkdk
kgkgGpppppppppgkdk
kgkkppppppppppkkdk
kgkkppppppppppkkdk
kgkkppppppppppkkdk
kgkkppppppppppkkdk
kgkkppppppppppkkdk
kgkkppppppppppkkdk
kgkgpppppppppGgkdk
kgkgyGppppppGygkdk
kgkgggkkkkkkgggkdk
kGGkkkkkkkkkkkkddk
.kddddddddddddddk.
..kkkkkkkkkkkkkk..
'''
grid('win', WIN, {'k': '#17122b', 'g': '#f3d68a', 'G': '#d9a441', 'd': '#8f5a1c', 'L': '#fff3c8', 'y': '#fff3c8', 'p': '#241b45f2'})
grid('win_paper', WIN, {'k': '#3a2412', 'g': '#c98f3e', 'G': '#a86b26', 'd': '#6f4216', 'L': '#ffe9b0', 'y': '#ffe9b0', 'p': '#fbf5e4'})
# buttons: light top edge, face, lip
BTN = '''
..kkkkkkkk..
.kllllllllk.
kllffffffllk
klffffffffdk
klffffffffdk
klffffffffdk
klffffffffdk
kdffffffffdk
kddffffffddk
kssddddddssk
kssssssssssk
.kssssssssk.
..kkkkkkkk..
'''
DOWN = '''
............
............
..kkkkkkkk..
.kddddddddk.
kddffffffddk
kdffffffffdk
kdffffffffdk
kdffffffffdk
kdffffffffdk
kddffffffddk
kssddddddssk
.kssssssssk.
..kkkkkkkk..
'''
for n, l, f, d, s in [('gold', '#fff0b8', '#ffcf5c', '#e8a02e', '#a8641a'), ('blue', '#9d93f0', '#5a4fc0', '#463ba0', '#2c2370'), ('red', '#ff9d9d', '#d64550', '#b02f44', '#6e1a33'),
                      ('green', '#9ff0b4', '#2fa55a', '#1f8348', '#125231'), ('dark', '#6a5ea8', '#2e2458', '#251c4a', '#17122b'), ('pink', '#ffb0cb', '#c9447a', '#a52f66', '#661844'), ('sky', '#a8e4ff', '#3a86d6', '#2a68b4', '#173c70'), ('amber', '#ffdf94', '#b9771a', '#965c12', '#5a350a')]:
    p = {'k': '#17122b', 'l': l, 'f': f, 'd': d, 's': s}
    grid('btn_' + n, BTN, p); grid('btn_' + n + '_on', DOWN, p)
