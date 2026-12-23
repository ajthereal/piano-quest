"""Build the art for worlds 2-8 and merge it into assets/manifest.json
without touching the older entries.

    python3 tools/pixel/pixel.py build tools/pixel/specs/worlds_art.py assets [only,keys]

Enemies come from monsters3.py (DRAWS: key -> (draw, palette, size)),
backgrounds from backgrounds3.py (BGS: name -> draw()), maps from maps3.py.
"""
import json
import os
import sys

from pixel import Palette, Sheet

_here = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    ns = {'__file__': os.path.join(_here, name), '__name__': name[:-3]}
    with open(os.path.join(_here, name)) as f:
        exec(compile(f.read(), name, 'exec'), ns)
    return ns


_en = _load('enemies.py')
with_ghost, ghosted = _en['with_ghost'], _en['ghosted']
with_rim, rim, breathe, LIFE = _en['with_rim'], _en['rim'], _en['breathe'], _en['LIFE']


def sheet_for(key, draw, palf, size, flyers):
    pal = with_rim(key, with_ghost(palf()))
    k = 2 if size > 64 else 1

    def ol(c):
        return rim(key, c.selout(pal))
    f = draw
    s = Sheet(key, pal, (size, size))
    if key in LIFE:
        idle = [(ol(breathe(key, f('idle', 0), i)), 230) for i in range(4)]
    elif key in flyers:
        idle = [(ol(f('idle', 0).shifted(0, -2 * k)), 150), (ol(f('idle', 1).shifted(0, -1 * k)), 150),
                (ol(f('idle', 2).shifted(0, 1 * k)), 150), (ol(f('idle', 3)), 150)]
    else:
        idle = [(ol(f('idle', i)), 240 if k > 1 else 230) for i in range(4)]
    s.add('idle', idle)
    s.add('attack', [
        (ol(f('attack', 0).shifted(3 * k, 0)), 200),
        (ol(f('attack', 1).shifted(-5 * k, 0)), 90),
        (ol(f('attack', 2).shifted(-4 * k, 0)), 170),
        (ol(f('idle', 3).shifted(-1 * k, 0)), 140),
    ])
    hurt = f('hurt', 0)
    s.add('hurt', [(ol(hurt.flashed('W')), 70), (ol(hurt.shifted(4 * k, 0)), 160), (ol(hurt.shifted(2 * k, 0)), 160)])
    h = ol(hurt.copy())
    s.add('defeat', [
        (ol(hurt.flashed('W')), 80), (h, 120), (ghosted(h, pal, 0), 120), (ghosted(h, pal, 1), 120),
        (ghosted(h, pal, 1).wipe(0.33, edge='1'), 90), (ghosted(h, pal, 1).wipe(0.66, edge='1'), 90),
        (ghosted(h, pal, 1).wipe(0.92, edge='1'), 90),
    ])
    return s


def manifest_row(sheet, meta, rel, names):
    anims = {}
    for name, a in meta['animations'].items():
        ms = a['durations_ms']
        anims[name] = {'row': a['row'], 'frames': a['frames'], 'durations_ms': ms,
                       'fps': round(1000 * len(ms) / sum(ms), 2)}
    return {'file': rel, 'frame_w': meta['frame_w'], 'frame_h': meta['frame_h'],
            'game_id': sheet.name, 'name': names.get(sheet.name, sheet.name), 'facing': 'left',
            'anims': anims, 'source': 'monsters3'}


def build(outdir):
    only = set(os.environ.get('ONLY', '').split(',')) - {''}
    man_path = os.path.join(outdir, 'manifest.json')
    man = json.load(open(man_path))
    res = {}
    m3 = _load('monsters3.py')
    names = m3.get('NAMES', {})
    spr_dir = os.path.join(outdir, 'sprites', 'enemies')
    prev_dir = os.environ.get('PREVIEW', '/tmp/pqart')
    os.makedirs(prev_dir, exist_ok=True)
    for key, (draw, palf, size) in m3['DRAWS'].items():
        if only and key not in only:
            continue
        s = sheet_for(key, draw, palf, size, m3.get('FLYERS', set()))
        meta = s.export(spr_dir, scale=3 if size > 64 else 5, gifs=False)
        # previews live outside the repo
        for suf in ('_preview.png', '_sheet_x4.png'):
            p = os.path.join(spr_dir, key + suf)
            if os.path.exists(p):
                os.replace(p, os.path.join(prev_dir, key + suf))
        jp = os.path.join(spr_dir, key + '_sheet.json')
        if os.path.exists(jp):
            os.remove(jp)
        man['sprites'][key] = manifest_row(s, meta, f'sprites/enemies/{key}_sheet.png', names)
        res[key] = meta['lint']['colors_used'] if 'colors_used' in meta['lint'] else 'ok'
    for modname, kind in (('backgrounds3.py', 'bg'), ('maps3.py', 'map')):
        if not os.path.exists(os.path.join(_here, modname)):
            continue
        mod = _load(modname)
        for name, (fn, rel) in mod['IMAGES'].items():
            if only and name not in only:
                continue
            im = fn()
            path = os.path.join(outdir, rel)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            im.save(path)
            man['images'][name] = rel
            res[name] = f'{im.width}x{im.height}'
    with open(man_path, 'w') as f:
        json.dump(man, f, indent=1)
    return res
