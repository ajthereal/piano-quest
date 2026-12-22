# pixel: sprite and animation tool

`pixel.py` draws pixel-art sprites from text grids (one character per pixel)
with a fixed palette, and exports sprite sheets, upscaled previews, animated
GIFs and a lint report. Python 3 + Pillow, nothing else.

## Run

```
python3 tools/pixel/pixel.py build tools/pixel/specs/all.py assets
```

That rebuilds every game asset, `assets/manifest.json` and
`assets/preview_all.png`. A spec is a Python file that defines `build(outdir)`:

- `specs/bard_overworld.py`, `specs/bard_battle.py`: Jayden (16x24, 48x48)
- `specs/girl_overworld.py`, `specs/girl_battle.py`: Jasmine, the girl bard (same frames, own parts and palette)
- `specs/enemies.py`: the 9 enemies (64x64) and the Noise King (96x96)
- `specs/world.py`: tiles, props, world map, battle backgrounds, UI, effects
- `specs/all.py`: all of the above + manifest + preview board

Note: `all.py` writes a fresh manifest without the later art (worlds 2-8,
kitten, emblems, logo). To rebuild one part and keep the rest, use:

- `python3 tools/pixel/pixel.py build tools/pixel/specs/heroes.py assets`: both bards (walk, kneel, bow, play_front are in `specs/bard_moves.py`) and the kitten
- `python3 tools/pixel/pixel.py build tools/pixel/specs/worlds_art.py assets`: monsters of worlds 2-8 (rim light and breathing are in `specs/polish.py`)
- `python3 tools/pixel/brand/logo.py assets/ui`, then `emblems.py assets` and `icon.py .` (same folder): logo, Great Song emblems, app icon and splash

## Using the assets in the game

`assets/manifest.json` lists every sheet (file, frame_w, frame_h, and per
animation: row, frames, durations_ms, fps) and every still image. Sheets have
one row per animation, frames left to right, 1x. Draw them scaled up with
`image-rendering: pixelated`. Enemies face left, the bard's battle sprite
faces right. The world map is 250x150 and lines up with the game's
1000x600 map at 4x.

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
- Volume: `ball()` fills an ellipse shaded like a lit sphere in hard bands
  from a ramp; `hue_ramp('#7bd389')` makes a hue-shifted ramp from one colour
  (warm highlights, cool shadows). `poly()` fills any shape.
- Motion: `squashed(rows)` (pixel-clean squash/stretch), `dissolve(t)`
  (ordered-dither fade for defeats), `dither()` for sky gradients.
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
