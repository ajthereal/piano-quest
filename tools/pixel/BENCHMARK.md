# Benchmark: 16-bit JRPG character sprites

Built from published breakdowns of SNES-era JRPG sprites (Final Fantasy VI,
Chrono Trigger, Golden Sun, Radiant Historia) and SNES hardware rules. Nothing
was traced or copied; only sizes, counts and conventions were taken.

Sources: jbahamon, "Graphics and Sprites" (jrpgs blog, 2021); Mega Cat
Studios, "SNES Sprite Engine Design Guidelines".

| # | Check | Target |
|---|-------|--------|
| 1 | Field sprite size | 16x24 (FF6). Chrono Trigger ~15x36, Golden Sun ~18x30 |
| 2 | Directions | 4 (right is usually the mirrored left) |
| 3 | Walk cycle | 4 beats per direction (step, stand, step, stand) |
| 4 | Palette | 15 colours + clear per sprite (SNES 16-colour slot, index 0 clear) |
| 5 | Silhouette | Closed dark outline, reads at 1x; no doubled outline pixels |
| 6 | Clean pixels | Few stray single pixels; no jaggy lines |
| 7 | Shading | One light source (top-left), 2-3 tone ramps, no pillow shading |
| 8 | Battle poses | Idle 2-4 frames, action 3-6 with wind-up and release, hurt 1-2 + flash |
| 9 | Expression | At least blink + one emotion; FF6 uses at most 2 frames for these |
| 10 | Consistency | Same character design across field and battle sprites |

## Bard score (Dec 19, 2026)

| # | Overworld 16x24 | Battle 48x48 |
|---|-----------------|--------------|
| 1 | Pass, 16x24 | 48x48 frame, art 40x47; bigger than SNES battle sprites (FF6 ~16x24, Radiant Historia ~40 tall) by design |
| 2 | Pass, 4 (right mirrored) | Faces right only (enemies are on the right in Piano Quest) |
| 3 | Pass | n/a |
| 4 | Pass, 15 | Fail for SNES rules: 22 colours. Fine for a web game; can be cut to 15 |
| 5 | Pass, 98% outlined, 0 doubles | Pass, 99.9% outlined, 3 small doubled spots |
| 6 | Pass, ~3 strays per frame | Partial, ~13 per frame, mostly the 1px piano keys and eye shines (intended) |
| 7 | Partial: light is consistent, tunic shading is simple | Partial: same; tunic and cap are mostly 2 flat tones |
| 8 | Idle 4 | Pass: idle 4, cast 6 (wind-up, 4 beat frames, release), hurt 3 |
| 9 | Blink | Pass: blink, playing joy, hurt |
| 10 | Pass, matches the game's current hero art | Pass |

Overall: overworld 8.5/10, battle 7/10. Weakest points: battle arms move only
1px when playing, the hurt pose is a modest lean, shading has no hue-shifted
ramps, and nothing was compared side by side with real FF6/Chrono Trigger
sprite images (only their published specs). Not yet tried inside the game.

## Whole-game pass (Dec 19, 2026, second round)

Bard battle sprite is now 15 colours (pass on check 4), hands lift 3px
between notes, and the hurt is a full knock-back with stars.

Enemies (idle, attack, hurt, defeat; numbers exclude the dither fade frames):

| Check | Result |
|-------|--------|
| Palette | 8-11 colours each (pass), ramps built from the game's own colours, hue-shifted |
| Animation | idle 4, attack 4 (wind-up, lunge, hit, recover), hurt 3, defeat 7 (pass) |
| Clean pixels | 4-13 stray pixels a frame (OK); thin legs on the crab and beetle give doubled outline corners (partial) |
| Shading | sphere shading from one top-left light on every body (pass), but bodies are built from round shapes, so some read soft and simple next to hand-drawn SNES enemies (partial) |
| Readability | every monster reads at 1x with a clear face; the wolf and golem are the weakest designs |

World: map tiles and props, 4 battle backgrounds, Songstones (3 + empty),
hearts, HP bar frame and fills, spell hit, noise hit, sparkle. Backgrounds
use dithered sky gradients, which is true to the era. Not yet seen inside
the game or on an iPhone.
