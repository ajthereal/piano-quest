# Task: the road through each land, practice, songbook, progress

Read /home/claude/work/specs/common.md, then `docs/DESIGN.md`. Port 8145.
You own: `js/screens/map.js` (`Worlds` and `MapScreen`), `practice.js`, `report.js`, new `songbook.js`, new `daily.js`, new `css/road.css` (add it to `index.html` after `css/screens.css`; add your new scripts there too, keep changes small). Move the rules you still need out of `css/screens.css` into yours; do not edit that file otherwise (another builder is rewriting it).
Use the Stage (`js/core/stage.js`, `fx.js`) for every picture of the world. The battle screen (`js/battle/battle.js`, `css/battle.css`) shows how good it must look. Use `css/base.css` components.
Other builders are making in parallel: `Reading`, `Coach`, `Skill.summary()`, `Composer` levels and hands (interfaces in DESIGN section 2), `Play` with `cfg.mode` 'band'|'wait'|'rhythm', `cfg.cover`, `cfg.finger`, `Play.concert(landId, opts)` with `onReprise` and `onEnd(stats)`, side walk animations (`walk`) for both bards and the kitten, song emblems. Node dials become `level, hand, meter, stage, bars, density, bpm, rank`. Call new things behind a check with a sensible fallback so your worktree runs today.

## 1. The road (`MapScreen.open(landId)`)
The old map was a small picture with circles. Now the land itself is the map: its three painted scenes (`<land>1..3`), one screen wide each, joined by a short dark fade or curtain of leaves when you walk from one to the next.
- In each area its three enemies stand on the path as living sprites (static noise on them while not beaten; freed ones hop happily, with their stars above); the guardian waits big at the right end of area 3, darker and noisy until the third battle there is won.
- The bard (with the kitten once Heal is known) stands at the last place. Tap an enemy: the bard walks there on the ground line (`walk`), the camera follows softly, then a card opens beside it. Locked enemies are shadows: "Beat X first".
- The card is the promise of the battle: name, stars, then WHAT YOU WILL READ: title from `Reading.title`, chips from `Reading.chips`, a mini staff with an example bar (Staff + Composer, not the real phrase), the "New:" line from `Reading.news` highlighted when it is new, tempo in words and number ("calm, 72"), and one big gold "Play". Second button "Warm up". For a guardian: its big attack hint.
- "Play" starts the fight in the SAME scene (the battle mounts its own Stage with the same scene id: make the cut soft: dim, whoosh, enemy hops forward).
- Bottom: the land's path as a slim bar with 10 stops (done with stars, now glowing, locked), tapping a stop walks there or changes area; arrows at the screen edges for the next area; swipe works.
- Top: back, land name and "Song of Order: 6 of 9 friends freed", bard level and XP, mic chip. Magic book button.
- When something was just won: come back to this screen with the freed friend cheering, stars flying in, the next enemy waking up (noise flash). This moment matters.
- Music: `Music.play({ score: (freed ? 'free_' : 'lost_') + land })` (songs already exist): a lonely music box while the land has lost its song, the full Great Song after it is free. Areas of a freed land have friends dancing on the beat.
- Portrait and phones: the scene is cropped to the width around the bard; everything reachable by the bar and arrows.

## 2. The lands of Melodia (`Worlds.open()`)
Eight postcards on a dark blue table: each shows the land's first scene cropped, name, style, what it teaches in one line, stars, the emblem of its Great Song (glowing when freed), locked ones faded with "Free the Bamboo Isles first". The next one to play is largest or marked. A line of seven song crystals fills as songs come home. On iPad all eight visible without scrolling (4x2), portrait 2x4, phones a swipe list.

## 3. Songbook (`Songbook.open()`)
The Great Songs won so far (and the Song of Order from the start as a first piece): each a page with emblem, title, level, best stars, "Listen" (plays `free_<land>`) and "Perform": `Play.concert`: stage scene (`neon2` or the land's third scene), the bard in the middle, friends in the front rows, sheet music large at the bottom, band; afterwards the band plays the reprise, applause, bow, stars, and the honest numbers (notes right, in time). This is where a student plays a real little piece from beginning to end.

## 4. Practice (`Practice`)
Rebuild the old wall of buttons as three clear doors:
- **Today** (`daily.js`): five minutes: 5 short phrases made for this bard: two at the reading level, one with the trickiest notes, one with the weaker hand, one a step harder; a gentle warm-up in `wait` mode for beginners. One tap to start. Afterwards: what went well, one tip (`Coach.after`), a stamp on this week's seven-day row. Missing a day is never punished: say "3 days this week", not "streak lost".
- **Read** (free practice): choose level (1 to 6 with names), hand, beats in a bar (4 or 3), how long (1, 2, 4 bars), style of the band, speed; ways to read: "With the band", "Wait for me", "Rhythm only", "Look ahead" (played bars fade). Remember the last choice. Shows a coach line before (`Coach.look`) and after each phrase.
- **Tricky notes**: the staff with this bard's difficult notes, and practice made of them (fix the old bug: the selection was lost because `prGo` cleared `Practice.favour`).
`Practice.warmUp(world, node)` still works (from the defeat screen), `Practice.micInfo/paintLive/timing` are used by `ui.js` and the setup screen: keep the functions, the microphone and timing cards move to the setup screen (`Setup.open()` when it exists, a button here).
Keep the screen calm: a painted scene behind, one panel, large staff.

## 5. Progress (`Report.open()`): for the student, a parent and a teacher
- Top: reading level as a ladder of six steps with the current one lit and what comes next; minutes and days this week; notes read.
- "Right hand 92%, left hand 78%", "In time 85% (a little early)", staff picture with every note coloured AND marked (tick, dot, cross), rhythm words and keys that are strong or weak, the three things to work on next, each with a "Practise" button that starts exactly that.
- A two-week chart of minutes.
- "Share with your teacher": a clean one-page summary (name, dates, level, accuracy per hand, tricky notes, minutes): `navigator.share` if possible, else copy text, plus a printable view (white, `window.print`). No data leaves the device unless the person shares it: say so.
Data: `Skill.summary()` (falls back to `Skill.list()`, `Skill.tricky()`, `Store.d.days`).

Check every screen at the four sizes with a new bard, a half-way bard and a finished bard (write a small test page function that fills `Store.d`).
