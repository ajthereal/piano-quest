"""Piano Quest enemies: 9 Noise monsters (64x64) + the Noise King (128x128).

Drawn in monsters2.py: shaped silhouettes, form shading from one top-left
light, hue-shifted 4-5 tone ramps and coloured (selective) outlines.
All face left. Animations: idle, attack, hurt, defeat (flash, fade to a
ghost purple, then a top-down wipe with a bright edge; no dithering).
"""
import os

from pixel import Palette, Sheet

_here = os.path.dirname(os.path.abspath(__file__))
_ns = {'__file__': os.path.join(_here, 'monsters2.py'), '__name__': 'monsters2'}
with open(os.path.join(_here, 'monsters2.py')) as _f:
    exec(compile(_f.read(), 'monsters2.py', 'exec'), _ns)
DRAWS = _ns['DRAWS']
_po = {'__name__': 'polish'}
with open(os.path.join(_here, 'polish.py')) as _f:
    exec(compile(_f.read(), 'polish.py', 'exec'), _po)
with_rim, rim, breathe, LIFE = _po['with_rim'], _po['rim'], _po['breathe'], _po['LIFE']

MONSTERS = [
    ('m1', 'static_slime', 'Static Slime', '#7bd389', '#2d6a4f'),
    ('m2', 'buzz_beetle', 'Buzz Beetle', '#d4a373', '#6b4226'),
    ('m3', 'grumble_toad', 'Grumble Toad', '#90be6d', '#f9c74f'),
    ('w1', 'clatter_bat', 'Clatter Bat', '#6c5ce7', '#2d2a55'),
    ('w2', 'mute_moth', 'Mute Moth', '#c8b6ff', '#f1e6ff'),
    ('w3', 'rattle_wolf', 'Rattle Wolf', '#8d99ae', '#2b2d42'),
    ('c1', 'crackle_crab', 'Crackle Crab', '#e76f51', '#f4a261'),
    ('c2', 'echo_golem', 'Echo Golem', '#6c757d', '#adb5bd'),
    ('c3', 'feedback_wyrm', 'Feedback Wyrm', '#2a9d8f', '#e9c46a'),
    ('boss', 'noise_king', 'The Noise King', '#4a1942', '#ff006e'),
]
FLYERS = {'clatter_bat', 'mute_moth'}
GHOST = {'1': '#f0b8ff', '2': '#a865c9', '3': '#4e2a6e'}


def with_ghost(pal):
    cols = dict(pal.hexes)
    cols.update(GHOST)
    ramps = dict(pal.ramps)
    ramps['ghost'] = '123'
    return Palette(cols, ramps=ramps, name=pal.name)


def ghosted(c, pal, level):
    """Palette fade: light tones -> ghost 1, mid -> 2, dark -> 3; level 2 is
    one step darker."""
    out = c.copy()
    for y in range(c.h):
        for x in range(c.w):
            ch = c.get(x, y)
            if ch is None:
                continue
            idx = 1
            for r in pal.ramps.values():
                if ch in r and r != '123':
                    p = r.index(ch) / max(1, len(r) - 1)
                    idx = 0 if p < 0.3 else (1 if p < 0.7 else 2)
                    break
            idx = min(2, idx + level)
            out.set(x, y, '123'[idx])
    return out


def monster_sheet(key):
    draw, palf = DRAWS[key]
    pal = with_rim(key, with_ghost(palf()))
    big = key == 'noise_king'
    size = 128 if big else 64
    k = 2 if big else 1

    def f(face='idle', t=0):
        return draw(face, t)

    def ol(c):
        return rim(key, c.selout(pal))

    s = Sheet(key, pal, (size, size))
    if key in LIFE:
        idle = [(ol(breathe(key, f('idle', 0), i)), 230) for i in range(4)]
    elif key in FLYERS:
        idle = [(ol(f('idle', 0).shifted(0, -2)), 150), (ol(f('idle', 1).shifted(0, -1)), 150),
                (ol(f('idle', 2).shifted(0, 1)), 150), (ol(f('idle', 3)), 150)]
    elif big:
        idle = [(ol(f('idle', i)), 240) for i in range(4)]
    else:
        idle = [(ol(f('idle', i)), 230) for i in range(4)]
    s.add('idle', idle)
    s.add('attack', [
        (ol(f('attack', 0).shifted(3 * k, 0)), 200),
        (ol(f('attack', 1).shifted(-5 * k, 0)), 90),
        (ol(f('attack', 2).shifted(-4 * k, 0)), 170),
        (ol(f('idle', 3).shifted(-1 * k, 0)), 140),
    ])
    hurt = f('hurt', 0)
    s.add('hurt', [
        (ol(hurt.flashed('W')), 70),
        (ol(hurt.shifted(4 * k, 0)), 160),
        (ol(hurt.shifted(2 * k, 0)), 160),
    ])
    h = ol(hurt.copy())
    s.add('defeat', [
        (ol(hurt.flashed('W')), 80),
        (h, 120),
        (ghosted(h, pal, 0), 120),
        (ghosted(h, pal, 1), 120),
        (ghosted(h, pal, 1).wipe(0.33, edge='1'), 90),
        (ghosted(h, pal, 1).wipe(0.66, edge='1'), 90),
        (ghosted(h, pal, 1).wipe(0.92, edge='1'), 90),
    ])
    return s


def sheets():
    return [monster_sheet(key) for _, key, _, _, _ in MONSTERS]


def build(outdir):
    return {s.name: s.export(outdir, scale=3 if s.size[0] > 64 else 5)['lint']['colors_used'] for s in sheets()}
