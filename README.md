# Piano Quest

A small JRPG for learning to read music. The Noise King stole all the music; a young bard wins it back by reading notes on the staff and playing them on a real piano, in time with the band.

- `index.html`: the game. `studio.html`: the Composer Studio, where AJ steers the music. It is hidden: hold "The Stolen Songs" on the title screen for 3 seconds, or open the address.
- Plain scripts, no build step for the web. `?dev` opens every land.

| Folder | What is in it |
|---|---|
| `js/config.js` | edition (family or store) and version |
| `js/core` | saves and bards, screens' helpers, sprites, icons |
| `js/audio` | sound, microphone, note detector (from ajthereal/cat-piano, copied as is) |
| `js/music` | theory, phrase writer, staff drawing, band, songs, phrasebook |
| `js/battle` | `rules.js` (every number), `engine.js` (timing and judging), `play.js`, `battle.js`, `arcade.js` |
| `js/data` | lands and enemies, story, what AJ made in the Studio |
| `js/screens`, `js/studio` | one file per screen; the Studio |
| `ios`, `docs/APP_STORE.md` | the App Store project and how to publish |

## Rules
- Save keys (`pianoQuest.v1`, `pianoQuest.v1.jasmine`) hold the children's real progress. Never rename them.
- Change battle numbers only in `js/battle/rules.js`, then run `node tools/sim.cjs` and `node tests/run.cjs`. A guardian should fall to a bard with 70% right notes and good magic.
- After changing a script or style, raise `?v=` in `index.html` and `studio.html` and `version` in `js/config.js`.
- A Studio export goes in with `node tools/import-studio.cjs export.txt`.
