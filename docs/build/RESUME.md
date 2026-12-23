# Piano Quest v3: where the work stopped (22 Dec 2026, 23:50 Jakarta)

AJ asked: connect to the game, audit it, make the composition much better, find problems with a goldfish reviewer, make it ready to sell and really useful for piano students' sight reading, better art, better everything. He paused the work; go on only when he says so.
The live game (branch `claude/project-thread-buttde`) is untouched. Nothing has been pushed. Ask before merging into the live branch.
Contract for everything: `docs/DESIGN.md`. Briefs of the builders: `docs/build/specs/`. Measuring tools: `tools/check/`.

## Branches (all local, one folder each)
| Folder | Branch | State |
|---|---|---|
| /home/claude/piano-quest | v3-concert | MAIN. Merged: orchestra, band engine, all songs, 25 painted scenes, stage + effects + new battle screen, walking bards, kitten, logo, emblems, app icon. Runs in the browser (checked on three battles before the last band edits). |
| /home/claude/pq-read | v3-read | reading engine, about half: compose.js, staff.js, glyphs.js, store.js, js/learn/reading.js + coach.js written, not reviewed. NOT started: worlds.js dials, phrasebook, Studio, tests/reading.cjs. |
| /home/claude/pq-form | v3-form | battle form, about a third: engine.js, rules.js, sim.cjs written, not reviewed. NOT started: play.js, mic.js, midi.js, wait/rhythm modes, concert, tests/battle.cjs. |
| /home/claude/pq-start | v3-start | title, bard maker, piano setup, level check, story, chapter/ending, choir, magic book, settings, credits: code exists for all, not finished testing, not reviewed by me. |
| /home/claude/pq-road | v3-road | road map, lands, songbook, practice, daily, progress: code exists for all, not finished testing, not reviewed by me. |
| pq-sprites, pq-stage | | finished and merged. |

Builders (Sonnet) stopped in the middle; continue them with SendMessage if possible, else start new ones with the same brief ("your branch has unfinished work of an earlier builder, read it first"): reading a0e34b03d575d8f2d, battle form af14317892b3bfbda, start af98d6a2cb120eed9, road ac968452ef28cb426. The stage/battle builder a2af4e6b1b514d946 is free for the battle polish below.

## Music: exact next steps (mine)
1. Tuning: measured, NOT applied yet. `tools/orchestra/tune.json` = instrument -> { label: true pitch }. Apply only the clear ones to `notes[][0]` in `js/audio/orchestra-data.js` AND as a table in `tools/orchestra/build.py`: glock (labels are one octave too low: 72->84.12 ...), timpani, xylo, steel, choir, koto, saxstac, upright (44.96->45.25, 48.40->49.03, 42.08->41.98, 51.91->52.02), piano (26 to 58: about 20 cents; ignore the high ones, that is stretch), harpsi 54, trumpet 52.85, mutegtr 56. Ignore clarinet 90 (check by ear or drop that sample).
2. After the glock fix: songs double the tune with glock `oct: 12`, that is now right. Add `lo` to INST (glock 79, xylo 65, celesta 60, mbox 65): notes below go up an octave (choir screen uses `Voice.bell`).
3. Run `tools/check/pitchcheck.py` again (server on port 8123). spic2 was silent (missing in INST), fixed but not re-measured.
4. Loudness: render every song (`tools/check/render.py`, list in /home/claude/work/lufs.sh), measure with `meas.py`, then set `g` per kit in KITS (band.js already uses `S.g || kit.g`): level 1 about -18 LUFS, level 3 about -15, title -19, no peaks over -1 dB. Tune against band: already +0.3 to +4.6 dB at level 1 (`stems.py`); check chip, rock, latin, baroque_boss at level 3 again.
5. `node tools/score_audit.cjs` must stay clean (36 clean now, rest only "very high" or tiny things).

## Battle polish (give to the stage/battle builder)
- Pixelify's "2" looks like "8": other pixel digits through `unicode-range` for U+30-39.
- Two-hand sheet is far too small against tall guardians: enemy plate to the right edge, mic chip beside Pause, the monster's head may go up to the top; at least 200 px sheet on iPad.
- Scrolling sheet must fill the width. `Actor.update`: when `moveTo` ends with `walk`, play `idle`. Defeat uses `kneel` with hold, victory/concert `bow`. Coach line before and after a phrase. First battle explains blue / gold / green.

## Then
Merge order: v3-read, v3-form (remove its ADAPTER), v3-start, v3-road; after each merge run the game. Review every screen at 1180x820, 820x1180, 390x844, 844x390 with a new, half-way and finished bard, and with an old save. Ready to sell: `tools/build-www.mjs` (orchestra, fonts, ui, scenes), LICENSES, APP_STORE.md texts and screenshots, no family names with `?store`, MIDI plugin for the iPad app (Swift, CAPBridgedPlugin, custom bridge view controller) and the cloud Mac `check`. Second fresh goldfish review (musician + teacher/parent), fix, then push `v3-concert`, pull request, preview for AJ.
Known: `tests/run.cjs` "tricky notes" test fails at random (needs a seeded random); one tracked `__pycache__` file to delete. Cannot be tested here: a real piano through the mic, listening, a Mac build.
