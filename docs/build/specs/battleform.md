# Task: battles that are one continuous song, and a fair, exact judge

Read /home/claude/work/specs/common.md, then `docs/DESIGN.md` sections 2, 4, 5, 6. Port 8142.
You own: `js/battle/engine.js`, `js/battle/play.js`, `js/battle/rules.js`, `js/audio/mic.js`, `js/audio/detector.js` (only to pass information on), `tools/sim.cjs`, new `tests/battle.cjs` (`tests/run.cjs` is shared: only change tests about your files, and make the flaky "tricky notes" test seeded with `Composer.setRandom`). In `js/battle/battle.js` and `arcade.js` make only the small changes needed for the new calls (another builder owns their look).
Read `js/music/band.js` (its header comment and `Band.start/spec/bar`): it is new and expects the bar specs of DESIGN section 4. Do not change band.js or songs.js; report wishes.
Another builder is rewriting `js/music/compose.js`, `staff.js`, `worlds.js` at the same time to the interface in DESIGN section 2 (`Composer.compose({level, hand, meter, ...})`, node dials `level, hand, meter, stage, rank`, `Reading.of(node)`). Write your code against that interface. Until it is merged, put a thin temporary adapter in ONE place (top of engine.js, marked `// ADAPTER: remove after the reading engine is merged`) that maps level/hand to the old tier and reads old nodes, so your worktree runs and tests pass now.

## A. Plan (engine.js): the form of DESIGN section 4
The old Plan put 1 or 2 bars of song between the player's bars, always restarting: it sounded stitched. Now the song's form runs on through everything.
- Implement the cycles of the table for stages 1 to 5 and phrase lengths 1, 2, 4. `form` advances by one for every bar except the 2-bar vamp of stage 1 with 2-bar phrases (there: chords of the last answer bar again, then the dominant: `V7` in major and minor, or `V7sus4 V7`).
- The player's bars (`mode: 'listen'`) keep their place in the form (the tune drops out, the band goes on underneath by itself). The phrase is written over exactly those bars' chords. Chords that are too colourful to read over are replaced for BOTH the phrase and the band in that bar (`chordSyms`): bVI and bVImaj7 -> vi, iv -> IV (major songs), bVII -> V, bII -> ii (major) or iv (minor), II7 -> ii, VI7 -> vi, slash bass stays; half-bar pairs are handled one by one.
- `answer` bars are `mode: 'band'` (band plays the tune). `read` = `mode: 'vamp', reading: true`; `count` = `mode: 'count', countIn: true`. In stages 2 and 3 the phrase appears where the table says (stage 2: at the start of the count bar; stage 3: at the start of the last 2 band bars, or the only one). Stage 4: the next phrase shows one bar before it starts; stage 5: two bars before.
- Intro: 2 bars (guardians 4) before form bar 0 of the first cycle: the band plays the last bars of the form; the first phrase is already visible in the last intro bar(s) so that stage 1 has its read and count bar.
- Pass `motif` (from the song, or a random 1-2 bar piece of the lead at this place of the form), `prev` (the phrase before) and `avoid` (last 60 sigs; keep them across battles of one session) to the composer.
- Changing magic still rewrites a phrase (`recast`); call `Band.forget(bar)` if a planned bar changed.
- The gentle help (`drop`) lowers the density first, then one level (never below 1, never another clef or hand in the middle of a battle), and goes back up when things go well.
- `onBandStart(spec, bar)` fires at the first answer bar of a cycle with `spec.meter` and `spec.attack` (default 2; 1 when the answer is only one bar in 3/4).

## B. Meter everywhere
Every `4` that means "beats in a bar" becomes the song's meter (Plan, Judge, Play, beat lights, scrolling window, page layout). The beat lights show 3 or 4 pips. The scrolling view asks `Staff.strip` for as many bars as fill the width.

## C. Judge: exact and fair
- On-screen keys and MIDI: the exact octave counts. Right letter in the wrong octave = new grade `octave`: half credit, message "Right letter, one octave too high/low".
- Microphone: the listener sometimes hears an overtone, so the wrong octave counts as `octave` only when the detector is sure (`why === 'attack'` and clarity >= 0.93), else it is accepted as right. Pass `{ clarity, why }` from mic.js.
- Two notes at once: a wrong key from the on-screen keys or MIDI is remembered (`heard`) and shown; one hand right = `half` with which hand was missing (`e.missing = 'left'|'right'`).
- Keep what was praised: generous windows, no punishment for a ringing note, a missed note never blocks the next. Add `dt` for all graded notes so the coach can see rushing or dragging. Long notes: remember when the next key came (cheap rhythm hint) if possible with tap and MIDI.
- `stats()` also returns `octave`, `early`, `late`.
- `Play.input` accepts sources `mic`, `tap`, `midi`. New: `js/audio/midi.js` (yours): Web MIDI when the browser has it (`navigator.requestMIDIAccess`), and a bridge `window.PQMidi` for the native iPad app (events `note` with midi number, velocity, time), hot-plug, one plain status line (`Midi.state`, `Midi.label()`), never an error on iPhone Safari where it does not exist. Playing on MIDI hides the on-screen keys (`keysWanted()` lives in `js/core/ui.js`: report the one-line change).

## D. Play: page and scroll views, new modes
- `cfg.names` may be true, false or 'auto' (then `Reading.names` decides per note, if it exists). Call `Staff.ghost` for wrong notes when it exists. `cfg.finger` true: finger number on the first note.
- Words after a note: Perfect, Good, Early, Late, One hand (say which), Octave, Miss, Wrong note.
- `cfg.def.script`: a fixed list of phrases (used by Concert): `{ title, intro, parts: [{ ph, chords }...], reprise: 8 }` = 2 bars intro, then the player performs the whole tune (page view, all bars visible as real sheet music, 4 bars a row on iPad, 2 on phones, the row being played highlighted), then the full band plays it back (`Band.level(3)`) while `cfg.onReprise` fires, then `cfg.onEnd(stats)`. Provide `Play.concert(landId, opts)` that builds it from `GREAT_LINES` / `BAND_SONGS['free_' + land]` for the bard's reading level: level 1: the plain Song of Order in C for the right hand (its notes are five-finger); other lands: their Great Song in the key and hand of the land; hand `B` adds the bass line in half or whole notes.
- Practice modes: `cfg.mode: 'band' (default) | 'wait' | 'rhythm'`. `wait`: no clock: the current note is highlighted, the music goes on only when the right key is played (no band, soft drone or nothing); for the very first steps of a beginner. `rhythm`: only the rhythm counts, any key.
- `cfg.cover`: played bars fade away (reading ahead).
- `spellHead()` pips follow the meter.
- When a battle is left in the middle nothing may throw (guard `#staffBox`).

## E. Balance (rules.js, sim.cjs)
The turn length and the number of notes per phrase change with the new dials: rebuild `Rules.phrases` / `enemyHp` so a normal battle takes about 2 to 3 minutes and a guardian 4 to 5 at the given tempo; a bard who plays 70% right with magic wins most first tries, 60% wins about half on normal, 45% wins on gentle; never a fight of more than 7 minutes. `half` and `octave` do half damage. XP must stay exactly as before for every old battle (use `node.rank` where `tier` was). Extend `tools/sim.cjs` to print minutes per battle for all 80 battles and win rates per challenge. Fix: the defeat text must never say "had only 100% left".
A short 'boss phase' idea to implement if simple: when a guardian drops under half, `Band.level(3)` (already called) and its next BIG attack comes one turn earlier.

## Tests
`tests/battle.cjs`, seeded: for all 80 battles and all stages: the form never skips a bar, phrase starts fall on bar 0 mod 4 of the form (except where the table says otherwise), phrase chords equal the band's chords, meters, the judge's note times increase, octave rules for each source, script plan. A long simulated battle in Chrome (a bot that plays) on five different lands: no console errors, and the band's scheduled bars follow the plan.
