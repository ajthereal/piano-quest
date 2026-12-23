# Licences of things we did not make

## Instrument recordings (`assets/orchestra`)
Cut into single notes, tuned and encoded again as MP3 by `tools/orchestra/build.py`.

| Library | By | Licence | Where from |
|---|---|---|---|
| VSCO 2 Community Edition (VS Chamber Orchestra) | Versilian Studios | CC0 (public domain) | github.com/sgossner/VSCO-2-CE |
| VCSL, Versilian Community Sample Library | Versilian Studios | CC0 | github.com/sgossner/VCSL |
| Virtuosity Drums | Versilian Studios and contributors | CC0 | github.com/sfzinstruments/virtuosity_drums |
| Fluid (R3) General MIDI SoundFont | Frank Wen | CC BY 3.0 (creativecommons.org/licenses/by/3.0/). Changed: cut, tuned, re-encoded | github.com/gleitz/midi-js-soundfonts |

CC BY 3.0 requires the credit for Fluid R3: the author, the licence and that we changed it. Keep it on the Credits screen.

## Recordings the microphone's ear learned from (`js/audio/ear-data.js`)
Not in the game. Only measurements of them (34 numbers for each note) went into the small decision trees, made by `tools/ear`: a Steinway from VCSL (CC0), and the pianos of Fluid R3 (CC BY 3.0), MusyngKite and FatBoy (both CC BY-SA 3.0) from github.com/gleitz/midi-js-soundfonts.

## Fonts
- **Jersey 15** (the pixel font, by The Soft Type Project Authors) and **Nunito** (`assets/fonts`): SIL Open Font License 1.1, texts in `JERSEY-OFL.txt` and `NUNITO-OFL.txt`.
- **Bravura** music font outlines in `js/music/glyphs.js`: SIL Open Font License 1.1, text in `BRAVURA-OFL.txt`.

The store copy carries the licence texts in `www/licenses/`.

## Code
- **Capacitor** by Ionic (App Store build only): MIT.
- The note detector is our own, first written for Cat-Piano. The digital piano part uses Apple's CoreMIDI and CoreAudioKit.
- The game uses no other code libraries. Songs, sprites, scenes, story and code were made for Piano Quest.

## Where players see the credits
`credits.html`, opened from Settings (with Privacy and Help). `privacy.html` is next to it.
