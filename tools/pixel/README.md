# pixel: sprite and animation tool

`pixel.py` draws pixel-art sprites from text grids (one character per pixel)
with a fixed palette, and exports sprite sheets, upscaled previews, animated
GIFs and a lint report. Python 3 + Pillow, nothing else.

## Run

```
python3 tools/pixel/pixel.py build tools/pixel/specs/bard.py assets/sprites/bard
```

A spec is a Python file that defines `build(outdir)`. `specs/bard.py` builds
both bard sheets and the combined preview.

## Drawing

```python
from pixel import Palette, Canvas, Sheet, grid

PAL = Palette({'O': '#1d1627', 'L': '#f8d9b4', 'S': '#dc9f7c'},
              ramps={'skin': 'LS'})          # light -> dark
HEAD = grid('''
    .LL.
    LLLS
    .SS.
''')                                          # '.' = clear, spaces ignored
c = Canvas(16, 24)
c.stamp(HEAD, 6, 2)                           # mirror=True, under=True also work
c.outline('O')                                # auto 1px outline, rounded corners
```

- Draw fill colours only and let `outline()` add the silhouette. Draw inner
  lines (eyes, arm against body) by hand with the outline colour.
- Build frames from parts (head, torso, legs, arms) with offsets, so a bob or
  a hand press is a one-number change. See `specs/bard_battle.py` `pose()`.
- Helpers: `line` (Bresenham, no doubles), `ellipse`, `rect`, `replace`,
  `shade` (quick edge shading from a light direction, then fix by hand),
  `shifted`, `mirrored`, `flashed` (white hit flash), `recolor`, `flip`.

## Animating and exporting

```python
s = Sheet('bard_overworld', PAL, (16, 24))
s.add('walk_down', [(a, 150), (stand, 150), (b, 150), (stand, 150)])
s.export(outdir, scale=8)
```

`export` writes `<name>_sheet.png` (1x, one row per animation, transparent),
`<name>_sheet_x4.png`, `<name>_sheet.json` (rows, frame counts, durations,
palette, lint), `<name>_preview.png` and one GIF per animation. `board()`
stacks previews into one image.

## Checking the art

`lint(frames, palette)` reports colours used, stray pixels per frame (a pixel
with no same-colour neighbour), doubled outlines on the silhouette, how much
of the silhouette is outlined, and the art's bounding box. The checklist the
numbers are judged against is in `BENCHMARK.md`.

Always look at the preview at 8x before calling a sprite done: the numbers
catch mistakes, they do not judge appeal.
