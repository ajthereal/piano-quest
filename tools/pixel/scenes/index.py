#!/usr/bin/env python3
"""Collects META from every scene file into js/data/scenes.js"""
import glob, importlib, os, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); root = os.path.join(here, '..', '..', '..'); M = {}
for f in sorted(glob.glob(os.path.join(here, '*.py'))):
    n = os.path.basename(f)[:-3]
    if n not in ('paint', 'index'): M.update(getattr(importlib.import_module(n), 'META', {}))
import json
from PIL import Image
rows = []
for k, m in sorted(M.items()):
    d = os.path.join(root, 'assets', 'scenes', k); layers = [l for l in ('sky', 'far', 'mid', 'near', 'fg') if os.path.exists(os.path.join(d, l + '.png'))]
    if not layers: print('no pictures for', k); continue
    flat = Image.new('RGB', (480, 270))
    for l in layers: im = Image.open(os.path.join(d, l + '.png')).convert('RGBA'); flat.paste(im, (0, 0), im)
    med = lambda y: '#%02x%02x%02x' % tuple(sorted(flat.getpixel((x, y))[c] for x in range(480))[240] for c in range(3))
    par = {'sky': 0, 'far': .2, 'mid': .5, 'near': 1, 'fg': 1.3}
    rows.append(f"  {k}: " + json.dumps(dict(ground=m.get('ground', 208), layers=layers, par=[par[l] for l in layers], ambient=m.get('ambient'), top=m.get('top') or med(0), bottom=m.get('bottom') or med(269), glow=m.get('glow'))))
p = os.path.join(root, 'js', 'data', 'scenes.js'); s = open(p).read(); a = s.index('const SCENE_ART = {'); open(p, 'w').write(s[:a] + 'const SCENE_ART = {\n' + ',\n'.join(rows) + '\n};\n'); print(len(rows), 'scenes')
