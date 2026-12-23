# For every builder on Piano Quest v3

Piano Quest is a pixel JRPG that trains piano sight reading (plain JavaScript, no build step). We are turning a home project into a product a piano teacher would pay for. READ `docs/DESIGN.md` FIRST: it is the contract.

Working rules
- Work only in your own git worktree and branch (given in your task). Commit there often with short messages. Never push, never touch other branches, never merge.
- Edit only the files your task says you own. If you need something elsewhere, write it in your final report (exact file, exact change), do not do it, except a one-line guard that is clearly harmless.
- Style of the code: like the existing files: `'use strict'`, global consts, short, commented in plain English, no libraries, no network calls except our own files. Keep it compact but readable. Every text a player sees is simple, warm, short English that a 7-year-old can read; no jargon, no emoji, no dashes used as decoration.
- Save keys and the ids of lands and battles never change (real children's progress). New save fields get a default in `Store.fresh()`; if `js/core/store.js` is not yours, read them with a fallback (`Store.d.read || 1`).
- Anything that can fail says so in one plain sentence on screen, never silently.
- Original work only: nothing that reminds people of a known game, character, logo or tune.
- Devices: iPad landscape 1180x820 first, portrait 820x1180, iPhone 390x844 and 844x390. Touch targets 44 px or more; text 14 px or more on phones, 16 px or more on iPad.
- Test in a real browser: Playwright for Python with `executable_path='/usr/bin/google-chrome'`, args `['--no-sandbox','--mute-audio','--autoplay-policy=no-user-gesture-required']`. Serve your worktree on YOUR port (given in your task) with `python3 -m http.server PORT` (or copy /home/claude/work/serve.sh). `?dev` opens every land. Only two CPU cores are shared by several builders: run one browser at a time, short runs, no video. LOOK at your screenshots (Read the png) and be your own strict critic: at least two rounds of look, list what is ugly or unclear, fix.
- The network only reaches GitHub, npm and pip. Do not try other sites.
- Do not stop to ask questions: take the most sensible decision and note it in the report. Finish the whole task; if you run low, finish the most important parts properly and say honestly what is missing.
- Final report: under 200 words. What works (tested how), what is weak or unfinished, contract changes others must know, files others must change. No praise.
