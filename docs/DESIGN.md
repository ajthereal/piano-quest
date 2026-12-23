# Piano Quest v3: the design

One sentence: **a pixel JRPG that a piano teacher would recommend, because it really trains sight reading, with music good enough to listen to on its own.**

Players: piano students from about 6 to adult, on an iPad on the music stand (landscape 1180x820 first, portrait 820x1180, iPhone 390x844 and 844x390). They play their real piano (microphone), a MIDI keyboard, or the on-screen keys. Everything on screen is in English, short words, no jargon a 7-year-old cannot read.

## 1. Rules that never change
- Save keys `pianoQuest.bards`, `pianoQuest.bard.<id>`, `pianoQuest.settings`, `pianoQuest.now`, `pianoQuest.studio` and the ids of lands and battles. Real players' progress lives there. New fields are fine; `Store.fresh()` gives them a default.
- Plain scripts, no build step, no network calls except our own files. Every file is `'use strict'` and defines global consts, like the existing code. All text for players goes through short English sentences.
- Anything that can fail (mic, sound, saving, loading) says so in one plain sentence on screen.
- The Composer Studio stays secret: no button, no hint.
- Original work only: no known characters, tunes, logos or fonts we may not sell.
- There is one edition for everybody. Nobody is known at the start, and no real person's name is in the code.

## 2. The reading ladder (`js/music/compose.js`, `js/learn/reading.js`)
Two dials, not one list. **LEVEL** = how much music vocabulary; **HAND** = which hands read.

| Level | Name on screen | Notes (right hand / left hand) | Keys | Rhythm |
|---|---|---|---|---|
| 1 | First five notes | C4-G4 / C3-G3 | C (minor songs: Am, five notes from A) | quarter, half, dotted half, whole |
| 2 | New positions | five notes from the key note: C4-G4, G4-D5, F4-C5 / C3-G3, G2-D3, F2-C3 | C G F (Am) | + pairs of eighths |
| 3 | One octave | C4-F5 / E2-C4, a phrase spans at most an octave | C G F (Am Dm) | + four eighths in a row |
| 4 | Dots, rests, minor keys | A3-G5 / E2-D4, a few accidentals, raised 7th in minor | G F D Bb, Am Em Dm | + dotted quarters, rests |
| 5 | Off-beats, more keys | A3-B5 / C2-E4 (ledger lines) | + A Eb, Gm Bm | + ties, off-beats |
| 6 | Fast notes, all keys | G3-C6 / C2-F4, leaps up to an octave | + E Ab, Cm | + sixteenths |

Off-beats (a note of a beat or longer that starts between the beats) never appear below level 5, in any style; jazz below that swings with pairs of eighths.

The Great Songs print slurs, dynamics, hairpins and a tempo word (`GREAT_SLURS`, `GREAT_MARKS` in `songs.js`). They are never judged. A phone on its side with keys showing keeps only the slurs.

3/4 time can appear at any level (a battle says so). Hands: `R` right (treble), `L` left (bass), `A` hands take turns (grand staff, one melody that moves between the hands, the resting hand shows rests), `B` hands together.

```js
Composer.LEVELS[1..6] = { name, about, major: [...], minor: [...] }      Composer.HANDS.R = { name: 'Right hand', clef: 'treble' } ...
Composer.keysFor(level, mode)            // 'major' | 'minor' -> key names
Composer.compose({ level, hand, key, bars, meter, chords, style, density, cadence, motif, prev, favour, avoid, taste, tries })
  -> ph { key, bars, meter, beats, clef: 'treble'|'bass'|'grand', hand, level, swing, style, rh, lh, events, chords, cadence, score, sig }
```
`chords`: one string per bar. `motif`: a piece of the song's tune (`'0/1 4/2 2/1'`, scale steps / beats): some phrases grow out of it. `prev`: the phrase before (some phrases answer it). `sig`: text that is equal only for the same phrase; `avoid`: a list of sigs not to repeat. Notes and events look as before. `ph.tier` no longer exists; old saved phrases (tier 1..6) become level/hand 1R 3R 3R 4R 3L 3B.

A battle node has `level, hand, meter (4 or 3), stage (1..5), bars, density, bpm, song?` and `rank` (the old tier, used only for XP so nobody's level changes). The bard's reading level `Store.d.read` (1 to 6, default 1, set by the level check, changeable any time) shifts every battle:

```js
Reading.of(node) -> { level, hand, meter, stage, bars, density }   // level = node.level + read - 1 (1..6); from read 3 on, 'A' becomes 'B'
Reading.title(dials) -> 'Level 2 · Left hand'     Reading.chips(dials, key) -> ['Bass clef', 'G position', 'Eighth notes', '3 beats in a bar']
Reading.news(world, i) -> one short sentence about what is new in this battle, or ''
Coach.look(ph) -> { start: 'Start on E with finger 3', key: 'F major: play every B as B flat', move: 'Mostly steps' }   // before playing
Coach.after(rec, stats) -> one short, true sentence about this phrase ('You played F where E was written: E is the bottom line.')
Reading.names(note) -> true when the note's name should be printed (Store.d.names: 'auto' | true | false; auto fades each note out after 4 right answers)
```

## 3. Lands (`js/data/worlds.js`)
| Land | Style | What is new for the reader | Battles 1-3, 4-6, 7-9, guardian |
|---|---|---|---|
| Melody Meadow | classical | right hand, left hand, hands take turns, three beats in a bar | 1R 1R 1R(2 bars), 1L 1L(2) 1A(2), 3/4: 1R 1L 1A, guardian 1A |
| Bamboo Isles | Japanese fusion | G and F positions, eighth notes | 2R 2R 2L, 2L 2A 2A, 2R 2L 2A (4 bars), guardian 2A |
| Neon Alley | jazz | one octave, swing, trading with the band, a jazz waltz | 3R 3R 3L, 3L 3A 3A, 3/4: 3R 3L 3A, guardian 3A (4 bars) |
| Carnival Coast | latin | minor keys, dots, rests, a few sharps and flats | 4R 4R 4L, 4L 4A 4A, 4R 4L 4A, guardian 4A (4 bars) |
| Volcano Stage | rock | reading ahead while you play | the same dials as the coast, stage 4 |
| Frost Cathedral | baroque | hands together, slowly, a minuet in 3/4 | 1B 1B 1B, 2B 2B 2B, 3B 3B 3B, guardian 2B in 4/4 |
| Starlight Arcade | chiptune | hands together, the left hand moves | 2B 2B 2B, 3B 3B 3B, 3B 3B 3B, guardian 3B |
| Noise King's Castle | orchestra and choir | the scrolling chart, everything at once | 3B 3B 3B, 4B 4B 4B, 4B 4B 4B, guardian 4B |

One rule: a battle adds one new thing at most.
Each land: 3 areas of 3 battles, then the guardian (area 3). After the guardian falls the land's **Great Song** comes back and the player performs it with the band (`Concert`).

## 4. The music idea
The seven Great Songs are seven parts of ONE song, "The Song of Melodia". They share one 8-bar chord progression, so in the ending all of them sound together. Title music and victory use the same theme. A guardian's battle music is its own Great Song twisted into minor. A battle never stops being a song: the band keeps one form running and the player's phrase takes the melody for some of its bars.

**The form of a battle** (`Plan` in `js/battle/engine.js`). The song's form (`Band.formLen()` bars, groups of 4) runs on and on. A cycle fills 4-bar groups (or half ones), the player has the FIRST bars of a group, the band answers in the others. Half of the time is reading and playing; only the slowest form gives a beginner three bars for every bar:

| Stage | 1-bar phrases | 2-bar phrases | 4-bar phrases |
|---|---|---|---|
| 1 Call and response | play, answer, read, count | play x2, answer, count (shown 2 bars before) | - |
| 2 Short read | play, answer (shown and counted in there) | play x2, answer, count | play x4, answer x3, count |
| 3 Trading | play, band | play x2, band x2 | play x4, band x4 (shown 2 bars before) |
| 4 Read ahead | 6 phrases, break x2 | 3 phrases, break x2 | 3 phrases, break x4 |
| 5 Scrolling chart | 10 phrases, break x2 | 5 phrases, break x2 | 3 phrases, break x4 |

A bar spec: `{ mode: 'band'|'vamp'|'count'|'listen', form: { sec, bar }, chordSyms, lh, avoid, reading, countIn, intro, brk, phrase, meter, attack }`. The phrase is written over the form's own chords at its bars. The intro is 2 bars (guardians 4) and leads into bar 1 of the form. One song = one meter (`song.meter || 4`).

**A battle theme** is 24 bars: A (8), B (8), C (4, the quiet bridge) and D (4, the build back to A). In a section, `dl` makes the band calmer or fuller than the fight is now, `lv` fixes it, `dyn` is the loudness, `nofill` leaves the drum fill out. A kit can be darkened with `tone` (dB above 2.4 kHz: guitars and harpsichord are sharp by nature). A part with `slow` plays only at that tempo or slower, so a beginner's slow fight still moves. `node tools/score_audit.cjs` finds clashes after every change of the score.

**How long a fight lasts**: `Rules.target`, about 105 seconds and three minutes for a guardian. The first three fights are shorter (`secs` in `worlds.js`). `node tools/sim.cjs` shows whether it is still fair.

## 5. The stage (`js/core/stage.js`)
Everything in the world is drawn on ONE low-resolution canvas (pixel scale `Stage.px`, always an integer, the same for scenery, characters and effects), scaled up with crisp pixels. HTML is only for the interface on top.
World units are scene pixels: scenes are 480x270, `ground` is the y of the line the characters stand on. x grows to the right, height above the ground is positive.

```js
Stage.mount(el, { scene, groundAt })      // groundAt: where the ground line sits in the element, 0..1 or a function
Stage.unmount(); Stage.scene(id, fadeMs); Stage.px; Stage.view() -> { x0, x1, w, h }
Stage.pan(x, ms); Stage.zoom(z, ms); Stage.shake(px, ms); Stage.freeze(ms); Stage.flash(color, ms); Stage.dim(0..1, ms)
Stage.ambient(kind)                       // petals fireflies rain snow embers bubbles dust stars bits confetti leaves mist, or null
Stage.beat = () => beat or null           // idle animations and bobbing lock to the music when it returns a number
const a = Stage.actor(id, { spr, x, flip, shadow, layer })
a.play(anim, { once, hold, beat }); a.moveTo(x, ms, anim); a.lunge(dx); a.hop(h); a.flash(color, ms); a.fade(to, ms)
a.noise(on)  // static around a monster under the spell     a.aura('shield'|'heal'|'song'|null)
FX.bolt(from, to, { kind, onHit }); FX.hit(actor, power); FX.slash(actor); FX.wave(from, to, onHit); FX.dome(actor, ms)
FX.heal(actor); FX.song(kind); FX.text(str, x, h, { color, size }); FX.confetti()
```
Also: `mount` takes `px()` (wanted css pixels per scene pixel), `centre()` (the css x where the middle of the picture should be; past its edges the picture goes on as in a mirror), `watch` (an element whose size changes re-lay the stage), `onLayout()` and `onResize()`; `Stage.layout()`, `Stage.worldX(cssX)`. Actors have `x`, `h`, `sq` (1 = standing, less = kneeling). `FX.bolt` also takes `ramp, ms, delay`; more effects: `FX.charge(actor, ms)`, `FX.gather(actor, magicId)` then `FX.release(to, onHit)`, `FX.rise()`, `FX.drop()`, `FX.fizzle(actor)`, `FX.dud(actor)`, `FX.burst(actor)`, `FX.notes(actor, n)`, `FX.spray(x, h, ramp, n, speed, life)`, `FX.after(ms, fn)`; `FX.song(id, from, to)` returns the ms until it strikes. Text uses the 5x7 alphabet in `fx.js` (capitals). The Stage unmounts itself when its canvas leaves the page. No pitched sound is played while the mic is on and the player's notes are due.

Scenes: `js/data/scenes.js` lists `SCENE_ART[id] = { ground, layers: [...], par: [...], ambient, top, bottom }`; pictures are `assets/scenes/<id>/<layer>.png` (sky, far, mid, near, fg). `top` and `bottom` are the colours that continue the picture above and below. Ids are the land's areas: `meadow1..3`, `bamboo1..3`, `neon1..3`, `coast1..3`, `volcano1..3`, `frost1..3`, `arcade1..3`, `castle1..3`, plus `title`. If a scene is missing, plain colours are drawn.

## 6. Battle screen
Full-screen scene. Top: pause, area name, mic. Name plates in the top corners, never over a character. A one-line message between them. Characters stand in the middle, whole bodies visible. Below: gems and magic buttons in one row, then the sheet of music (as large as possible: it is the point of the game), then on-screen keys only when needed. Hits land on the beat: hit-stop, spark, number, shake for big ones. Colour is never the only sign: a right note gets a small star, a wrong one a cross and a ghost of the note that was played.

What the fight shows (critic pass): a possessed enemy has a violet tint and static, which melts from the feet up when it is freed (`Actor.noise`). Under half health a guardian starts a second phase (`Battle.phase2`: scenery tint with `Stage.mood`, aura, sparks, red plate; calm effects keep only tint and plate) that clears to daylight on victory. Damage numbers add up beside the head (`Battle.damage`). The plate names only a BIG or dizzy turn. After a line the grade says "All 8!" or "6 of 8". The on-screen keys keep one range for the whole fight, which only grows (`Keys.ranges`), and are tall when the screen is the instrument.

**The first lesson** (`js/learn/lesson.js`): a new bard's first fight starts with five small steps on C D E against a sleeping enemy (waiting mode, no letter names, help only when needed). Bards who read some notes get one card and one line. Practice has "First lesson" to see it again.

## 7. Look
Pixel characters and scenery; calm night-blue and gold interface like an old storybook.
Tokens: ink `#17122b`, panel `#241b45`, panel light `#3a2d6b`, line `#f3e3b3`, gold `#ffcf5c`, gold dark `#b9771a`, paper `#fbf5e4`, text `#f7f1ff`, muted `#b9aee0`, good `#2fa55a`, bad `#d6383f`, info `#5cc8ff`.
Fonts (in `assets/fonts`, OFL): **Jersey 15** (family name `Quest`) for titles, numbers and buttons, **Nunito** for reading text. Touch targets 44px or more. Text at least 14px on phones, 16px on iPad.
Scenery light: one clear light source per scene, cool shadows, warm lights, each depth plane paler than the one in front, shapes in clusters (never single-pixel noise), dark framing shapes only at the edges.

## 8. Hearing the piano
Two ears listen to the same sound, every 25 ms (`js/audio/mic.js`).
- `js/audio/ear.js` knows the score. For every note that is due it asks one question: was this key struck just now? It answers from 34 numbers (loudness and rise of each overtone, the keys beside it, the octave below, the other hand) with small trees learned from recorded pianos (`ear-data.js`, made by `tools/ear`). Two looks in a row have to agree. Right notes only come from here.
- `js/audio/detector.js` hears any note. It finds wrong keys, and serves free playing and the set up.
- The judge waits 190 ms longer before it calls a miss when the microphone is on (`Judge.grace`), because an ear is sure only 0.1 s after the key.
Numbers to keep: 99% of the right notes, 98% with both hands, 9 of 10 wrong keys (`tools/ear/README.md`).

## 9. Who writes what
- `js/audio`, `js/music/band.js`, `songs.js`, `theory.js`: the band and the score.
- `js/music/compose.js`, `staff.js`, `phrasebook.js`, `js/learn`, `js/data/worlds.js`, `js/studio`, `css/staff.css`: reading and teaching.
- `js/battle/engine.js`, `play.js`, `rules.js`, `js/audio/mic.js`, `ear.js`, `tools/sim.cjs`: the battle form, the judge and the ears.
- `js/core/stage.js`, `fx.js`, `ui.js`, `icons.js`, `js/battle/battle.js`, `arcade.js`, `css/base.css`, `css/battle.css`: stage and battle.
- `js/screens/title.js`, `setup.js`, `check.js`, `story.js`, `chapter.js`, `settings.js`, `friends.js`, `magicbook.js`, `css/screens.css`: getting started, story and the small screens.
- `js/screens/map.js`, `practice.js`, `report.js`, `songbook.js`, `css/road.css`: the road, practice, progress, songs.
- `tools/pixel/scenes`, `assets/scenes`, `js/data/scenes.js`: scenery.
