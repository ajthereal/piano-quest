"""Rebuild the two bards and the kitten and merge them into assets/manifest.json
without touching other entries (all.py would drop the worlds 2-8 art).

    python3 tools/pixel/pixel.py build tools/pixel/specs/heroes.py assets
"""
import json
import os

from pixel import manifest_entry

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    ns = {'__file__': os.path.join(HERE, name), '__name__': name[:-3]}
    with open(os.path.join(HERE, name)) as f:
        exec(compile(f.read(), name, 'exec'), ns)
    return ns


def build(outdir):
    path = os.path.join(outdir, 'manifest.json')
    man = json.load(open(path))
    lint = {}
    for gid, spec, sub in (('hero_battle', 'bard_battle.py', 'bard'), ('hero2_battle', 'girl_battle.py', 'girl')):
        s = _load(spec)['sheet']()
        d = os.path.join(outdir, 'sprites', sub)
        meta = s.export(d, scale=6, gifs=False)
        e = manifest_entry(s, meta, d, outdir)
        man['sprites'][gid]['anims'] = e['animations']
        lint[s.name] = meta['lint']['off_palette'] or 'ok'
    k = _load('kitten.py')
    d = os.path.join(outdir, 'sprites', 'kitten')
    k['build'](d)
    for f in os.listdir(d):                      # previews and GIFs are not game files
        if not f.endswith(('_sheet.png', '_sheet.json')):
            os.remove(os.path.join(d, f))
    for name in ('kitten', 'kitten_map'):
        meta = json.load(open(os.path.join(d, name + '_sheet.json')))
        man['sprites'][name]['anims'] = {
            a: {'row': v['row'], 'frames': v['frames'], 'durations_ms': v['durations_ms'],
                'fps': round(1000 * v['frames'] / sum(v['durations_ms']), 2)}
            for a, v in meta['animations'].items()}
    with open(path, 'w') as f:
        json.dump(man, f, indent=1)
    return lint
