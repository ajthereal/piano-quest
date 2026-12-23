/* ==== BAND: plays a score. One clock for a whole battle (or a map, or a scene) ====
   A song (js/music/songs.js) is written in scale steps and roman-numeral chords, so it plays in any key:
     { title, mode, meter, kit, style, form: [{ name, chords: ['I', 'V/7', ...], lead, counter, lv, dl, dyn, parts }] }
     lv: a fixed intensity for this section; dl: more or less than the fight has now; dyn: how loud
   Lead tokens: scale step from the tonic (0 = do, 7 = do above, -3 = sol below), # or b for a chromatic shift, /beats. r = rest.
   A KIT is an ensemble: parts (bass, chords, pad, counter line, lead) that join as the music gets more intense (level 0..3), and its drums.
   The plan says what each bar is for:
     band:   the full band plays the song                 vamp:   the band goes on softly without the tune (the player reads)
     count:  the count-in                                 listen: the player has the tune
   While the microphone listens, a "listen" bar has only mic-safe sounds; with keys, MIDI or headphones the band plays on underneath. */
'use strict';
const VEL = { X: 1, x: .74, o: .42, '.': 0 };
const KITS = {
  /* Melody Meadow: a toy-soldier march */
  classical: { name: 'Classical', g: 1.1, dg: .82, parts: [
    { r: 'bass', i: 'pizz', s: 'march', lo: 36, v: .8, to: 1 }, { r: 'bass', i: 'tuba', s: 'march', lo: 34, v: .74, from: 2 }, { r: 'bass', i: 'pizz', s: 'march', lo: 36, v: .6, from: 2 },
    { r: 'comp', i: 'pizz', s: 'oompah', n: 3, lo: 53, hi: 70, v: .5 }, { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 57, hi: 80, v: .34, from: 1 }, { r: 'pad', i: 'strings', n: 3, lo: 52, hi: 69, v: .3, from: 1 },
    { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 57, hi: 80, v: .36, to: 0, slow: 78 }, { r: 'pad', i: 'strings', n: 3, lo: 52, hi: 69, v: .26, to: 0, slow: 78 },
    { r: 'guide', i: 'horn', lo: 53, hi: 67, v: .4, from: 2 }, { r: 'comp', i: 'spic', s: 'ost8', n: 2, lo: 55, hi: 69, v: .5, from: 3 },
    { r: 'counter', i: 'bassoon', oct: -12, v: .55, from: 1 }, { r: 'lead', i: 'clarinet', v: .74, to: 1 }, { r: 'lead', i: 'flute', oct: 12, v: .6, from: 1 }, { r: 'lead', i: 'trumpet', short: 'tptstac', v: .72, from: 2 }, { r: 'lead', i: 'glock', oct: 12, v: .3, from: 2 }],
    drums: [{ triM: '....x.......x...' }, { msnareS: 'x..ox.x.x..ox.o.', bdrumS: 'x.......o.......', triM: '....x.......x...' }, { msnare: 'x..ox.x.x..oxoxo', bdrumS: 'X.......x.......', tamb: '....x.......x...' }, { msnare: 'X.oxx.x.X.oxxoxx', bdrum: 'X...o...X...o...', tamb: '..x...x...x...x.' }],
    fill: { msnare: '........xoxoxxXX', bdrumS: '........x...x...' }, safe: { hat: 'x...o...x...o...', tamb: '....x.......x...' } },
  /* Crystal Caverns: a music-box waltz */
  musicbox: { name: 'Music box', g: 1.3, parts: [
    { r: 'bass', i: 'pizz', s: 'waltz', lo: 38, v: .7 }, { r: 'comp', i: 'harp', s: 'waltz', n: 3, lo: 53, hi: 70, v: .4 }, { r: 'comp', i: 'celesta', s: 'arp8', n: 3, lo: 64, hi: 87, v: .26, from: 1 }, { r: 'pad', i: 'strings', n: 3, lo: 52, hi: 69, v: .28, from: 1 },
    { r: 'comp', i: 'celesta', s: 'arp8', n: 3, lo: 64, hi: 87, v: .24, to: 0, slow: 78 }, { r: 'guide', i: 'choir', lo: 55, hi: 69, v: .3, from: 2 }, { r: 'lead', i: 'mbox', oct: 12, v: .74 }, { r: 'lead', i: 'flute', v: .5, from: 1 }, { r: 'lead', i: 'strings', v: .5, from: 2 }, { r: 'comp', i: 'spic', s: 'ost8', n: 2, lo: 55, hi: 69, v: .42, from: 3 }],
    drums: [{ triM: '........x...' }, { tri: 'o...........', triM: '....o...o...' }, { tri: 'x...........', triM: '....x...x...', bdrumS: 'o...........' }, { tri: 'x...........', tamb: '....x...x...', bdrumS: 'X.......o...' }],
    fill: { chimes: 'x...........' }, safe: { hat: 'x...o...o...' } },
  /* Bamboo Isles: Japanese fusion, koto over a funk rhythm section */
  pentatonic: { name: 'Japanese fusion', g: .95, dg: .7, parts: [
    { r: 'bass', i: 'ebass', s: 'funk', lo: 28, v: .82 }, { r: 'comp', i: 'koto', s: 'koto', n: 3, lo: 53, hi: 77, v: .62 }, { r: 'comp', i: 'fm', s: 'stab', p: 'x..o..x...x.o...', n: 4, lo: 52, hi: 69, v: .42, from: 1 }, { r: 'pad', i: 'strings', n: 3, lo: 53, hi: 70, v: .24, from: 1 },
    { r: 'counter', i: 'strings', v: .4, from: 2 }, { r: 'lead', i: 'shaku', v: .88, g: 1.65 }, { r: 'lead', i: 'koto', oct: 12, v: .4, from: 2 }, { r: 'lead', i: 'flute', oct: 12, v: .5, from: 3 }, { r: 'comp', i: 'shami', s: 'riff16', n: 2, lo: 52, hi: 66, v: .42, from: 3 }],
    drums: [{ wood: 'x.....x.........', shakeD: 'o...o...o...o...' }, { kick: 'x.....x...x.....', side: '....x.......x...', hat: 'x.xox.x.x.xox.xo', woodL: '......o.......o.' }, { kick: 'X.....x...xo....', snare: '....X.......X..o', hat: 'xoxoxoxoxoxoxoxo', taiko: 'x...............' }, { kick: 'X..x..x...xx....', snare: '....X..o.o..X..o', hatH: 'x.x.x.x.x.x.x.x.', taiko: 'X.........x.....', taikoH: '..............xx' }],
    fill: { taikoH: '........x.x.xxxx', taiko: '........X.......', snare: '........oooox.xx' }, safe: { shakeD: 'x...x...x...x...', shakeU: '..o...o...o...o.', wood: '......x.......x.' } },
  /* Neon Alley: a small swing band */
  jazz: { name: 'Jazz', swing: .64, parts: [
    { r: 'bass', i: 'upright', s: 'walk', lo: 28, v: .84 }, { r: 'comp', i: 'piano', s: 'charleston', n: 3, lo: 50, hi: 67, v: .44 }, { r: 'guide', i: 'vibes', lo: 56, hi: 71, v: .4, from: 1 },
    { r: 'counter', i: 'mute', v: .46, from: 1 }, { r: 'lead', i: 'sax', short: 'saxstac', oct: 0, v: .84, g: 1.15 }, { r: 'lead', i: 'mute', harm: 1, v: .5, from: 2 }, { r: 'comp', i: 'tptstac', s: 'shout', n: 3, lo: 58, hi: 75, v: .5, from: 3 }, { r: 'comp', i: 'trombone', s: 'shout', n: 2, lo: 48, hi: 62, v: .5, from: 3 }],
    drums: [{ hatP: '....x.......x...', ride: 'x...x...x...x...' }, { ride: 'x...x..xx...x..x', hatP: '....x.......x...', kickS: 'o...o...o...o...', ghost: '.......o......o.' }, { ride: 'x...x..xx...x..x', hatP: '....x.......x...', kickS: 'o...o...o...o...', ghost: '..o....o..o....o', side: '............x...' }, { rideH: 'x...x..xx...x..x', hatP: '....x.......x...', kick: 'x.........x.....', snare: '....o..x....o..x' }],
    fill: { snare: '........x..xx.xx', ltom: '..........x.....', kick: '..............x.' }, safe: { ride: 'x...x..xx...x..x', hatP: '....x.......x...' } },
  /* Rooftop Moon: a jazz waltz */
  jazzwaltz: { name: 'Jazz waltz', swing: .62, parts: [
    { r: 'bass', i: 'upright', s: 'walk3', lo: 28, v: .82 }, { r: 'comp', i: 'piano', s: 'waltzjazz', n: 3, lo: 50, hi: 67, v: .44 }, { r: 'pad', i: 'strings', n: 3, lo: 53, hi: 70, v: .2, from: 1 }, { r: 'guide', i: 'vibes', lo: 56, hi: 71, v: .36, from: 1 },
    { r: 'lead', i: 'mute', v: .74 }, { r: 'lead', i: 'vibes', oct: 12, v: .34, from: 1 }, { r: 'lead', i: 'sax', harm: 1, v: .5, from: 2 }, { r: 'comp', i: 'trombone', s: 'shout', n: 3, lo: 50, hi: 66, v: .46, from: 3 }],
    drums: [{ ride: 'x...x...x...', hatP: '....x.......' }, { ride: 'x...x..xx...', hatP: '....x.......', kickS: 'o...........' }, { ride: 'x...x..xx..x', hatP: '....x.......', kickS: 'x.......o...', ghost: '......o...o.' }, { rideH: 'x...x..xx..x', hatP: '....x.......', kick: 'x.......x...', snare: '....o..x..o.' }],
    fill: { snare: '......x.xoxx' }, safe: { ride: 'x...x..xx...', hatP: '....x.......' } },
  /* Carnival Coast: bossa nova that grows into samba */
  latin: { name: 'Latin', g: .72, dg: .66, parts: [
    { r: 'bass', i: 'upright', s: 'bossa', lo: 29, v: .86, to: 2 }, { r: 'bass', i: 'ebass', s: 'samba', lo: 29, v: .8, from: 3 }, { r: 'comp', i: 'nylon', s: 'bossa', n: 4, lo: 50, hi: 68, v: .54 }, { r: 'pad', i: 'strings', n: 3, lo: 53, hi: 70, v: .22, from: 1 },
    { r: 'guide', i: 'vibes', lo: 56, hi: 71, v: .34, from: 1 }, { r: 'counter', i: 'accord', v: .42, from: 1 }, { r: 'lead', i: 'flute', oct: 12, v: .86, g: 1.5 }, { r: 'lead', i: 'steel', v: .66, g: 1.3, from: 2 }, { r: 'lead', i: 'trumpet', harm: 1, v: .5, from: 3 }, { r: 'comp', i: 'piano', s: 'montuno', n: 3, lo: 57, hi: 81, v: .46, from: 2 }],
    drums: [{ shakeD: 'x...x...x...x...', shakeU: '..o...o...o...o.', side: 'x.....x.....x...' }, { shakeD: 'xoxoxoxoxoxoxoxo', side: 'x..x..x...x..x..', kickS: 'x..xx..xx..xx..x', congaT: '..o...o...o...o.', congaO: '......x.......xx' }, { shakeD: 'XoxoXoxoXoxoXoxo', side: 'x..x..x...x..x..', kick: 'x..xx..xx..xx..x', congaT: 'x.o...o.x.o...o.', congaO: '......xx......xx', cow: 'x.......x...x...' }, { shakeD: 'XxxxXxxxXxxxXxxx', kick: 'x..xx..xx..xx..x', bdrumS: '....X.......X...', snare: 'x..x.x.xx.x.x.xx', tambS: 'xxxxxxxxxxxxxxxx', cow: 'x.x..x.xx.x.x..x' }],
    fill: { quinto: '........xx.xx.xx', congaO: '..........x..x..', snare: '........xoxxxxxx' }, safe: { shakeD: 'x.o.x.o.x.o.x.o.', cabasa: '..x...x...x...x.', clave: '................' } },
  /* Volcano Stage: two guitars, organ, bass and drums */
  rock: { name: 'Rock', g: .74, dg: .62, tone: -6, parts: [
    { r: 'bass', i: 'ebass', s: 'riff', p: 'x.x.xxx.x.x.xxx.', lo: 28, v: .88 }, { r: 'comp', i: 'mutegtr', s: 'chug', p: 'x.xxx.xxx.xxx.xx', lo: 40, v: .6, to: 1 }, { r: 'comp', i: 'dist', s: 'power', p: 'X.....X...X.....', lo: 40, v: .74, from: 1 }, { r: 'comp', i: 'dist2', s: 'power', p: 'X..X..X...X.x...', lo: 40, v: .74, from: 2 },
    { r: 'pad', i: 'rockorg', n: 3, lo: 53, hi: 70, v: .4, from: 1 }, { r: 'counter', i: 'strings', oct: 12, v: .4, from: 2 }, { r: 'lead', i: 'odlead', v: .86, g: 1.95 }, { r: 'lead', i: 'odlead', harm: 1, v: .56, g: 1.5, from: 3 }, { r: 'comp', i: 'spic', s: 'ost16', n: 2, lo: 53, hi: 68, v: .46, from: 3 }],
    drums: [{ hat: 'x...x...x...x...', kickS: 'x.......x.......' }, { kick: 'X.....x.x.......', snare: '....X.......X...', hatH: 'x.x.x.x.x.x.x.x.' }, { kickH: 'X.x...x.X.x.....', snareH: '....X.......X...', hatO: 'x...x...x...x...', ghost: '.......o.o......' }, { kickH: 'X.xxx.x.X.xxx.xx', snareH: '....X.......X..x', rideB: 'x...x...x...x...', crash: 'x...............' }],
    fill: { snareH: '........x.xxxx..', htom: '............x...', ltom: '..............xx', kickH: '........x...x...' }, safe: { hatO: 'x...x...x...x...', hat: '..x...x...x...x.', clap: '....x.......x...' } },
  /* Frost Cathedral: a minuet for harpsichord, recorder, oboe and strings */
  baroque: { name: 'Baroque', g: 1.4, tone: -5, parts: [
    { r: 'bass', i: 'harpsi', s: 'walkq', lo: 36, v: .62 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .42, from: 1 }, { r: 'comp', i: 'harpsi', s: 'figured', n: 3, lo: 52, hi: 69, v: .5 }, { r: 'pad', i: 'strings', n: 3, lo: 52, hi: 69, v: .26, from: 1 },
    { r: 'counter', i: 'oboe', v: .54, from: 1 }, { r: 'lead', i: 'recorder', oct: 12, v: .74, g: 1.15 }, { r: 'lead', i: 'harpsi', v: .48 }, { r: 'lead', i: 'strings', v: .5, from: 2 }, { r: 'guide', i: 'horn', lo: 52, hi: 67, v: .32, from: 3 }],
    drums: [{}, { sleigh: 'o...........' }, { sleigh: 'x...o...o...', timpani: '' }, { sleigh: 'x...x...x...', bdrumS: 'x...........' }],
    drums4: [{}, { sleigh: 'o.......o.......' }, { sleigh: 'x...o...x...o...' }, { sleigh: 'x...x...x...x...', bdrumS: 'x.......o.......' }],
    fill: {}, safe: { triM: 'o...........' }, safe4: { triM: 'o.......o.......' } },
  /* the Frozen Organist: full organ, choir and bells */
  organ: { name: 'Organ and choir', g: .9, dg: .8, tone: -3, parts: [
    { r: 'bass', i: 'organ', s: 'pedal', lo: 31, v: .8 }, { r: 'comp', i: 'organ', s: 'toccata', n: 3, lo: 55, hi: 77, v: .5 }, { r: 'pad', i: 'choir', n: 3, lo: 52, hi: 69, v: .44, from: 1 }, { r: 'comp', i: 'spic', s: 'ost16', n: 2, lo: 52, hi: 67, v: .5, from: 1 }, { r: 'bass', i: 'spic', s: 'ost', lo: 36, v: .55, from: 2 },
    { r: 'lead', i: 'organ', v: .86, g: 1.3 }, { r: 'lead', i: 'organ', oct: 12, v: .7, g: 1.1 }, { r: 'lead', i: 'trumpet', v: .7, g: 1.2, from: 2 }, { r: 'lead', i: 'tbell', v: .34, from: 2, strong: 1 }, { r: 'counter', i: 'horn', v: .5, from: 1 }],
    drums: [{}, { bdrumS: 'x.......o.......', sleigh: 'x...x...x...x...' }, { bdrum: 'x.......x.....x.', sleigh: 'x...x...x...x...', msnareS: '....x.......x.oo' }, { bdrum: 'X.....x.X.....x.', msnare: 'o.ooX.ooo.ooX.oo', taiko: 'X...............' }],
    fill: { msnare: '........oooxxxXX', bdrum: '........x...x...' }, safe: { sleigh: 'x...x...x...x...' } },
  /* Starlight Arcade: a sound chip with three voices and noise */
  chip: { name: 'Chiptune', g: .66, parts: [
    { r: 'bass', i: 'tri', s: 'octaves', lo: 36, v: .62 }, { r: 'comp', i: 'sq12', s: 'arp16', n: 3, lo: 58, hi: 82, v: .46 }, { r: 'counter', i: 'sq50', v: .5, from: 1 }, { r: 'guide', i: 'sq50', lo: 55, hi: 69, v: .34, from: 2 }, { r: 'lead', i: 'sq25', oct: 0, v: .92 }, { r: 'lead', i: 'sq50', harm: 1, v: .5, from: 2 }, { r: 'lead', i: 'glock', oct: 12, v: .3, from: 3 }],
    drums: [{ ch: 'x...x...x...x...' }, { ck: 'X.....x.x.......', cs: '....X.......X...', ch: 'x.x.x.x.x.x.x.x.' }, { ck: 'X..x..x.X.x.....', cs: '....X.......X..o', ch: 'xoxoxoxoxoxoxoxo' }, { ck: 'X..xX.x.X..xX.x.', cs: '....X..o....X.xx', ch: 'xoxoxoxoxoxoxoxo', co: '..x...x...x...x.' }],
    fill: { cs: '........xxxxXXXX' }, safe: { hat: 'x.o.x.o.x.o.x.o.', clap: '....x.......x...' } },
  /* the castle: strings that never rest, brass, choir and big drums */
  castle: { name: 'Orchestra and choir', g: .79, dg: .6, parts: [
    { r: 'bass', i: 'spic', s: 'ost', lo: 36, v: .8 }, { r: 'bass', i: 'trombone', s: 'pedal', lo: 38, v: .5, from: 1 }, { r: 'bass', i: 'tuba', s: 'march', lo: 34, v: .6, from: 2 }, { r: 'comp', i: 'spic', s: 'ost16', n: 2, lo: 55, hi: 70, v: .56 }, { r: 'pad', i: 'choir', n: 3, lo: 52, hi: 69, v: .46, from: 1 }, { r: 'pad', i: 'strings', n: 3, lo: 53, hi: 70, v: .3, from: 2 },
    { r: 'counter', i: 'strings', oct: 12, v: .5, from: 1 }, { r: 'lead', i: 'horn', v: .86, oct: 0, g: 1.3 }, { r: 'lead', i: 'trumpet', v: .78, g: 1.25, from: 1 }, { r: 'lead', i: 'choir', oct: 0, v: .4, from: 2 }, { r: 'lead', i: 'organ', v: .4, from: 3 }],
    drums: [{ taiko: 'x.........o.....' }, { taiko: 'X.....x...x.....', taikoH: '............o.o.', msnareS: '..oo..oo..oo..oo' }, { taiko: 'X.....x...x..x..', taikoH: '...x....x...x.xx', msnare: 'o.oxo.oxo.oxo.xx' }, { taiko: 'X..x..X..x..X.x.', taikoH: '..x..x..x..x..xx', msnare: 'XooxXooxXooxXxXx', bdrum: 'X.......X.......' }],
    drums3: null, fill: { taikoH: '........x.xxxxXX', taiko: '........X...X...', msnare: '........ooooxxXX' }, safe: { hatO: 'x.....x.....x...', hat: '..x.x...x.x...x.' } }
};
const DYN = [.62, .8, .92, 1];
/* where each melody instrument sings: lowest and highest good note (midi) */
const SPAN = { clarinet: [50, 84], flute: [60, 96], trumpet: [53, 84], tptstac: [53, 84], glock: [79, 108], mbox: [65, 103], strings: [48, 93], shaku: [60, 90], koto: [45, 94], sax: [49, 84], saxstac: [46, 84], mute: [53, 82], vibes: [53, 89], steel: [56, 90], odlead: [45, 90], recorder: [69, 98],
  harpsi: [34, 89], organ: [36, 96], tbell: [58, 79], horn: [41, 77], choir: [45, 84], oboe: [57, 88], accord: [53, 93], bassoon: [34, 72], celesta: [60, 108], xylo: [65, 108], piano: [33, 103], marimba: [45, 96] };

/* "4/1 #6/0.5 r/1" -> notes with their beat */
function parseLead(str) {
  const out = []; let beat = 0; if (!str) return { notes: out, len: 0 };
  str.trim().split(/\s+/).forEach(tok => { const [p, d] = tok.split('/'), dur = +d; if (p !== 'r') { const m = /^(#|b)?(-?\d+)$/.exec(p); if (m) out.push({ s: +m[2], shift: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0, beat, dur }); } beat += dur; });
  return { notes: out, len: beat };
}

const Band = {
  playing: false, timer: null, lv: 1, LOOK: .5,
  /* the band plays under the player's notes when no microphone could hear it */
  open() { return !(typeof Mic !== 'undefined' && Mic.state === 'on') || !!(typeof Store !== 'undefined' && Store.d && Store.d.phones); },
  level(n) { this.lv = Math.max(0, Math.min(3, n)); },
  /* the instruments a song needs, for Orch.need */
  list(song) {
    const kit = KITS[song.kit] || KITS.classical, out = new Set(), add = ps => (ps || []).forEach(p => { out.add(p.i); if (p.short) out.add(p.short); if (p.i === 'spic') out.add('spic2'); }), dr = d => Object.keys(d || {}).forEach(k => { if (HIT_OF[k]) out.add(HIT_OF[k]); });
    if (song.form.some(s => !s.parts)) add(kit.parts); song.form.forEach(s => { add(s.parts); dr(s.drums); }); if (song.form.some(s => !s.drums)) (kit.drums || []).concat(kit.drums4 || []).forEach(dr); if (song.form.some(s => !s.nofill)) dr(kit.fill); dr(kit.safe); if (/classical|castle|organ/.test(song.kit)) out.add('timpani'); out.add('kit'); return [...out].filter(i => INST[i] || HIT_OF[i] || ORCHESTRA[i]);
  },
  ready(song, ms) { return Promise.race([Orch.need(this.list(song)), new Promise(ok => setTimeout(ok, ms || 2500))]); },
  /* opts: { song, key, bpm, plan(bar) -> spec, level } */
  start(opts) {
    Music.playing = false; this.stop();
    const c = Snd.safe(x => x); if (!c) return false;
    const S = this.song = opts.song; this.key = opts.key; this.kit = KITS[S.kit] || KITS.classical; this.meter = S.meter || 4; this.swing = S.swing !== undefined ? S.swing : this.kit.swing || 0;
    this.spb = 60 / opts.bpm; this.bpm = opts.bpm; this.barLen = this.meter * this.spb; this.lv = opts.level === undefined ? 1 : opts.level;
    this.home = homeFor(this.key, S.home || 24, (S.home || 24) + 6); this.ctx = keyCtx(this.key, this.home);
    this.form = S.form.map(sec => Object.assign({}, sec, { lead: parseLead(sec.lead), counter: parseLead(sec.counter), bassline: parseLead(sec.bass) }));
    this.plan = opts.plan || (bar => this.loopSpec(bar)); this.cache = {}; this.mem = {}; this.oct = new Map(); this.next = 0; this.seed = 11; this.startA = c.currentTime + (opts.delay || .18);
    Orch.need(this.list(S)); Mix.tone = (S.tone !== undefined ? S.tone : this.kit.tone) || 0; Mix.fresh();
    // the jingles must be ready the moment a fight ends
    if (S.loop !== false) setTimeout(() => { if (this.playing && this.song === S) Orch.need(['win', 'lose', 'levelup'].reduce((a, k) => a.concat(this.list(BAND_SONGS[k])), [])); }, 6000);
    if (Snd.music && Snd.music.gain) Snd.music.gain.value = Snd.MUSIC * (S.g || this.kit.g || 1);
    this.playing = true; clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 40); this.pump(); return true;
  },
  formLen() { let t = 0; this.form.forEach(s => t += s.chords.length); return t; },
  /* bar n of the song: { sec, bar } */
  formBar(n) { const total = this.formLen(); let k = ((n % total) + total) % total; for (let i = 0; i < this.form.length; i++) { if (k < this.form[i].chords.length) return { sec: i, bar: k }; k -= this.form[i].chords.length; } return { sec: 0, bar: 0 }; },
  /* a plain loop through the form (maps, title). intro sections (once: true) are not repeated */
  loopSpec(bar) { const once = this.form.reduce((a, s) => a + (s.once ? s.chords.length : 0), 0), total = this.formLen(), n = bar < total ? bar : once + (bar - total) % Math.max(1, total - once); return { mode: 'band', form: this.formBar(n) }; },
  spec(bar) {
    if (this.cache[bar]) return this.cache[bar]; const raw = this.plan(bar); if (!raw) return (this.cache[bar] = { mode: 'end', ch: barChords('I', this.key) });
    const sp = Object.assign({}, raw); if (sp.form && !sp.chordSyms) sp.chordSyms = this.form[sp.form.sec].chords[sp.form.bar]; sp.ch = barChords(sp.chordSyms || 'I', this.key); this.cache[bar] = sp; delete this.cache[bar - 4]; return sp;
  },
  /* a bar that was planned already has changed (a phrase was rewritten) */
  forget(bar) { Object.keys(this.cache).forEach(b => { if (+b >= bar) delete this.cache[b]; }); },
  barA(bar) { return this.startA + bar * this.barLen; },
  beatPerf(beat) { return Snd.perfAt(this.startA + beat * this.spb); },
  nowBeat() { return Snd.ctx ? (Snd.ctx.currentTime - this.startA) / this.spb : 0; },
  pump() {
    const c = Snd.ctx; if (!c || !this.playing) return;
    while (this.playing && this.barA(this.next) < c.currentTime + this.LOOK) { const b = this.next++; if (this.spec(b).mode === 'end') { this.playing = false; clearInterval(this.timer); const end = this.onEnd; this.onEnd = null; if (end) setTimeout(end, 30); return; } try { this.bar(b); } catch (e) { console.warn('band', e); } }
  },
  rnd() { this.seed = (this.seed * 48271) % 2147483647; return this.seed / 2147483647; },

  /* ---- one bar ---- */
  bar(b) {
    const sp = this.spec(b), nx = this.spec(b + 1), kit = this.kit, open = this.open(), n = this.meter * 4, sec = sp.form ? this.form[sp.form.sec] : null, t0 = this.barA(b), q = this.spb / 4, sw = this.swing;
    const solo = sp.mode === 'listen', count = sp.mode === 'count', quiet = solo && !open, toSolo = nx.mode === 'listen' && !open, lead = sp.mode === 'band';
    let lv = sec && sec.lv !== undefined ? sec.lv : Math.max(0, Math.min(3, this.lv + (sec && sec.dl || 0))); if (sp.mode === 'vamp' || sp.mode === 'rest' || count) lv = Math.min(lv, 1); if (solo) lv = Math.min(lv, 2);
    const X = { b, sp, n, q, t0, lv, sec, lead, ch: sp.ch, half: this.meter === 3 ? 8 : 8, next: nx.ch[0], end: t0 + this.barLen - (toSolo ? .11 : 0), cutAt: count && !open ? n - 6 : n,
      dyn: (sec && sec.dyn !== undefined ? sec.dyn : 1) * DYN[lv] * (solo ? .74 : sp.mode === 'vamp' || count ? .72 : 1), pos: sp.form ? sp.form.bar : b % 4,
      at: st => { const beat = Math.floor(st / 4), f = st / 4 - beat; let g = f; if (sw) g = f < .5 ? f * 2 * sw : sw + (f - .5) * 2 * (1 - sw); return t0 + (beat + g) * this.spb; },
      chord: st => sp.ch[st >= 8 && sp.ch[1] ? 1 : 0] };
    // the player's bars with the microphone on: only what it cannot hear
    if (quiet) { this.safeBar(X, sp); return; }
    if (count) for (let k = 0; k < this.meter; k++) Snd.snap(t0 + k * this.spb, open ? .8 : 1);
    if (toSolo) Mix.duck(t0 + this.barLen - .34, t0 + this.barLen * (1 + this.soloBars(b + 1)));
    const parts = (sec && sec.parts) || kit.parts, low = this.mem.low, lown = this.mem.lown; this.ban(X, sp, sec); parts.forEach((P, i) => {
      if ((P.from || 0) > lv || (P.to !== undefined && P.to < lv) || (P.slow && this.bpm > P.slow)) return; if (P.r === 'bass') { if (solo && sp.lh) return; this.mem.low = low; this.mem.lown = lown; } const id = P.r === 'bass' ? 'low' : P.r + P.i + i;
      if (P.r === 'line') { if (sec && !count && !solo) this.melody(X, P, P._l || (P._l = parseLead(P.line))); }
      else if (P.r === 'lead' || P.r === 'counter') { if (lead && sec) this.melody(X, P, P.r === 'lead' ? sec.lead : sec.counter); }
      else if (P.r === 'guide') { if (!solo && !count) this.guide(X, P, id); } else if (P.r === 'pad') this.pad(X, P, id); else if (P.r === 'bass') { if (sec && sec.bassline.notes.length && P.s !== 'pedal' && lead) this.melody(X, P, sec.bassline, true); else (BASS[P.s] || BASS.march)(X, P, id); } else if (P.r === 'comp') (COMP[P.s] || COMP.oompah)(X, P, id);
    });
    this.drums(X, sec, solo, count, nx);
  },
  soloBars(b) { let n = 0; while (n < 5 && this.spec(b + n).mode === 'listen') n++; return Math.max(1, n); },
  /* play one note of part P at 16th step st for len steps */
  put(X, P, m, st, len, vel, o) {
    if (st >= X.cutAt) return; const t = X.at(st) + (this.rnd() - .5) * (o && o.tight ? .004 : .012), d = Math.min(X.at(st + len) - X.at(st), X.end - t); if (d < .03) return;
    const v = Math.max(.05, Math.min(1, vel * P.v * X.dyn * (.94 + this.rnd() * .12))); let i = P.i; if (i === 'spic' && (P._k = !P._k)) i = Orch.has('spic2') ? 'spic2' : i;
    Orch.note(i, m, t, d * (o && o.gate || .96), v, P.g ? Object.assign({ gain: P.g }, o) : o); if (m > 40) Snd.heard(t, d + .12, m);
  },
  /* a good arranger moves out of the way of the tune: no held chord note a half step beside a long tune note (the major 7th under the key note, for example) */
  ban(X, sp, sec) {
    sp.ch.forEach(c => { c.ban = []; }); if (!X.lead || !sec) return; const b0 = X.pos * this.meter;
    sec.lead.notes.forEach(n => { if (n.dur < .9) return; const pc = this.ctx.pc(n.s, n.shift); [0, 1].forEach(h => { const a = b0 + (h ? X.half / 4 : 0), z = b0 + (h || sp.ch[1] === sp.ch[0] ? this.meter : X.half / 4); if (n.beat >= z - .1 || n.beat + n.dur <= a + .1) return; const c = sp.ch[h]; c.pcs.forEach(p => { if (p !== pc && (mod(pc - p, 12) === 1 || mod(p - pc, 12) === 1) && c.ban.indexOf(p) < 0) c.ban.push(p); }); }); });
  },
  /* an instrument plays its tune in the octave where it sounds best, whatever the key: a horn does not squeak, a glockenspiel does not growl */
  octave(P) {
    if (this.oct.has(P)) return this.oct.get(P); const s = SPAN[P.i], ms = []; let best = 0, bc = 1e9, all = 0;
    if (s) this.form.forEach(sec => { const own = (sec.parts || this.kit.parts).indexOf(P) >= 0, L = P.r === 'line' ? P._l || (P._l = parseLead(P.line)) : sec[P.r]; if (own && L) L.notes.forEach(n => { ms.push([this.ctx.spell(n.s, n.shift).midi + (P.oct || 0) - (P.harm ? 4 : 0), n.dur]); all += n.dur; }); });
    if (all) [0, -12, 12].forEach(k => { const c = ms.reduce((a, [m, d]) => a + d / all * Math.max(0, s[0] - m - k, m + k - s[1]), k ? .5 : 0); if (c < bc) { bc = c; best = k; } });
    this.oct.set(P, best); return best;
  },
  /* a written line. low: a bass line */
  melody(X, P, line, low) {
    const b0 = X.pos * this.meter, b1 = b0 + this.meter, ns = line.notes;
    for (let k = 0; k < ns.length; k++) {
      const n = ns[k]; if (n.beat < b0 - 1e-6 || n.beat >= b1 - 1e-6) continue; const st = (n.beat - b0) * 4, len = n.dur * 4; let m = this.ctx.spell(n.s, n.shift).midi + (P.oct || 0) + (low ? 0 : this.octave(P));
      if (low) { while (m > (P.lo || 36) + 15) m -= 12; } if (P.harm) m = this.below(X.chord(st), m); if (P.strong && st % 8) continue;
      const nx = ns[k + 1], rep = nx && nx.s === n.s && nx.shift === n.shift, up = nx ? nx.s - n.s : 0, acc = st % (this.meter * 4) === 0 ? 1 : st % 8 === 0 ? .94 : st % 4 === 0 ? .88 : .8;
      const inst = P.short && n.dur <= .5 ? Object.assign({}, P, { i: P.short }) : P; this.put(X, inst, m, st, len, acc * (.92 + Math.min(.12, Math.max(-.08, (n.s - 4) * .012)) + (up > 0 ? .02 : 0)), { gate: rep ? .82 : n.dur <= .5 ? .92 : .985 });
    }
  },
  /* a harmony note under the tune: the nearest chord note a third to a sixth below, never the root beside its own major seventh */
  below(ch, m) { let best = m - 4, bs = 99; for (let k = 3; k <= 9; k++) if (ch.pcs.indexOf(mod(m - k, 12)) >= 0) { const c = Math.abs(k - 4) + (ch.color.indexOf(mod(m - k, 12)) >= 0 ? 0 : .6) + (ch.pcs.indexOf(mod(m - k - 1, 12)) >= 0 ? 2.5 : 0); if (c < bs) { bs = c; best = m - k; } } return best; },
  /* chord notes placed so that each voice moves as little as possible. The third and seventh are never left out */
  voice(id, ch, n, lo, hi) {
    const key = id + '|' + ch.name, prev = this.mem[id], all = [...new Set(ch.color.concat(ch.pcs.filter(p => p !== ch.rootPc && ch.color.indexOf(p) < 0), [ch.rootPc]))], free = all.filter(p => !ch.ban || ch.ban.indexOf(p) < 0), use = (free.length > 1 ? free : all).slice(0, Math.max(2, n)); let best = null, bc = 1e9; const mid = (lo + hi) / 2;
    for (let rot = 0; rot < use.length; rot++) for (let base = lo; base < lo + 12; base++) {
      if (mod(base, 12) !== use[rot]) continue; const s = use.slice().sort((a, b) => mod(a - use[rot], 12) - mod(b - use[rot], 12)), v = []; let m = base; s.forEach((p, i) => { if (i) { m++; while (mod(m, 12) !== p) m++; } v.push(m); });
      [v, v.length > 2 ? v.map((x, i) => i === 1 ? x + 12 : x).sort((a, b) => a - b) : null].forEach((w, open) => { if (!w || w[w.length - 1] > hi) return; let c = Math.abs(w.reduce((a, x) => a + x, 0) / w.length - mid) * .22 + open * .8; if (w[1] - w[0] < 3 && w[0] < 60) c += 3; for (let i = 1; i < w.length; i++) if (w[i] - w[i - 1] === 1) c += 1.5; if (prev) w.forEach((x, i) => { c += Math.abs(x - (prev[Math.min(i, prev.length - 1)])) * .5; }); if (c < bc) { bc = c; best = w; } });
    }
    return (this.mem[id] = best || use.map(p => 60 + p));
  },
  /* the bass note of a chord, close to the last one so that lines walk by step */
  root(id, pc, lo) { const p = this.mem[id]; let best = null, bc = 99; for (let m = lo; m < lo + 17; m++) if (mod(m, 12) === pc) { const c = p === undefined ? m - lo : Math.abs(m - p) + (m > lo + 13 ? 2 : 0); if (c < bc) { bc = c; best = m; } } return (this.mem[id] = best); },
  pad(X, P, id) { const two = X.ch[1] !== X.ch[0]; [0, 1].forEach(h => { if (h && !two) return; const v = this.voice(id, X.ch[h], P.n || 3, P.lo, P.hi), st = h ? X.half : 0, len = two ? (h ? X.n - X.half : X.half) : X.n; v.forEach(m => this.put(X, P, m, st, len, .9, { gate: 1.02 })); }); },
  /* one inner voice that sings the third or seventh of each chord */
  guide(X, P, id) { const two = X.ch[1] !== X.ch[0]; [0, 1].forEach(h => { if (h && !two) return; const ch = X.ch[h], p = this.mem[id] || (P.lo + P.hi) / 2; let best = null, bc = 99; for (let m = P.lo; m <= P.hi; m++) { const pc = mod(m, 12), col = ch.color.indexOf(pc) >= 0; if ((!col && ch.pcs.indexOf(pc) < 0) || (ch.ban && ch.ban.indexOf(pc) >= 0)) continue; const c = Math.abs(m - p) + (col ? 0 : 1.6) + (m === p ? .4 : 0); if (c < bc) { bc = c; best = m; } } this.mem[id] = best; const st = h ? X.half : 0; this.put(X, P, best, st, two ? (h ? X.n - X.half : X.half) : X.n, .9, { gate: 1 }); }); },
  drums(X, sec, solo, count, nx) {
    const kit = this.kit, set = (sec && sec.drums && [sec.drums, sec.drums, sec.drums, sec.drums]) || (this.meter === 4 && kit.drums4) || kit.drums, L = set[Math.min(X.lv, set.length - 1)] || {}, last = X.lead && sec && X.pos === sec.chords.length - 1, fill = (last || (count && this.open())) && X.lv >= 1 && kit.fill && !(sec && sec.nofill);
    const dg = kit.dg || 1, hit = (k, st, v) => { if (st >= X.cutAt) return; v *= dg; const t = X.at(st) + (this.rnd() - .5) * .006; if (SYNTH[k] && !HIT[k]) SYNTH[k](t, v, Mix.chan(k, 0, .04)); else Orch.hit(k === 'hat' && st % 8 === 4 ? 'hat2' : k === 'ride' && st % 8 >= 4 ? 'ride2' : k, t, Math.min(1, v)); };
    Object.keys(L).forEach(k => { const p = L[k]; for (let st = 0; st < p.length && st < X.n; st++) { const v = VEL[p[st]]; if (!v || (fill && st >= X.n - 8 && kit.fill[k] === undefined && /snare|tom|ghost|side|cs|msnare/.test(k))) continue; if (fill && kit.fill[k] && st >= X.n - 8) continue; hit(k, st, v * X.dyn * (.9 + this.rnd() * .16)); } });
    if (fill) Object.keys(kit.fill).forEach(k => { const p = kit.fill[k]; for (let st = 0; st < p.length && st < X.n; st++) { const v = VEL[p[st]]; if (v && (st >= X.n - 8 || p.length !== 16)) hit(k, st, v * X.dyn); } });
    if (X.lead && X.pos === 0 && X.lv >= 2 && !solo && !(sec && sec.nocrash)) hit(this.song.kit === 'jazz' || this.song.kit === 'rock' ? 'crash' : this.song.kit === 'chip' ? 'co' : 'clash', 0, .5 + X.lv * .12);
    if ((this.song.kit === 'classical' || this.song.kit === 'castle' || this.song.kit === 'organ') && X.lv >= 2 && X.lead) { const m = this.root('timp', X.ch[0].bassPc, 38); this.put(X, { i: 'timpani', v: .7 }, m, 0, 4, 1); if (last) [10, 12, 13, 14, 15].forEach((st, i) => this.put(X, { i: 'timpani', v: .4 + i * .08 }, m, st * X.n / 16, 1, 1)); }
  },
  /* the player's bars with the microphone on */
  safeBar(X, sp) {
    const kit = this.kit, L = (this.meter === 4 && kit.safe4) || kit.safe || {};
    Object.keys(L).forEach(k => { const p = L[k]; for (let st = 0; st < p.length && st < X.n; st++) { const v = VEL[p[st]]; if (!v) continue; const t = X.at(st); Orch.hit(k, t, v * .9, true); Snd.click(t); } });
    if (sp.quiet) return; const c = Snd.ctx, M = Snd.music;
    for (let k = 0; k < this.meter; k++) {   // a deep pulse below the detector (E1 to D sharp 2), left out when the left hand has the bass
      if (sp.lh) break; const ch = X.chord(k * 4), m = 28 + mod((k % 2 ? ch.pcs[Math.min(2, ch.pcs.length - 1)] : ch.bassPc) - 4, 12), t = X.at(k * 4), o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.3, t + .008); g.gain.setTargetAtTime(.0001, t + this.spb * .5, .05); o.connect(g); g.connect(M); o.start(t); o.stop(t + this.spb);
    }
    // tiny high chord bells, never on a note the player should play right now
    for (let st = 2; st < X.n; st += 4) {
      const beat = X.b * this.meter + st / 4, avoid = (sp.avoid && sp.avoid(beat)) || [], t = X.at(st);
      X.chord(st).pcs.filter(p => avoid.indexOf(p) < 0).slice(0, 2).forEach(p => { const m = 85 + mod(p - 1, 12), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.03, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .1); o.connect(g); g.connect(M); o.start(t); o.stop(t + .12); Snd.heard(t, .12, m); Snd.click(t); });
    }
  },
  /* an accent right now: 'hit' or 'big' */
  sting(kind) { if (!this.playing || !Snd.ctx) return; const t = Snd.ctx.currentTime + .01, r = 36 + mod(keyTonicPc(this.key), 12); Orch.hit(kind === 'big' ? 'bdrum' : 'bdrumS', t, .9); if (kind === 'big') { [r, r + 12, r + 15, r + 18].forEach(m => Orch.note('trombone', m, t, .5, .7)); } },
  stop() { clearInterval(this.timer); this.timer = null; this.mapOf = null; this.onEnd = null; if (this.playing) { this.playing = false; Snd.cut(); } }
};

/* ---- bass lines ---- */
const BASS = {
  march(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo), two = X.ch[1] !== X.ch[0], f = X.ch[0].bassPc === X.ch[0].rootPc ? X.ch[0].pcs[2] : X.ch[0].bassPc; Band.put(X, P, a, 0, 3, 1); if (X.n === 12) return; const b = two ? Band.root(id, X.ch[1].bassPc, P.lo) : (() => { let m = a - mod(a - f, 12); if (m < P.lo) m += 12; return m; })(); Band.put(X, P, b, 8, 3, .86); if (X.pos % 4 === 3 && !two) { const nb = Band.root(id + 'n', X.next.bassPc, P.lo), sg = nb > a ? -1 : 1, near = X.ch[0].pcs, key = [0, 1, 2, 3, 4, 5, 6].map(q => Band.ctx.pc(q, 0)), step = [1, 2].map(q => nb + sg * q).find(m => near.indexOf(mod(m, 12)) >= 0) || [2, 1].map(q => nb + sg * q).find(m => key.indexOf(mod(m, 12)) >= 0 && near.every(p => mod(m - p, 12) !== 1 || p === X.ch[0].pcs[2])) || a; Band.put(X, P, step, 12, 3, .7); } },   // the last beat leads into the next chord
  pedal(X, P, id) { const two = X.ch[1] !== X.ch[0]; Band.put(X, P, Band.root(id, X.ch[0].bassPc, P.lo), 0, two ? X.half : X.n, .9, { gate: 1.02 }); if (two) Band.put(X, P, Band.root(id, X.ch[1].bassPc, P.lo), X.half, X.n - X.half, .85, { gate: 1.02 }); },
  waltz(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo); Band.put(X, P, a, 0, 4, 1); if (X.ch[1] !== X.ch[0]) Band.put(X, P, Band.root(id, X.ch[1].bassPc, P.lo), 8, 4, .8); },
  /* four in the bar: on the way to the next root by chord notes and steps, the last beat a half step or a step from it */
  walk(X, P, id) {
    const c = X.ch[0], d = X.ch[1], beats = X.n / 4, set = [0, 1, 2, 3, 4, 5, 6].map(s => Band.ctx.pc(s, 0)), R = Band.root(id, c.bassPc, P.lo), two = d !== c, N = (() => { const keep = Band.mem[id]; const m = Band.root(id, X.next.bassPc, P.lo); Band.mem[id] = keep; return m; })();
    const snap = (m, pcs) => { for (let k = 0; k < 7; k++) { if (pcs.indexOf(mod(m + k, 12)) >= 0) return m + k; if (pcs.indexOf(mod(m - k, 12)) >= 0) return m - k; } return m; }, line = [R];
    if (two && beats === 4) { const D = Band.root(id, d.bassPc, P.lo); line.push(snap(Math.round((R + D) / 2) + (Math.abs(D - R) < 3 ? 4 : 0), c.pcs.concat(set))); line.push(D); }
    else { const flat = Math.abs(N - R) < 3, up = N > R || (flat && R < P.lo + 8), far = flat ? R + (up ? 7 : -5) : N; line.push(snap(Math.round(R + (far - R) * (flat ? .55 : .36)), c.pcs)); if (beats > 3) line.push(snap(Math.round(R + (far - R) * (flat ? 1 : .7)), c.pcs.concat(flat ? [] : set))); }
    const from = line[line.length - 1]; line.push(N + (from > N ? 1 : -1) * (Band.rnd() < .6 ? 1 : 2));
    for (let i = 1; i < line.length; i++) if (line[i] === line[i - 1]) line[i] += line[i] > P.lo + 8 ? -12 : (c.pcs.indexOf(mod(line[i] + 7, 12)) >= 0 ? 7 : 12);
    line.slice(0, beats).forEach((m, i) => { while (m < P.lo - 2) m += 12; while (m > P.lo + 22) m -= 12; Band.put(X, P, m, i * 4, 4, i % 2 ? .86 : .96, { gate: .92 }); if (X.lv >= 2 && i === 1 && Band.rnd() < .35) Band.put(X, P, m, i * 4 + 2, 1, .4); }); Band.mem[id] = N;
  },
  walk3(X, P, id) { BASS.walk(X, P, id); },
  /* a cello's quarter notes, all from the scale */
  walkq(X, P, id) {
    const beats = X.n / 4, set = [0, 1, 2, 3, 4, 5, 6].map(s => Band.ctx.pc(s, 0)), c = X.ch[0], R = Band.root(id, c.bassPc, P.lo), keep = Band.mem[id], N = Band.root(id, X.next.bassPc, P.lo); Band.mem[id] = keep; const step = (m, d) => { let k = m + d; while (set.indexOf(mod(k, 12)) < 0) k += d; return k; };
    const line = [R]; let d = N > R ? 1 : -1; if (X.ch[1] !== c) { const D = Band.root(id, X.ch[1].bassPc, P.lo); line.push(beats === 3 ? step(R, D > R ? 1 : -1) : (R + D) / 2 | 0); if (beats === 3) line[2] = D; else line.push(D, step(D, N > D ? 1 : -1)); }
    else { const third = R + (c.minorThird ? 3 : 4), a = step(N, N > R ? -1 : 1); if (beats === 3) line.push(Math.abs(N - R) > 4 ? step(R, d) : third > P.lo + 14 ? third - 12 : third, a); else line.push(third, R + 7 > P.lo + 16 ? R - 5 : R + 7, a); }
    line.forEach((m, i) => Band.put(X, P, set.indexOf(mod(m, 12)) < 0 && c.pcs.indexOf(mod(m, 12)) < 0 ? step(m, 1) : m, i * 4, 4, i ? .82 : 1, { gate: .86 }));
  },
  funk(X, P, id) { const c = X.ch[0], d = X.ch[1], a = Band.root(id, c.bassPc, P.lo), b = d !== c ? Band.root(id, d.bassPc, P.lo) : a, nb = X.next.bassPc, f = a + 7 > P.lo + 17 ? a - 5 : a + 7, o = b + 12 > P.lo + 20 ? b : b + 12; [[0, a, 3, 1], [3, a, 1, .55], [6, f, 2, .8], [8, b, 2, .92], [10, o, 1, .66], [11, b, 1, .5], [14, (() => { const n = Band.root(id + 'n', nb, P.lo); return n + (n > b ? -1 : n === b ? -5 : 2); })(), 2, .82]].forEach(([s, m, l, v], i) => { if (X.lv < 1 && (i === 1 || i === 4 || i === 5)) return; Band.put(X, P, m, s, l, v, { gate: .84 }); }); },
  bossa(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo), two = X.ch[1] !== X.ch[0], b = two ? Band.root(id, X.ch[1].bassPc, P.lo) : a, f = m => m + 7 > P.lo + 16 ? m - 5 : m + 7; Band.put(X, P, a, 0, 6, 1); Band.put(X, P, two ? a : f(a), 6, 2, .72); Band.put(X, P, two ? b : f(a), 8, 6, .92); Band.put(X, P, two ? b : a, 14, 2, .7); },
  samba(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo), b = X.ch[1] !== X.ch[0] ? Band.root(id, X.ch[1].bassPc, P.lo) : a, f = m => m + 7 > P.lo + 16 ? m - 5 : m + 7; [[0, a, 3, .74], [3, a, 1, .5], [4, f(a), 3, 1], [7, a, 1, .5], [8, b, 3, .74], [11, b, 1, .5], [12, f(b), 3, 1], [15, b, 1, .55]].forEach(([s, m, l, v]) => Band.put(X, P, m, s, l, v, { gate: .86 })); },
  riff(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo), b = X.ch[1] !== X.ch[0] ? Band.root(id, X.ch[1].bassPc, P.lo) : a; for (let s = 0; s < X.n; s++) { const v = VEL[P.p[s % P.p.length]]; if (!v) continue; const base = s >= X.half ? b : a; let m = base; if (X.pos % 2 === 1 && s >= X.n - 4) { const n = Band.root(id + 'n', X.next.bassPc, P.lo); m = s >= X.n - 2 ? n + (n > base ? -1 : 1) : base + (n > base ? 3 : -2); } Band.put(X, P, m, s, 2, v, { gate: .8, tight: 1 }); } },
  octaves(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo), b = X.ch[1] !== X.ch[0] ? Band.root(id, X.ch[1].bassPc, P.lo) : a; for (let s = 0; s < X.n; s += 2) { const m = s >= X.half ? b : a; if (X.lv < 1 && s % 4) continue; Band.put(X, P, m + (s % 4 === 2 ? 12 : 0), s, 2, s % 4 ? .8 : 1, { gate: .78, tight: 1 }); } },
  /* low strings in groups of 3 + 3 + 2 */
  ost(X, P, id) { const a = Band.root(id, X.ch[0].bassPc, P.lo), b = X.ch[1] !== X.ch[0] ? Band.root(id, X.ch[1].bassPc, P.lo) : a, acc = X.n === 12 ? { 0: 1, 4: .8, 8: .8 } : { 0: 1, 6: .95, 12: .95 }; for (let s = 0; s < X.n; s += X.lv >= 2 ? 1 : 2) { const m = s >= X.half ? b : a, v = acc[s] || (s % 2 ? .4 : .58); Band.put(X, P, m + (s % 4 === 2 && !acc[s] && X.lv >= 1 ? 12 : 0), s, 1.4, v, { tight: 1 }); } }
};
/* ---- chords ---- */
const COMP = {
  oompah(X, P, id) { for (let s = 4; s < X.n; s += X.n === 12 ? 4 : 8) Band.voice(id, X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s, 2, .9)); },
  waltz(X, P, id) { [4, 8].forEach(s => Band.voice(id, X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s, 3, s === 4 ? .95 : .8))); },
  arp8(X, P, id) { const F = X.n === 12 ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 3, 4, 3, 2, 1]; for (let k = 0; k * 2 < X.n; k++) { const v = Band.voice(id, X.chord(k * 2), P.n, P.lo, P.hi - 12), i = F[k % F.length], m = v[i % v.length] + 12 * Math.floor(i / v.length); Band.put(X, P, m, k * 2, 3, k % 4 ? .82 : 1); } },
  arp16(X, P, id) { for (let s = 0; s < X.n; s++) { const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi - 12), i = X.b % 2 ? [0, 1, 2, 3, 2, 1][s % 6] : s % (v.length + 1), m = v[i % v.length] + 12 * Math.floor(i / v.length); Band.put(X, P, m, s, 1, s % 4 ? .74 : 1, { gate: .8, tight: 1 }); } },
  toccata(X, P, id) { for (let s = 0; s < X.n; s++) { const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi - 10), i = [2, 1, 2, 0][s % 4], up = X.lv >= 2 && s % 8 >= 4 ? 12 : 0; if (X.lv < 1 && s % 2) continue; Band.put(X, P, v[i % v.length] + (v[i % v.length] + up <= P.hi ? up : 0), s, X.lv < 1 ? 2 : 1, s % 4 ? .72 : .95, { gate: .9, tight: 1 }); } },
  stab(X, P, id) { for (let s = 0; s < X.n; s++) { const v = VEL[P.p[s % P.p.length]]; if (v) Band.voice(id, X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s, 2, v)); } },
  /* jazz piano: short chords around the beat, a different pattern every bar, the next chord early on the last off-beat */
  charleston(X, P, id) { const pat = [[0, 6], [2, 8], [6, 14], [0, 6, 12], [3, 10]][Math.floor(Band.rnd() * 5)]; pat.forEach((s, i) => { const early = s === 14; Band.voice(id, early ? X.next : X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s === 3 ? 2 : s, i % 2 ? 1.6 : 3, i ? .84 : .96)); }); },
  waltzjazz(X, P, id) { const pat = [[0, 6], [2, 8], [6], [4, 8]][Math.floor(Band.rnd() * 4)]; pat.forEach(s => Band.voice(id, X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s, 3, s ? .84 : .95))); },
  /* the bossa guitar: thumb and fingers */
  bossa(X, P, id) { [0, 3, 6, 10, 12].concat(X.b % 2 ? [15] : []).forEach((s, i) => { const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi); v.forEach((m, k) => { const t = s + k * .06; Band.put(X, P, m, t, s === 6 ? 4 : 2.4, i ? .82 : .95); }); }); },
  montuno(X, P, id) { 'x.xx.xx.x.xx.xx.'.split('').forEach((c, s) => { if (c === '.' || s >= X.n) return; const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi - 12), oct = s % 8 === 0 || s % 8 === 3 || s % 8 === 6; if (oct) { const m = v[(s >> 1) % v.length]; [m, m + 12].forEach(k => Band.put(X, P, k, s, 1.6, .9)); } else v.slice(0, 2).forEach(k => Band.put(X, P, k, s, 1.4, .72)); }); },
  /* guitars: root, fifth and octave; never a third, never on the tune */
  power(X, P, id) { for (let s = 0; s < X.n; s++) { const v = VEL[P.p[s % P.p.length]]; if (!v) continue; let e = s + 1; while (e < X.n && P.p[e % P.p.length] === '.') e++; const c = X.chord(s), r = Band.root(id, c.rootPc, P.lo - 2), f = c.pcs.some(p => p === mod(c.rootPc + 6, 12)) ? 6 : 7; [r, r + f, r + 12].forEach((m, k) => Band.put(X, P, m, s, Math.min(e - s, 6), v * (k ? .8 : 1), { gate: .94, tight: 1 })); } },
  chug(X, P, id) { for (let s = 0; s < X.n; s++) { const v = VEL[P.p[s % P.p.length]]; if (v) { const r = Band.root(id, X.chord(s).rootPc, P.lo - 2); Band.put(X, P, r, s, 1, v, { tight: 1 }); Band.put(X, P, r + 7, s, 1, v * .7, { tight: 1 }); } } },
  ost8(X, P, id) { for (let s = 0; s < X.n; s += 2) { const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi); Band.put(X, P, v[(s / 2) % v.length], s, 1.6, s % 8 ? .72 : 1, { tight: 1 }); } },
  ost16(X, P, id) { const acc = { 0: 1, 3: .8, 6: .95, 9: .7, 12: .95 }; for (let s = 0; s < X.n; s += X.lv >= 1 ? 1 : 2) { const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi); Band.put(X, P, v[acc[s] ? v.length - 1 : 0], s, 1.2, acc[s] || .5, { tight: 1 }); } },
  /* koto: a rolling figure over the open strings, a quick run at the end of every fourth bar */
  koto(X, P, id) { const F = [0, 2, 1, 3, 2, 4, 3, 5], run = X.pos % 4 === 3 && X.lead; for (let k = 0; k < X.n / 2; k++) { if (X.lv < 1 && k % 2) continue; const v = Band.voice(id, X.chord(k * 2), P.n, P.lo, P.hi - 14), i = F[k % F.length], m = v[i % v.length] + 12 * Math.floor(i / v.length); if (run && k >= X.n / 2 - 2) break; Band.put(X, P, m, k * 2, 4, k % 4 ? .76 : 1); } if (run) { const top = [9, 8, 7, 5, 4, 2, 1, 0]; for (let j = 0; j < 8; j++) Band.put(X, P, Band.ctx.spell(top[7 - j], 0).midi + 12, X.n - 4 + j * .5, 2, .5 + j * .05); } },
  riff16(X, P, id) { 'x..xx.x.x..xx.xx'.split('').forEach((c, s) => { if (c === 'x' && s < X.n) { const v = Band.voice(id, X.chord(s), P.n, P.lo, P.hi); Band.put(X, P, v[s % 3 ? 0 : v.length - 1], s, 1, s % 4 ? .7 : .95, { tight: 1 }); } }); },
  shout(X, P, id) { if (!X.lead) return; [[3, 10], [6, 14], [0, 3, 6], [10]][X.pos % 4].forEach(s => { if (s < X.n) Band.voice(id, s === 14 ? X.next : X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s, 1.4, .9)); }); },
  /* harpsichord: the chord spread on the first beat, answered lightly */
  figured(X, P, id) { Band.voice(id, X.ch[0], P.n, P.lo, P.hi).forEach((m, k) => Band.put(X, P, m, k * .22, (X.ch[1] !== X.ch[0] ? X.half : X.n) - 1, .8)); if (X.ch[1] !== X.ch[0]) Band.voice(id, X.ch[1], P.n, P.lo, P.hi).forEach((m, k) => Band.put(X, P, m, X.half + k * .2, X.n - X.half - .5, .7)); else if (X.lv >= 1) Band.voice(id, X.ch[0], P.n, P.lo, P.hi).slice(1).forEach(m => Band.put(X, P, m, X.half, 3, .55)); },
  /* a harp or piano broken chord across two octaves, once per bar */
  roll(X, P, id) { const v = Band.voice(id, X.ch[0], P.n, P.lo, P.hi - 12), w = v.concat(v.map(m => m + 12)), two = X.ch[1] !== X.ch[0], sp = (two ? X.half : X.n) / 2 / w.length; w.forEach((m, k) => Band.put(X, P, m, k * sp, (two ? X.half : X.n) - k * sp - .3, .7 + k * .04)); if (two) Band.voice(id, X.ch[1], P.n, P.lo, P.hi - 12).forEach((m, k) => Band.put(X, P, m, X.half + k, 5, .74)); },
  /* a pianist's left hand: root, fifth, octave, tenth */
  ballad(X, P, id) { [0, 1].forEach(h => { const c = X.ch[h]; if (h && c === X.ch[0] && X.n === 12) return; const r = Band.root(id, c.bassPc, P.lo), up = c.pcs.map(p => r + mod(p - r, 12)).filter(m => m > r).sort((a, b) => a - b), L = [r, up[up.length > 1 ? 1 : 0] || r + 7, r + 12, (up[0] || r + 4) + 12]; const st = h ? X.half : 0; if (h && c === X.ch[0]) { [L[1], L[2], L[3], L[2]].forEach((m, k) => Band.put(X, P, m, st + k * 2, 3, .62)); return; } L.forEach((m, k) => Band.put(X, P, m, st + k * 2, Math.min(X.n === 12 ? 6 : 5, (h || X.ch[1] !== X.ch[0] ? 8 : 16) - k * 2 + (h ? 0 : 0)), k ? .68 : .9)); if (X.n === 12) [L[2], L[1]].forEach((m, k) => Band.put(X, P, m, 8 + k * 2, 3, .6)); }); },
  block(X, P, id) { for (let s = 0; s < X.n; s += 4) Band.voice(id, X.chord(s), P.n, P.lo, P.hi).forEach(m => Band.put(X, P, m, s, 4, s ? .8 : 1)); }
};

/* ---- one song from start to end, or round and round: title, scenes, victory ---- */
const Music = {
  playing: false, song: null, tok: 0,
  play(song, opts) {
    opts = opts || {}; const S = song && song.score ? BAND_SONGS[song.score] : song; if (!S) return; const tok = ++this.tok; Band.stop(); this.song = song; this.playing = true;
    const go = () => { if (this.tok !== tok) return; if (!Band.start({ song: S, key: S.key || 'C', bpm: S.bpm || 96, level: S.level === undefined ? 1 : S.level, delay: opts.delay, plan: S.loop === false ? bar => bar < Band.formLen() ? { mode: 'band', form: Band.formBar(bar) } : null : undefined })) { this.playing = false; return; } this.playing = true; this.song = song; Band.onEnd = () => { if (this.tok === tok) { this.playing = false; if (opts.onEnd) opts.onEnd(); } }; };
    if (Band.list(S).every(i => Orch.has(i) || HIT_OF[i] || SYNTH[i])) go(); else Band.ready(S, opts.wait || 2200).then(go);
  },
  stop() { this.tok++; this.playing = false; Band.stop(); }
};
/* names the screens use */
const SONGS = { title: { score: 'title' }, win: { score: 'win' }, winBoss: { score: 'freed' }, lose: { score: 'lose' }, levelup: { score: 'levelup' }, story: { score: 'story' }, ending: { score: 'ending' } };
