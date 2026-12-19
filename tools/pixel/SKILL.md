---
name: pixel-sprites
description: Make pixel-art sprites and sprite animations for AJ's games (Piano Quest etc.) with tools/pixel/pixel.py - text-grid drawing, fixed palettes, auto outlines, sprite sheets, GIFs and a lint check against 16-bit JRPG rules. Use when asked for game sprites, pixel art, characters, monsters or animation frames.
---

# Pixel sprites

1. Read `tools/pixel/README.md` and `tools/pixel/BENCHMARK.md` in the game repo.
2. Start from the existing spec closest to the ask (`specs/bard_overworld.py`
   for 16x24 field sprites, `specs/bard_battle.py` for 48x48 battle sprites).
   Reuse the palette when the character should match the cast.
3. Draw fill colours as grids, build frames from parts, call `outline('O')`.
4. Render a lineup at 8-12x and look at it (Read the PNG). Fix, re-render.
   Iterate until it reads well at 1x; numbers alone are not enough.
5. Run the spec through `pixel.py build`, check the lint numbers against the
   benchmark table, and write an honest score with the weak points.
6. Original designs only. Study other games for size, palette and frame
   counts, never trace or copy their art, and never save their art in the repo.
7. Deliver the preview board and GIFs, commit sheets + JSON under
   `assets/sprites/<name>/` on a branch, not main.
