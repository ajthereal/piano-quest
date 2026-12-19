"""Build every bard asset plus the combined preview board.

    python3 tools/pixel/pixel.py build tools/pixel/specs/bard.py assets/sprites/bard
"""
import os

from pixel import board

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    ns = {'__file__': os.path.join(HERE, name), '__name__': name}
    with open(os.path.join(HERE, name)) as f:
        exec(compile(f.read(), name, 'exec'), ns)
    return ns


def build(outdir):
    ow, bt = _load('bard_overworld.py'), _load('bard_battle.py')
    s1, s2 = ow['sheet'](), bt['sheet']()
    m1, m2 = s1.export(outdir, scale=8), s2.export(outdir, scale=6)
    os.makedirs(os.path.join(outdir, 'palettes'), exist_ok=True)
    s1.pal.swatch(os.path.join(outdir, 'palettes', 'bard16.png'))
    s2.pal.swatch(os.path.join(outdir, 'palettes', 'bard48.png'))
    board([s1.preview(8, 'Overworld 16x24  (15 colours + clear)'),
           s2.preview(6, 'Battle 48x48  (faces right)')],
          os.path.join(outdir, 'bard_preview_all.png'),
          title='Piano Quest - Jayden the bard (test asset)')
    return {'overworld': m1['lint'], 'battle': m2['lint']}
