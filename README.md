# Piano Quest

A pixel JRPG that trains piano sight reading. The Noise King stole all the music; a young bard wins it back by reading notes on the staff and playing them in time with the band, on a real piano (microphone), a digital piano (cable or Bluetooth) or on-screen keys.

Plain JavaScript, no build step for the web, no libraries. The design is in `docs/DESIGN.md`.

## Folders
| Folder | What is in it |
|---|---|
| `js/core`, `css` | saves and bards, the stage, effects, interface |
| `js/audio` | sound, the recorded orchestra, microphone and note detector, digital piano |
| `js/music`, `js/learn` | theory, phrase writer, staff drawing, band, songs, reading ladder |
| `js/battle`, `js/screens`, `js/data` | battles, one file per screen, lands, story, scenes |
| `assets` | sprites, scenes, instruments, fonts, interface art |
| `studio.html`, `js/studio` | the Composer Studio (hidden, never in the store copy) |
| `ios`, `docs/APP_STORE.md`, `docs/store` | the App Store app, how to publish, store texts |
| `tools`, `tests` | checks, simulator, makers of art and sound |

## Run
`npm start`, then open http://localhost:8123. `?dev` opens every land.

## Test
`npm test` runs `tests/*.cjs` and the score audit, builds `www/` and checks it. The last step starts the store copy in Chrome when Python with Playwright and Chrome are there.

## App
`npm run www` makes the store copy. `npm run ios` also copies it into the Xcode project. GitHub Actions builds the app (`.github/workflows/ios.yml`).

## Add a song
Songs are in `js/music/songs.js`: copy one in `BAND_SONGS` (meter, mode, form with chords, styles), then name it in the land's `songs` in `js/data/worlds.js`. Listen with `node tools/score_audit.cjs <song id>` for clashes.

## Add a scene
Paint five 480x270 layers (sky, far, mid, near, fg) with a script in `tools/pixel/scenes`, save them in `assets/scenes/<id>/`, and add the id to `js/data/scenes.js`.

## Add a sprite
Make a sheet with one row per animation, put it in `assets/sprites/`, and list it in `assets/manifest.json` (frame size, rows, frame times). Enemies face left.

## Stats and reports
`js/core/stats.js` sends anonymous daily totals (level started, won, lost, left early, errors) and the player's own "Report a problem" notes to the Supabase Edge Function `piano-quest` (source in `server/piano-quest`). No names or ids, ever. Players switch it off in Settings, About. Local copies, `?dev` and test browsers send nothing. `stats.html` reads it all with a private key in its link (`#k=...`); it is not part of the store copy.

## Rules
- Save keys (`pianoQuest.bards`, `pianoQuest.bard.<id>`) hold real players' progress. Never rename them, or the ids of lands and battles. No real person's name belongs in this repo.
- Battle numbers live in `js/battle/rules.js`; after a change run `node tools/sim.cjs` and `npm test`.
- After changing a script or style, raise `?v=` in the html files and `version` in `js/config.js`.
- A Studio export goes in with `node tools/import-studio.cjs export.txt`.
