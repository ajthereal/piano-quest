# Painting a scene for Piano Quest

`paint.py` is the kit, `meadow.py` (`meadow1`) and `neon.py` (`neon1`) set the standard. Every scene is 480x270 in layers, back to front: `sky`, `far`, `mid`, `near`, `fg`.

- **The stage line.** Characters stand on y = 208, across the whole width. The strip y 200 to 222 must be calm, walkable ground that contrasts with the characters: no strong lines, objects or bright spots there. Characters are 48 to 128 pixels tall, so x 90 to 390, y 90 to 205 is seen between and behind them: keep it readable, a little paler or darker than a sprite, with no monster-like shapes.
- **What the player sees.** On an iPad the interface covers everything below y 222. On phones only about 200 pixels of the width show, around the middle or a bit to a side. The picture must work when cut to x 140-340, and look rich from y 30 to y 210. A few interesting things in different parts of the width, one landmark.
- **Depth.** far is palest and closest to the air colour, mid is clearer, near has full contrast. fg is dark, only at the left and right 80 pixels and the bottom 40, never over the middle.
- **Light.** One source. Lit sides warm, shadows cool (or the reverse at night). Things that glow (lamps, lava, crystals, signs, windows) use `light()` on the layer they stand on, and throw colour on the ground.
- **Shapes, not noise.** Clusters of 2 pixels and more, clean silhouettes, 4 to 7 colours per ramp, hue shifts inside a ramp. Never random single-pixel speckle, never banded stripes across the whole floor.
- **Story.** Each place shows that music once lived here: instruments, notes, music shapes hidden in rocks, trees, buildings. Original designs only.

`META` in each file gives the game what it needs; `python3 tools/pixel/scenes/index.py` turns all of it into `js/data/scenes.js`.
