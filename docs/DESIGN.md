# Piano Quest v3: the design

One sentence: **a pixel JRPG that a piano teacher would recommend, because it really trains sight reading, with music good enough to listen to on its own.**

Players: piano students from about 6 to adult, on an iPad on the music stand (landscape 1180x820 first, portrait 820x1180, iPhone 390x844 and 844x390). They play their real piano (microphone), a MIDI keyboard, or the on-screen keys. Everything on screen is in English, short words, no jargon a 7-year-old cannot read.

## 1. Rules that never change
- Save keys `pianoQuest.v1`, `pianoQuest.v1.jasmine`, `pianoQuest.profiles`, `pianoQuest.device`, `pianoQuest.who`, `pianoQuest.studio` and the ids of lands and battles. Real children's progress lives there. New fields are fine; `Store.fresh()` gives them a default.
- Plain scripts, no build step, no network calls except our own files. Every file is `'use strict'` and defines global consts, like the existing code. All text for players goes through short English sentences.
- Anything that can fail (mic, sound, saving, loading) says so in one plain sentence on screen.
- The Composer Studio stays secret: no button, no hint.
- Original work only: no known characters, tunes, logos or fonts we may not sell.
- The store edition (`?store`) never shows a family name.

## 2. The reading ladder (`js/music/compose.js`)
Two dials, not one list. **LEVEL** = how much music vocabulary; **HAND** = which hands read.

| Level | Name on screen | Notes | Rhythm |
|---|---|---|---|
| 1 | First five notes | C position | quarter, half, dotted half, whole |
| 2 | New positions | C, G and F positions | + eighth pairs |
| 3 | One octave | an octave, keys C G F | + 3/4 time |
| 4 | Dots, rests, minor keys | + D, B flat, A/E/D minor, a few accidentals | dotted quarters, rests |
| 5 | Syncopation, more keys | + A, E flat, G/B minor, ledger lines | ties, off-beats |
| 6 | Fast notes, all keys | + E, A flat, C minor, wide leaps | sixteenths |

Hands: `R` right (treble), `L` left (bass), `A` hands take turns (grand staff, one melody that moves between the hands), `B` hands together.

A battle has `level`, `hand`, `meter` (beats per bar, 4 or 3), `stage` (reading time, 1 to 5), `bars`. The bard's reading level `Store.d.read` (1 to 6, set by the level check, changeable any time) shifts every battle: `Reading.of(node)` returns the real `{ level, hand }`.

## 3. Lands (`js/data/worlds.js`)
| Land | Style | What is new for the reader |
|---|---|---|
| Melody Meadow | classical | right hand, then left hand, then hands take turns, C position |
| Bamboo Isles | Japanese fusion | G and F positions, eighth notes |
| Neon Alley | jazz | one octave, swing, trading with the band, a jazz waltz (3/4) |
| Carnival Coast | latin | minor keys, dots, rests, a few sharps and flats |
| Volcano Stage | rock | reading ahead while you play |
| Frost Cathedral | baroque | hands together, slowly, minuet in 3/4 |
| Starlight Arcade | chiptune | hands together, the left hand moves |
| Noise King's Castle | orchestra and choir | the scrolling chart, everything at once |

Each land: 3 areas of 3 battles, then the guardian (area 3). After the guardian falls the land's **Great Song** comes back and the player performs it with the band (`Concert`).

## 4. The music idea
The seven Great Songs are seven parts of ONE song, "The Song of Melodia". They share one 8-bar chord progression, so in the ending all of them sound together. Title music and victory use the same theme. A guardian's battle music is its own Great Song twisted into minor. A battle never stops being a song: the band keeps one form running and the player's phrase takes the melody for some of its bars.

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
Also: `mount` takes `px()` (wanted css pixels per scene pixel), `watch` (an element whose size changes re-lay the stage), `onLayout()` and `onResize()`; `Stage.layout()`, `Stage.worldX(cssX)`. Actors have `x`, `h`, `sq` (1 = standing, less = kneeling). `FX.bolt` also takes `ramp, ms, delay`; more effects: `FX.charge(actor, ms)`, `FX.gather(actor, magicId)` then `FX.release(to, onHit)`, `FX.rise()`, `FX.drop()`, `FX.fizzle(actor)`, `FX.dud(actor)`, `FX.burst(actor)`, `FX.notes(actor, n)`, `FX.spray(x, h, ramp, n, speed, life)`, `FX.after(ms, fn)`; `FX.song(id, from, to)` returns the ms until it strikes. Text uses the 5x7 alphabet in `fx.js` (capitals). The Stage unmounts itself when its canvas leaves the page. No pitched sound is played while the mic is on and the player's notes are due.

Scenes: `js/data/scenes.js` lists `SCENE_ART[id] = { ground, layers: [...], par: [...], ambient, top, bottom }`; pictures are `assets/scenes/<id>/<layer>.png` (sky, far, mid, near, fg). `top` and `bottom` are the colours that continue the picture above and below. Ids are the land's areas: `meadow1..3`, `bamboo1..3`, `neon1..3`, `coast1..3`, `volcano1..3`, `frost1..3`, `arcade1..3`, `castle1..3`, plus `title`. If a scene is missing, the old background (`bg_*`) is drawn as one layer.

## 6. Battle screen
Full-screen scene. Top: pause, area name, mic. Name plates in the top corners, never over a character. A one-line message between them. Characters stand in the middle, whole bodies visible. Below: gems and magic buttons in one row, then the sheet of music (as large as possible: it is the point of the game), then on-screen keys only when needed. Hits land on the beat: hit-stop, spark, number, shake for big ones. Colour is never the only sign: a right note gets a small star, a wrong one a cross and a ghost of the note that was played.

## 7. Look
Pixel characters and scenery; calm night-blue and gold interface like an old storybook.
Tokens: ink `#17122b`, panel `#241b45`, panel light `#3a2d6b`, line `#f3e3b3`, gold `#ffcf5c`, gold dark `#b9771a`, paper `#fbf5e4`, text `#f7f1ff`, muted `#b9aee0`, good `#2fa55a`, bad `#d6383f`, info `#5cc8ff`.
Fonts (in `assets/fonts`, OFL): **Pixelify Sans** for titles, numbers and buttons, **Nunito** for reading text. Touch targets 44px or more. Text at least 14px on phones, 16px on iPad.
Scenery light: one clear light source per scene, cool shadows, warm lights, each depth plane paler than the one in front, shapes in clusters (never single-pixel noise), dark framing shapes only at the edges.

## 8. Who writes what
- `js/music`, `js/audio`, `js/battle/engine.js`, `play.js`, `rules.js`, `js/data/worlds.js`, `js/learn`: music and teaching.
- `js/core/stage.js`, `fx.js`, `ui.js`, `icons.js`, `js/battle/battle.js`, `arcade.js`, `css/base.css`, `css/battle.css`: stage and battle.
- `js/screens/*`, `css/screens.css`: all other screens.
- `tools/pixel/scenes`, `assets/scenes`, `js/data/scenes.js`: scenery.
