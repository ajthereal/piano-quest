# How the microphone learned to hear a piano

`js/audio/ear-data.js` is made here, not by hand. The game's ear (`js/audio/ear.js`) turns the sound into 34 numbers for every
note that is due; many small yes/no trees decide from those numbers whether that key was struck. The trees were learned from
recordings that are made like this:

1. `fixture.py land index seconds name` plays a real battle in Chrome and records what comes out of the speaker, with the exact time of every note to play.
2. `virt.cjs` writes more phrases with the game's own composer, over those recordings.
3. `pianos.py` prepares six recorded pianos (Steinway from VCSL; FluidR3, MusyngKite, FatBoy grands, a bright and an out-of-tune upright from midi-js-soundfonts).
4. `mix.py set2.txt` (3, 4, 5) plays the phrases on those pianos, soft and loud, with right and wrong keys, in dry and echoing rooms, with the
   band leaking from the speaker, through good and poor microphones, and then through the game's own filter and limiter.
5. `feat.cjs` writes the numbers, `learn.py` tests rules on pianos and music they never heard, `export.py` writes `ear-data.js`.
6. `wait.cjs` tries waiting practice: every note taken once, none before it was played.
7. `run.cjs mix/*` is the exam: the whole chain (Mic, Ear, Det, Judge) with a virtual clock. `-v` shows every missed note.

Result on the unseen set 5: 99.6% of the right notes heard, 98.7% with both hands; about 9 of 10 wrong keys noticed; a note lights up 0.1 s after the key.
The sounds and recordings are not kept in this repository. `node tests/ear.cjs` is the quick check.
