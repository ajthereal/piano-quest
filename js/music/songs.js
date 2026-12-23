/* ==== SONGS: the score of Piano Quest. Original music, written in scale steps (0 = do) and roman-numeral chords ====
   The idea: the seven Great Songs are seven parts of ONE song. They share the chords in P8 (a bass that walks down the scale),
   so any of them fit together, and in the ending all of them sound at once. The first one, the Song of Order, is the theme of the whole game:
   it uses only five notes, so a first-year student can play it.
   A guardian's battle music is its own Great Song twisted: borrowed chords, a bass that sinks by half steps.
   In a battle the player has the tune in the first bars of each group of four, the band answers in the others. So in every song bars 1-2 of a
   group are simple chords (good to read over) and bars 3-4 carry the band's hook and the colourful chords. */
'use strict';
const P8 = ['I', 'V/7', 'vi', 'I/5', 'IV', 'I/3', 'ii7', 'V7sus4 V7'];
const GREAT_LINES = {
  order:   '0/1 4/2 2/1  1/1 4/2 3/1  2/1 0/2 1/1  2/4  0/1 3/2 1/1  2/1 4/2 2/1  3/1 2/1 1/1 0/1  1/4',
  wind:    '4/1 2/0.5 4/0.5 2/0.5 1/0.5 0/1  1/1 2/0.5 4/0.5 2/0.5 1/0.5 1/1  2/1 4/0.5 2/0.5 1/0.5 0/0.5 0/1  2/2 4/2  0/1 1/0.5 2/0.5 1/0.5 0/0.5 0/1  2/1 1/0.5 2/0.5 4/0.5 2/0.5 4/1  1/1 2/0.5 1/0.5 0/0.5 1/0.5 2/1  1/4',
  swing:   '4/0.5 5/0.5 4/0.5 2/0.5 4/2  6/0.5 7/0.5 6/0.5 4/0.5 1/2  5/0.5 7/0.5 5/0.5 4/0.5 2/2  4/1 2/1 4/2  3/0.5 5/0.5 7/0.5 5/0.5 3/1 5/1  4/0.5 7/0.5 4/0.5 2/0.5 4/2  5/0.5 3/0.5 1/0.5 3/0.5 5/1 7/1  7/2 6/2',
  rhythm:  '7/1.5 7/0.5 4/1.5 5/0.5  6/1.5 6/0.5 4/1.5 5/0.5  7/1.5 7/0.5 5/1.5 4/0.5  4/1.5 2/0.5 4/2  5/1.5 5/0.5 3/1.5 4/0.5  4/1.5 7/0.5 4/2  5/1.5 3/0.5 5/1 7/1  7/1.5 4/0.5 6/1 8/1',
  fire:    '0/0.5 0/0.5 4/1 0/0.5 0/0.5 4/1  1/0.5 1/0.5 4/1 1/0.5 1/0.5 4/1  0/0.5 0/0.5 2/1 0/0.5 0/0.5 5/1  2/0.5 2/0.5 4/1 2/1 4/1  0/0.5 0/0.5 3/1 0/0.5 0/0.5 5/1  2/0.5 2/0.5 4/1 2/0.5 2/0.5 7/1  1/0.5 1/0.5 3/1 1/0.5 1/0.5 5/1  1/0.5 1/0.5 4/1 6/2',
  depth:   '7/2 4/2  6/2 4/2  5/2 2/2  4/2 2/2  3/2 0/2  2/2 0/2  1/2 3/2  4/2 4/2',
  harmony: '2/4  1/4  0/4  0/4  0/4  0/4  0/4  0/2 -1/2',
  harmonyJazz: '2/4  1/4  0/4  -1/4  0/4  0/4  0/4  0/2 -1/2',
  /* the theme as the band sings it: the same tune, but the second half climbs an octave */
  soar:    '0/1 4/2 2/1  1/1 4/2 3/1  2/1 0/2 1/1  2/3 4/1  5/1 7/2 5/1  4/1 7/2 9/1  10/1 9/1 8/1 7/1  8/4',
  crown:   '7/1 11/2 9/1  8/1 11/2 10/1  9/1 7/2 8/1  9/3 7/1  5/1 7/2 5/1  4/1 7/2 9/1  10/1 9/1 8/1 6/1  7/4'
};
/* on stage a song has to come home: the last two bars of each Great Song when it is performed (over P8_END) */
const GREAT_ENDS = {
  order:   '3/1 2/1 1/2  0/4',
  wind:    '1/1 2/0.5 1/0.5 0/0.5 1/0.5 1/1  0/4',
  swing:   '5/0.5 3/0.5 1/0.5 3/0.5 6/2  7/4',
  rhythm:  '5/1.5 3/0.5 6/1.5 8/0.5  7/4',
  fire:    '1/0.5 1/0.5 3/1 1/0.5 1/0.5 4/1  0/4',
  depth:   '1/2 4/2  0/4',
  harmony: '0/2 -1/2  0/4'
};
const P8_END = P8.slice(0, 6).concat(['ii7 V7', 'I']);
/* ---- the marks on a performed Great Song, for the eye and the musician. They are never judged ----
   Beats count through the 8 bars (0 to 32). GREAT_SLURS, by tune: [from, to) holds the notes of one slur. A slur never
   holds a rest or a repeated note, so in the drum-like tunes the slurs are short. The engine cuts one where the hands change.
   GREAT_MARKS, by land: tempo word, dynamics [beat, mark], hairpins [from, to, 'cresc' | 'dim'] (never over beat 16, where part 2 starts). */
const GREAT_SLURS = {
  order:   [[0, 8], [8, 16], [16, 24], [24, 32]],
  wind:    [[0, 7], [7, 11], [11, 16], [16, 19], [19, 24], [24, 27], [27, 32]],
  swing:   [[0, 8], [8, 16], [16, 24], [24, 32]],
  rhythm:  [[1.5, 4], [5.5, 8], [9.5, 12], [12, 16], [17.5, 20], [20, 24], [24, 32]],
  fire:    [[0.5, 2.5], [2.5, 4.5], [4.5, 6.5], [6.5, 8], [8.5, 10.5], [10.5, 12], [12.5, 16], [16.5, 18.5], [18.5, 20], [20.5, 22.5], [22.5, 24], [24.5, 26.5], [26.5, 32]],
  depth:   [[0, 8], [8, 16], [16, 24], [24, 32]],
  harmony: [[0, 12], [24, 32]]
};
const GREAT_MARKS = {
  meadow:  { tempo: 'Gently', dyn: [[0, 'p'], [8, 'mp'], [20, 'mf'], [28, 'p']], hair: [[16, 20, 'cresc'], [24, 28, 'dim']] },
  bamboo:  { tempo: 'Gently', dyn: [[0, 'mp'], [12, 'mf'], [16, 'p'], [20, 'f'], [28, 'mp']], hair: [[8, 12, 'cresc'], [16, 20, 'cresc'], [24, 28, 'dim']] },
  neon:    { tempo: 'Moderately', dyn: [[0, 'mp'], [8, 'mf'], [16, 'f'], [24, 'mf'], [28, 'f']], hair: [[12, 16, 'cresc'], [24, 28, 'cresc']] },
  coast:   { tempo: 'Lively', dyn: [[0, 'mp'], [8, 'mf'], [24, 'f']], hair: [[20, 24, 'cresc']] },
  volcano: { tempo: 'Lively', dyn: [[0, 'mp'], [8, 'mf'], [20, 'f']], hair: [[16, 20, 'cresc']] },
  frost:   { tempo: 'Gently', dyn: [[0, 'p'], [16, 'mp'], [28, 'mf']], hair: [[24, 28, 'cresc']] },
  arcade:  { tempo: 'Gently', dyn: [[0, 'mp'], [12, 'p'], [24, 'mf'], [28, 'p']], hair: [[16, 24, 'cresc'], [24, 28, 'dim']] },
  castle:  { tempo: 'Moderately', dyn: [[0, 'mf'], [20, 'f']], hair: [[16, 20, 'cresc']] }
};
function greatLine(id) { const out = []; let b = 0; GREAT_LINES[id].trim().split(/\s+/).forEach(t => { if (b < 24 - 1e-6) out.push(t); b += +t.split('/')[1]; }); return out.join(' ') + ' ' + GREAT_ENDS[id]; }
const BAND_SONGS = {
  /* ---- Melody Meadow ---- */
  meadow_battle: { title: 'Tin Soldier March', mode: 'major', kit: 'classical', style: 'classical', motif: '0/1 -3/0.5 -3/0.5 0/1 2/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'V/7', 'IV', 'V7', 'I', 'vi', 'ii7 V7', 'I'],
        lead: '7/1 4/0.5 4/0.5 7/1 9/1  8/1 6/0.5 6/0.5 8/1 4/1  5/0.5 7/0.5 9/0.5 7/0.5 10/1 9/1  8/0.5 9/0.5 8/0.5 7/0.5 6/2  7/1 4/0.5 4/0.5 7/1 9/1  9/1 7/0.5 7/0.5 9/1 11/1  12/1 10/1 8/0.5 10/0.5 6/1  7/2 r/1 4/1',
        counter: '2/2 4/2  4/2 1/2  3/1 2/1 0/1 3/1  4/2 3/2  2/2 4/2  0/2 2/2  3/2 1/2  2/1 4/1 0/2' },
      { name: 'B', chords: ['IV', 'I/3', 'II7', 'V', 'IV', 'I/3', 'iv', 'V7'],
        lead: '5/1.5 4/0.5 5/1 7/1  9/2 4/2  8/1 7/0.5 5/0.5 #3/1 5/1  6/0.5 8/0.5 11/0.5 8/0.5 6/1 4/1  5/1.5 4/0.5 5/1 7/1  9/2 11/2  b12/1 10/1 7/1 b5/1  4/0.5 6/0.5 8/0.5 10/0.5 11/1 r/1',
        counter: '0/2 3/2  4/2 0/2  #3/2 1/2  4/1 3/1 1/1 -1/1  0/2 3/2  4/2 7/2  b5/2 3/2  1/2 -1/2' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['vi', 'iii', 'IV', 'I/3'], lead: '9/2 7/1 9/1  11/2 9/2  10/1 9/1 7/1 5/1  7/3 r/1', counter: '0/2 2/2  -1/2 2/2  0/2 3/2  4/2 2/2' },
      { name: 'D', dyn: .94, chords: ['ii7', 'I/3', 'IV iv', 'V7sus4 V7'], lead: '8/1 10/1 12/1 10/1  11/1.5 9/0.5 7/1 9/1  12/1 10/1 b12/1 10/1  11/1 8/1 6/0.5 8/0.5 11/1', counter: '3/2 1/2  2/2 4/2  3/2 3/2  4/2 3/2' }] },
  /* the Song of Order with a broken clockwork: the bass slips down by half steps */
  meadow_boss: { title: 'The Clockwork Conductor', mode: 'major', kit: 'clock', style: 'classical', motif: '0/1 4/2 2/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'V/7', 'bVII', 'IV/6', 'I', 'IV', 'bVI', 'V7'],
        lead: '7/1 11/2 9/1  8/1 11/2 10/1  10/0.5 8/0.5 b6/1 8/0.5 10/0.5 b13/1  12/1 10/0.5 9/0.5 7/2  7/1 11/2 9/1  7/1 10/2 12/1  b12/0.5 b9/0.5 7/0.5 b9/0.5 b12/1 14/1  13/1 11/0.5 10/0.5 8/1 6/1',
        counter: '2/4  4/4  3/2 1/2  0/2 3/2  2/4  3/4  0/2 b2/2  4/2 3/2' },
      { name: 'B', chords: ['vi', 'iii', 'bVI', 'bVII', 'IV', 'I/3', 'iv', 'V7'],
        lead: '9/1 7/0.5 9/0.5 12/1 11/1  11/1 9/0.5 8/0.5 6/2  7/0.5 b9/0.5 b12/1 b12/0.5 7/0.5 b9/1  8/0.5 10/0.5 b13/1 b13/0.5 8/0.5 10/1  12/1 10/0.5 12/0.5 14/1 12/1  11/1 9/0.5 11/0.5 14/2  b12/1 10/0.5 b12/0.5 10/1 7/1  8/1 6/1 8/1 11/1',
        counter: '0/2 2/2  2/2 4/2  b2/4  1/4  0/2 3/2  4/2 2/2  b5/2 3/2  4/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['I', 'bII', 'I', 'bII'], lead: '7/1 r/1 11/1 r/1  10/1 r/1 b12/1 r/1  11/1 r/1 9/1 r/1  10/1 b8/1 b5/1 r/1', counter: '' },
      { name: 'D', dyn: .94, chords: ['vi', 'II7', 'iv', 'V7'], lead: '9/0.5 7/0.5 9/0.5 12/0.5 14/2  12/0.5 #10/0.5 8/0.5 #10/0.5 12/2  b12/0.5 10/0.5 7/0.5 10/0.5 14/2  13/0.5 11/0.5 8/0.5 11/0.5 13/1 15/1', counter: '0/2 2/2  #3/2 1/2  3/2 b5/2  4/2 3/2' }] },
  crystal_waltz: { title: 'Crystal Waltz', mode: 'major', meter: 3, kit: 'musicbox', style: 'classical', motif: '0/2 3/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'iii', 'IV', 'I/3', 'ii7', 'V7', 'I', 'V7sus4 V7'], lead: '4/2 7/1  6/2 4/1  5/1 7/1 10/1  9/2 7/1  8/1 7/1 5/1  6/1 8/1 10/1  9/1 8/1 7/1  8/3', counter: '2/3  2/3  0/2 3/1  4/3  3/3  1/2 3/1  4/2 2/1  0/2 -1/1' },
      { name: 'B', chords: ['vi', 'iii', 'IV', 'I', 'ii7', 'vi', 'II7', 'V7'], lead: '9/2 7/1  6/2 4/1  5/1 4/1 5/1  4/3  8/2 10/1  9/1 7/1 5/1  #3/1 5/1 8/1  6/2 4/1', counter: '0/3  -1/3  0/3  2/2 4/1  3/3  2/3  1/3  1/2 -1/1' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['IV', 'iv', 'I/3', 'VI7'], lead: '12/2 10/1  b12/2 10/1  11/2 9/1  #7/1 9/1 11/1', counter: '0/3  0/3  2/3  2/3' },
      { name: 'D', dyn: .94, chords: ['ii7', 'V7', 'I/5', 'V7sus4 V7'], lead: '12/1 10/1 8/1  11/2 10/1  9/1 11/1 14/1  14/2 13/1', counter: '3/3  3/3  2/3  3/2 1/1' }] },
  /* ---- Bamboo Isles: the royal road (IV V iii vi) ---- */
  bamboo_battle: { title: 'Lantern Shore', mode: 'major', kit: 'pentatonic', style: 'pentatonic', motif: '0/1 -2/0.5 -4/0.5 -2/1 0/1',
    form: [
      { name: 'A', dyn: .93, chords: ['IVmaj7', 'V', 'iii7', 'vi7', 'ii7', 'V7sus4', 'Imaj9', 'I6'],
        lead: '9/1 7/0.5 5/0.5 7/1 9/1  8/1.5 7/0.5 4/2  4/0.5 6/0.5 8/1 9/0.5 8/0.5 6/1  5/1 7/0.5 5/0.5 2/2  5/0.5 7/0.5 8/1 9/0.5 8/0.5 7/1  8/1 9/0.5 8/0.5 4/2  7/0.5 8/0.5 9/1 11/1 9/0.5 8/0.5  7/2 5/1 4/1', counter: '2/4  1/4  1/4  0/4  0/4  0/4  1/4  0/4' },
      { name: 'B', chords: ['vi7', 'IVmaj7', 'V', 'I/3', 'vi7', 'IVmaj7', 'bVIImaj7', 'V7sus4'],
        lead: '12/1 11/0.5 9/0.5 11/2  9/1 7/0.5 9/0.5 5/2  8/0.5 9/0.5 8/0.5 7/0.5 8/1 11/1  9/1.5 8/0.5 7/1 4/1  12/1 11/0.5 9/0.5 11/2  9/1 7/0.5 9/0.5 12/2  12/1 10/0.5 8/0.5 b6/1 8/1  8/1 7/0.5 8/0.5 11/2', counter: '4/4  5/4  6/4  4/4  7/4  7/4  3/4  0/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['ii7', 'iii7', 'IVmaj7', 'V7sus4'], lead: '12/3 11/0.5 12/0.5  11/3 9/1  9/2 7/1 5/1  8/3 r/1', counter: '0/4  1/4  0/4  1/4' },
      { name: 'D', dyn: .94, chords: ['ii7', 'iii7', 'IVmaj7', 'V7sus4 V7'], lead: '5/0.5 7/0.5 8/1 12/1 11/1  9/0.5 11/0.5 13/1 11/2  12/0.5 11/0.5 9/1 12/1 14/1  15/2 13/2', counter: '0/4  1/4  2/4  0/2 -1/2' }] },
  bamboo_boss: { title: 'The Static Kitsune', mode: 'major', kit: 'pentatonic', style: 'pentatonic', motif: '0/1 -2/0.5 0/0.5 -2/0.5 -4/0.5 -5/1',
    form: [
      { name: 'A', dyn: .93, chords: ['vi', 'vi/5', 'IVmaj7', 'V', 'vi', 'ii7', 'bVIImaj7', 'III7'],
        lead: '9/1 7/0.5 9/0.5 7/0.5 5/0.5 4/1  5/1 7/0.5 9/0.5 7/0.5 5/0.5 5/1  10/0.5 12/0.5 14/1 12/0.5 10/0.5 9/1  11/1 8/1 6/0.5 8/0.5 4/1  9/1 7/0.5 9/0.5 12/1 11/1  10/1 8/0.5 10/0.5 5/2  b13/0.5 12/0.5 10/0.5 8/0.5 b6/1 10/1  9/1 #11/1 13/1 9/1', counter: '0/4  0/4  0/2 2/2  1/4  2/4  3/4  3/2 1/2  1/2 #4/2' },
      { name: 'B', chords: ['IVmaj7', 'V', 'iii7', 'vi7', 'IVmaj7', 'V', 'bVI', 'bVII'],
        lead: '7/0.5 9/0.5 12/2 11/0.5 9/0.5  8/0.5 11/0.5 13/1 11/2  9/0.5 11/0.5 13/1 11/0.5 8/0.5 6/1  7/1 9/1 5/2  7/0.5 9/0.5 12/2 14/1  13/1 11/0.5 8/0.5 11/2  b12/1 14/0.5 b12/0.5 b9/1 7/1  10/1 b13/0.5 10/0.5 8/1 b6/1', counter: '2/4  4/4  4/4  2/4  5/4  4/4  7/2 b5/2  8/2 3/2' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['vi', 'bVI', 'V', 'III7'], lead: '12/2 9/2  b12/2 b9/2  11/2 8/2  #11/2 13/1 9/1', counter: '0/4  0/4  1/4  1/2 #4/2' },
      { name: 'D', dyn: .94, chords: ['vi', 'V', 'IVmaj7', 'III7'], lead: '9/0.5 12/0.5 14/0.5 12/0.5 9/1 7/1  8/0.5 11/0.5 13/0.5 11/0.5 8/1 6/1  7/0.5 10/0.5 12/0.5 10/0.5 7/1 9/1  #11/1 13/1 9/1 #11/1', counter: '2/4  1/4  5/4  6/2 #4/2' }] },
  /* ---- Neon Alley ---- */
  jazz_battle: { title: 'Rainy Street Swing', mode: 'major', kit: 'jazz', style: 'jazz', motif: '0/0.5 2/0.5 3/0.5 5/0.5 3/1 0/1',
    form: [
      { name: 'A', dyn: .93, chords: ['Imaj7', 'vi7', 'ii7', 'V7', 'iii7', 'vi7', 'ii7 bII7', 'Imaj7'],
        lead: 'r/0.5 4/0.5 6/0.5 7/0.5 9/1 7/1  5/0.5 7/0.5 9/1 7/0.5 5/0.5 4/1  r/0.5 3/0.5 5/0.5 7/0.5 8/1 7/0.5 5/0.5  6/0.5 8/1 5/0.5 3/1 r/1  r/0.5 4/0.5 6/0.5 8/0.5 9/1 8/1  7/0.5 9/0.5 5/1 7/0.5 5/0.5 4/1  3/0.5 5/0.5 7/0.5 9/0.5 b8/0.5 b5/0.5 3/1  2/0.5 4/0.5 6/1 4/1 r/1', counter: 'r/4  r/4  r/4  r/3 8/0.5 6/0.5  r/4  r/4  r/4  r/3 9/0.5 6/0.5' },
      { name: 'B', chords: ['IVmaj7', 'iii7', 'iv7 bVII7', 'Imaj7', 'vi7', 'ii7', 'II7', 'V7'],
        lead: '9/1.5 7/0.5 5/1 9/1  8/1.5 6/0.5 4/2  7/0.5 b5/0.5 3/1 b6/0.5 8/0.5 10/1  9/1 6/0.5 7/0.5 4/2  5/0.5 7/0.5 9/0.5 11/0.5 12/1 11/1  10/1 8/0.5 7/0.5 5/2  #10/1 8/0.5 5/0.5 #3/1 5/1  3/0.5 4/0.5 6/0.5 8/0.5 5/1 4/1', counter: '2/4  1/4  0/2 1/2  2/4  0/4  0/4  0/4  -1/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['III7', 'III7', 'VI7', 'VI7'], lead: '9/1.5 8/0.5 6/2  r/0.5 #4/0.5 6/0.5 8/0.5 9/2  9/1.5 #7/0.5 5/2  r/0.5 #7/0.5 9/0.5 11/0.5 12/2', counter: '' },
      { name: 'D', dyn: .94, chords: ['II7', 'II7', 'V7', 'V7'], lead: '12/1.5 #10/0.5 8/2  r/0.5 #3/0.5 5/0.5 7/0.5 8/2  8/1.5 6/0.5 4/2  r/0.5 6/0.5 8/0.5 10/0.5 11/1 8/1', counter: '0/4  0/4  1/4  3/4' }] },
  jazz_boss: { title: 'Maestro Moonlight', mode: 'major', kit: 'jazz', style: 'jazz', motif: '0/0.5 1/0.5 0/0.5 -2/0.5 0/2',
    form: [
      { name: 'A', dyn: .93, chords: ['ii7', 'V7', 'Imaj7', 'vi7', 'iv7', 'bVII7', 'iii7 VI7', 'ii7 bII7'],
        lead: '5/0.5 7/0.5 5/0.5 3/0.5 5/2  6/0.5 8/0.5 6/0.5 4/0.5 6/2  9/0.5 11/0.5 9/0.5 7/0.5 4/2  7/1 5/1 9/2  10/0.5 b12/0.5 10/0.5 7/0.5 b5/2  8/0.5 10/0.5 8/0.5 b6/0.5 b12/2  11/0.5 9/0.5 8/1 #7/0.5 9/0.5 11/1  10/0.5 8/0.5 5/1 b8/0.5 b5/0.5 3/1', counter: 'r/2 3/2  r/2 3/2  r/2 2/2  r/2 0/2  r/2 3/2  r/2 1/2  1/2 #0/2  0/2 b1/2' },
      { name: 'B', chords: ['IVmaj7', 'V7', 'iii7', 'vi7', 'bVImaj7', 'bIImaj7', 'ii7', 'V7sus4 V7'],
        lead: '9/1.5 7/0.5 5/2  8/1.5 6/0.5 3/2  6/1 8/0.5 6/0.5 4/2  7/1 9/0.5 7/0.5 5/2  7/1 b9/0.5 7/0.5 11/2  7/1 b8/0.5 7/0.5 10/2  12/1 10/0.5 8/0.5 7/1 5/1  8/1 7/1 6/1 8/1', counter: '2/4  1/4  1/4  0/4  4/4  3/4  3/4  0/2 -1/2' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['Imaj7', 'bIImaj7', 'Imaj7', 'bIImaj7'], lead: '11/3 9/1  b12/3 10/1  11/3 9/1  b12/2 10/1 b8/1', counter: '2/4  3/4  2/4  3/4' },
      { name: 'D', dyn: .94, chords: ['iv7', 'bVII7', 'bVImaj7', 'V7sus4 V7'], lead: '10/0.5 b12/0.5 14/1 b12/1 10/1  b13/1 10/0.5 8/0.5 10/2  11/0.5 b9/0.5 7/1 b9/1 11/1  7/1 8/1 6/0.5 8/0.5 11/1', counter: '3/4  3/4  0/4  0/2 -1/2' }] },
  rooftop_waltz: { title: 'Rooftop Waltz', mode: 'major', meter: 3, kit: 'jazzwaltz', style: 'jazz', motif: '0/2 -1/1',
    form: [
      { name: 'A', dyn: .93, chords: ['Imaj7', 'IVmaj7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'bII7'], lead: '4/1.5 6/0.5 9/1  9/2 7/1  8/1.5 6/0.5 4/1  #7/2 5/1  7/1.5 5/0.5 3/1  6/1 8/1 10/1  9/1.5 8/0.5 6/1  b5/2 3/1', counter: '' },
      { name: 'B', chords: ['ii7', 'V7', 'Imaj7', 'VI7', 'ii7', 'vi7', 'bVIImaj7', 'V7sus4'], lead: '5/1 7/1 10/1  9/1 8/1 6/1  7/1.5 6/0.5 4/1  #7/1 9/1 11/1  12/2 10/1  9/1 7/1 5/1  b6/1 8/1 12/1  11/2 8/1', counter: '' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['IVmaj7', 'iv7', 'iii7', 'VI7'], lead: '9/2 7/1  b9/2 7/1  8/2 6/1  #7/2 9/1', counter: '' },
      { name: 'D', dyn: .94, chords: ['ii7', 'V7sus4', 'Imaj7', 'bII7'], lead: '10/1 12/1 8/1  11/2 10/1  9/1.5 8/0.5 6/1  10/2 b8/1', counter: '' }] },
  /* ---- Carnival Coast ---- */
  latin_battle: { title: 'Coral Bossa', mode: 'minor', kit: 'latin', style: 'latin', motif: '0/1.5 -2/0.5 0/1 3/1',
    form: [
      { name: 'A', dyn: .93, chords: ['i7', 'iv7', 'iiø7', 'V7', 'i7', 'VImaj7', 'iiø7 V7', 'i7'],
        lead: '4/1.5 2/0.5 r/0.5 4/0.5 7/1  9/1.5 7/0.5 r/0.5 5/0.5 7/1  8/1.5 7/0.5 5/1 3/1  #6/0.5 8/0.5 4/1 r/0.5 5/0.5 4/1  4/1.5 2/0.5 r/0.5 4/0.5 7/1  9/1.5 7/0.5 r/0.5 4/0.5 5/1  8/0.5 5/0.5 3/1 #6/0.5 8/0.5 4/1  7/1.5 6/0.5 4/2', counter: '2/4  0/4  0/4  #-1/4  2/4  2/4  1/2 #-1/2  2/4' },
      { name: 'B', chords: ['iv7', 'VII7', 'IIImaj7', 'VImaj7', 'iv7', 'i7/5', 'iiø7', 'V7'],
        lead: '7/0.5 8/0.5 9/1 7/1.5 5/0.5  6/0.5 7/0.5 8/1 6/1.5 3/0.5  4/0.5 6/0.5 9/1 8/1.5 6/0.5  7/1 9/0.5 7/0.5 5/2  10/1.5 9/0.5 7/1 9/1  11/1.5 9/0.5 7/2  12/1 10/0.5 8/0.5 7/1 5/1  #6/0.5 8/0.5 10/0.5 8/0.5 11/1 r/1', counter: '3/4  1/4  2/4  2/4  5/4  4/4  3/4  3/2 1/2' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['IIImaj7', 'VImaj7', 'iv7', 'V7'], lead: '11/2 9/1 8/1  9/2 7/2  10/2 9/1 7/1  8/2 #6/2', counter: '1/4  2/4  0/4  1/4' },
      { name: 'D', dyn: .94, chords: ['i7', 'bIImaj7', 'iiø7', 'V7'], lead: '11/0.5 9/0.5 7/1 9/1 11/1  12/0.5 10/0.5 b8/1 10/1 12/1  12/1.5 10/0.5 8/2  #6/0.5 8/0.5 10/0.5 8/0.5 11/2', counter: '2/4  3/4  3/4  3/2 1/2' }] },
  latin_boss: { title: 'The Coral Dragon', mode: 'minor', kit: 'latin', style: 'latin', motif: '0/1.5 0/0.5 -3/1.5 -2/0.5',
    form: [
      { name: 'A', dyn: .93, chords: ['i', 'VII', 'VI', 'V7', 'i', 'iv', 'bII', 'V7'],
        lead: '7/1.5 7/0.5 4/1.5 5/0.5  6/1.5 6/0.5 3/1.5 4/0.5  5/1.5 5/0.5 2/1.5 3/0.5  4/1.5 #6/0.5 8/2  11/1.5 11/0.5 9/1.5 10/0.5  12/1.5 12/0.5 10/1.5 9/0.5  b8/1.5 10/0.5 12/1 10/1  11/1 10/0.5 8/0.5 #6/2', counter: '2/4  1/4  0/4  1/4  4/4  3/4  3/4  3/4' },
      { name: 'B', chords: ['VI', 'VII', 'III', 'iv', 'VI', 'VII', 'iiø7', 'V7'],
        lead: '9/1.5 7/0.5 5/1.5 7/0.5  10/1.5 8/0.5 6/1.5 8/0.5  11/1.5 9/0.5 6/1.5 9/0.5  10/2 7/2  12/1 9/0.5 12/0.5 14/1 12/1  13/1 10/0.5 13/0.5 15/1 13/1  12/0.5 10/0.5 8/1 10/0.5 12/0.5 14/1  #13/1.5 11/0.5 8/1 #6/1', counter: '2/4  3/4  4/4  5/4  2/4  3/4  5/4  4/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['iv', 'iv', 'i', 'i'], lead: '10/1.5 10/0.5 12/2  10/1 9/1 7/2  7/1.5 7/0.5 9/2  11/1 9/1 7/2', counter: '3/4  0/4  2/4  4/4' },
      { name: 'D', dyn: .94, chords: ['bII', 'bII', 'V7', 'V7'], lead: 'b8/1.5 b8/0.5 10/1.5 12/0.5  b15/2 12/2  #13/1.5 11/0.5 8/1.5 #6/0.5  11/1 #13/1 15/2', counter: '3/4  5/4  4/4  3/2 1/2' }] },
  /* ---- Volcano Stage ---- */
  rock_battle: { title: 'Lava Road', mode: 'minor', kit: 'rock', style: 'rock', motif: '0/0.5 0/0.5 -1/1 0/1 -3/1',
    form: [
      { name: 'A', dyn: .93, chords: ['i', 'i', 'VI', 'VII', 'i', 'iv', 'VI', 'V'],
        lead: '7/0.5 7/0.5 r/0.5 6/0.5 7/1 4/1  2/0.5 3/0.5 4/1 r/1 3/0.5 2/0.5  7/1.5 9/0.5 7/1 5/1  8/1 10/1 8/1 6/1  11/0.5 11/0.5 r/0.5 9/0.5 11/1 7/1  10/1 12/1 10/1 7/1  9/0.5 12/0.5 11/0.5 12/0.5 9/1 7/1  #6/0.5 8/0.5 11/0.5 8/0.5 #13/2', counter: '0/4  0/4  0/4  1/4  2/4  0/4  2/4  1/4' },
      { name: 'B', chords: ['VI', 'VII', 'i', 'i7', 'iv', 'i/3', 'bII', 'V'],
        lead: '9/2 12/1 11/1  10/1.5 8/0.5 6/2  7/1 9/1 11/1 14/1  13/1.5 11/0.5 9/2  12/1 10/0.5 12/0.5 14/2  11/1 9/0.5 11/0.5 7/2  b8/0.5 10/0.5 12/1 b15/1 12/1  11/1 #13/1 15/1 r/1', counter: '2/4  3/4  4/4  4/4  3/4  2/4  3/4  1/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['iv', 'VI', 'i', 'VII'], lead: '10/3 9/1  9/3 7/1  11/3 9/1  8/3 r/1', counter: '3/4  2/4  2/4  1/4' },
      { name: 'D', dyn: .94, chords: ['iv', 'VI', 'bII', 'V'], lead: '10/0.5 10/0.5 r/0.5 10/0.5 12/1 14/1  9/0.5 9/0.5 r/0.5 9/0.5 12/1 14/1  b8/0.5 b8/0.5 r/0.5 b8/0.5 10/1 12/1  11/0.5 11/0.5 r/0.5 11/0.5 #13/2', counter: '0/4  2/4  3/4  1/4' }] },
  rock_boss: { title: 'The Magma Titan', mode: 'minor', kit: 'rock', style: 'rock', motif: '0/0.5 0/0.5 4/1 0/0.5 0/0.5 4/1',
    form: [
      { name: 'A', dyn: .93, chords: ['i', 'i', 'bII', 'i', 'i', 'VI', 'bII', 'V'],
        lead: '7/0.5 7/0.5 11/1 7/0.5 7/0.5 11/1  7/0.5 7/0.5 12/1 11/0.5 9/0.5 7/1  b8/0.5 b8/0.5 12/1 b8/0.5 b8/0.5 10/1  11/1 9/0.5 8/0.5 7/2  7/0.5 7/0.5 11/1 7/0.5 7/0.5 14/1  12/0.5 12/0.5 9/1 12/0.5 12/0.5 14/1  b15/1 12/0.5 10/0.5 b8/1 10/1  11/1 #13/0.5 11/0.5 8/2', counter: '2/4  2/4  3/4  2/4  4/4  2/4  5/4  4/4' },
      { name: 'B', chords: ['VI', 'VII', 'i/3', 'iv', 'VI', 'VII', 'V', 'V'],
        lead: '9/3 7/1  8/3 10/1  11/2 9/1 7/1  10/2 12/2  14/2 12/1 11/1  13/1.5 10/0.5 8/2  11/1 8/1 #6/1 8/1  #13/2 11/2', counter: '2/2 0/2  3/2 1/2  4/2 2/2  3/2 5/2  7/2 5/2  6/2 3/2  4/4  1/2 4/2' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['i', 'bII', 'i', 'bII'], lead: '7/3 r/1  b8/3 r/1  9/2 7/2  10/1 b8/1 5/2', counter: '2/4  3/4  4/4  3/4' },
      { name: 'D', dyn: .94, chords: ['iv', 'VI', 'VII', 'V'], lead: '10/1 12/1 14/2  12/1 14/1 9/2  13/1 10/1 8/2  11/1 #13/1 15/2', counter: '3/4  2/4  1/4  4/2 1/2' }] },
  /* ---- Frost Cathedral ---- */
  baroque_battle: { title: 'Snow Steps Minuet', mode: 'major', meter: 3, kit: 'baroque', style: 'baroque', motif: '0/1 -3/1 2/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'V/7', 'vi', 'iii', 'IV', 'I/3', 'ii V7', 'I'], lead: '4/1 9/0.5 8/0.5 7/1  8/0.5 7/0.5 8/0.5 6/0.5 4/1  5/1 7/0.5 6/0.5 5/1  4/0.5 5/0.5 6/0.5 4/0.5 2/1  5/1 10/1 9/0.5 10/0.5  9/0.5 8/0.5 9/0.5 7/0.5 4/1  10/0.5 9/0.5 8/0.5 7/0.5 6/1  7/2 r/1', counter: '2/2 4/1  4/2 1/1  0/2 2/1  2/1 1/1 -1/1  0/2 3/1  2/2 0/1  3/2 1/1  0/1 2/1 4/1' },
      { name: 'B', chords: ['vi', 'ii', 'V', 'I', 'IV', 'viio', 'iii', 'V7'], lead: '9/1 7/0.5 8/0.5 9/1  10/1 8/0.5 9/0.5 10/1  11/1 8/0.5 9/0.5 8/1  9/0.5 8/0.5 7/0.5 6/0.5 7/1  12/1 10/0.5 11/0.5 12/1  10/1 8/0.5 9/0.5 10/1  9/1 7/0.5 8/0.5 9/1  8/0.5 7/0.5 6/0.5 5/0.5 4/1', counter: 'r/1 0/1 2/1  r/1 3/1 5/1  r/1 4/1 6/1  4/2 2/1  r/1 3/1 5/1  r/1 1/1 3/1  r/1 2/1 4/1  3/1 1/1 -1/1' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['vi', 'III7', 'vi', 'V/7'], lead: '12/1 9/1 7/1  #11/1 13/1 9/1  12/1 14/1 9/1  11/1 8/1 6/1', counter: '2/3  2/3  0/3  1/3' },
      { name: 'D', dyn: .94, chords: ['I', 'IV', 'ii', 'V7sus4 V7'], lead: '7/0.5 8/0.5 9/0.5 7/0.5 11/1  12/0.5 11/0.5 10/0.5 12/0.5 14/1  12/0.5 10/0.5 8/0.5 10/0.5 12/1  7/2 6/1', counter: '2/3  3/3  3/3  3/2 1/1' }] },
  baroque_boss: { title: 'The Frozen Organist', mode: 'major', kit: 'organ', style: 'baroque', motif: '0/0.5 -1/0.5 0/1 -3/1 -5/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'V/7', 'iv/b6', 'V7', 'I', 'IV', 'bVI', 'V7sus4 V7'],
        lead: '7/0.5 6/0.5 7/1 4/0.5 2/0.5 0/1  8/0.5 7/0.5 8/1 6/0.5 4/0.5 1/1  b5/0.5 7/0.5 10/0.5 7/0.5 b5/1 3/1  6/0.5 8/0.5 10/0.5 8/0.5 6/1 4/1  7/0.5 6/0.5 7/1 9/0.5 7/0.5 4/1  5/0.5 4/0.5 5/1 10/0.5 9/0.5 7/1  b12/1 b9/0.5 7/0.5 b5/1 7/1  8/1 7/1 6/2', counter: '2/4  4/4  3/4  3/4  2/4  0/4  0/4  3/2 1/2' },
      { name: 'B', chords: ['vi7', 'iii', 'bVI', 'bVII', 'vi', 'ii7', 'bII', 'V7'],
        lead: '9/1 12/1 11/1 9/1  11/1 9/0.5 8/0.5 6/2  b9/0.5 7/0.5 b5/0.5 7/0.5 b12/2  10/0.5 8/0.5 b6/0.5 8/0.5 b13/2  12/1 9/0.5 12/0.5 14/1 12/1  10/1 12/0.5 10/0.5 8/2  b8/0.5 10/0.5 b12/1 b15/1 b12/1  11/0.5 10/0.5 8/0.5 6/0.5 4/2', counter: '0/4  -1/4  0/4  1/4  2/4  3/4  3/4  1/2 -1/2' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['iv', 'I/5', 'II7', 'V'], lead: 'b12/2 10/2  11/2 9/2  #10/2 12/2  11/4', counter: '0/4  2/4  1/4  1/4' },
      { name: 'D', dyn: .94, chords: ['vi', 'V', 'IV', 'V7'], lead: '9/0.5 8/0.5 9/0.5 11/0.5 12/1 9/1  8/0.5 7/0.5 8/0.5 10/0.5 11/1 8/1  7/0.5 6/0.5 7/0.5 9/0.5 10/1 7/1  6/0.5 8/0.5 10/0.5 11/0.5 13/2', counter: '2/4  1/4  0/4  3/2 1/2' }] },
  /* ---- Starlight Arcade ---- */
  chip_battle: { title: 'Pixel Peaks', mode: 'major', kit: 'chip', style: 'chip', motif: '0/0.5 2/0.5 4/1 2/1 0/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'V/7', 'vi', 'IV', 'I/3', 'IV', 'bVI bVII', 'I'],
        lead: '4/0.5 7/0.5 9/1 7/0.5 9/0.5 11/1  11/0.5 8/0.5 6/1 8/1 11/1  9/0.5 7/0.5 9/0.5 11/0.5 12/1 9/1  10/0.5 9/0.5 7/0.5 5/0.5 7/2  11/0.5 9/0.5 7/0.5 9/0.5 11/1 14/1  12/1 10/0.5 12/0.5 14/2  b12/0.5 14/0.5 b9/1 b13/0.5 15/0.5 10/1  14/1 11/0.5 14/0.5 14/2', counter: '2/4  4/4  2/4  0/4  4/4  3/4  0/2 1/2  2/4' },
      { name: 'B', chords: ['vi', 'iii', 'IVmaj7', 'I', 'vi7', 'iii', 'ii', 'V'],
        lead: '9/1 12/0.5 11/0.5 9/1 7/1  6/1 9/0.5 8/0.5 6/1 4/1  5/0.5 7/0.5 10/0.5 7/0.5 9/1 7/1  11/3 r/1  12/1 14/0.5 12/0.5 11/1 9/1  11/1 13/0.5 11/0.5 9/1 6/1  8/0.5 10/0.5 12/0.5 10/0.5 8/1 12/1  11/0.5 13/0.5 15/0.5 13/0.5 11/2', counter: '0/4  2/4  0/4  2/2 4/2  2/4  4/4  3/4  4/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['IVmaj7', 'V', 'iii', 'vi'], lead: '12/3 r/1  11/3 r/1  9/1 11/1 13/2  12/3 r/1', counter: '2/4  1/4  4/4  0/4' },
      { name: 'D', dyn: .94, chords: ['IVmaj7', 'V', 'bVI', 'bVII'], lead: '9/0.5 10/0.5 12/1 10/0.5 9/0.5 7/1  8/0.5 10/0.5 11/1 13/2  b12/0.5 14/0.5 b12/0.5 b9/0.5 7/2  b13/0.5 15/0.5 b13/0.5 10/0.5 8/2', counter: '2/4  4/4  0/4  1/4' }] },
  chip_boss: { title: 'The Mecha Maestro', mode: 'major', kit: 'chip', style: 'chip', motif: '0/1 -2/0.5 0/0.5 2/1 0/1',
    form: [
      { name: 'A', dyn: .93, chords: ['I', 'I/3', 'IV', 'V', 'vi', 'IV', 'bVI', 'bVII'],
        lead: '11/1 9/0.5 11/0.5 14/1 11/1  9/1 7/0.5 9/0.5 11/1 9/1  10/1 7/0.5 10/0.5 12/1 10/1  11/1 8/0.5 11/0.5 13/1 11/1  12/1 9/0.5 12/0.5 14/1 12/1  12/0.5 10/0.5 7/0.5 10/0.5 12/2  b12/0.5 b12/0.5 b9/1 7/0.5 b9/0.5 b12/1  b13/0.5 b13/0.5 10/1 8/0.5 10/0.5 b13/1', counter: '2/4  4/4  5/4  6/4  7/4  5/4  b2/4  1/4' },
      { name: 'B', chords: ['vi', 'V', 'IV', 'I/3', 'ii', 'vi', 'bII', 'V'],
        lead: '9/1.5 11/0.5 12/2  11/1.5 8/0.5 6/2  10/1.5 12/0.5 14/2  11/1 9/1 7/2  8/0.5 10/0.5 12/1 10/0.5 8/0.5 5/1  7/0.5 9/0.5 12/1 9/0.5 7/0.5 5/1  b8/0.5 10/0.5 b12/0.5 10/0.5 b15/2  13/0.5 11/0.5 8/0.5 11/0.5 13/1 15/1', counter: '0/4  1/4  0/4  2/4  3/4  2/4  3/4  4/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['vi', 'vi', 'bVI', 'bVI'], lead: '9/0.5 r/0.5 9/0.5 r/0.5 12/1 9/1  7/0.5 r/0.5 7/0.5 r/0.5 9/2  b9/0.5 r/0.5 b9/0.5 r/0.5 b12/1 b9/1  7/0.5 r/0.5 7/0.5 r/0.5 b5/2', counter: '0/4  2/4  0/4  b2/4' },
      { name: 'D', dyn: .94, chords: ['ii', 'iii', 'IV', 'V'], lead: '8/0.5 10/0.5 12/1 8/0.5 10/0.5 12/1  9/0.5 11/0.5 13/1 9/0.5 11/0.5 13/1  10/0.5 12/0.5 14/1 10/0.5 12/0.5 14/1  11/0.5 13/0.5 15/1 13/2', counter: '3/4  4/4  5/4  4/4' }] },
  /* ---- the castle ---- */
  castle_battle: { title: 'Hall of Echoes', mode: 'minor', kit: 'castle', style: 'classical', motif: '0/1.5 1/0.5 0/1 -2/1',
    form: [
      { name: 'A', dyn: .93, chords: ['i', 'i/7', 'VI', 'V', 'i', 'iv', 'bII', 'V'],
        lead: '4/1.5 5/0.5 4/1 2/1  7/3 6/1  5/1 7/1 9/1 7/1  #6/2 8/2  9/1.5 10/0.5 9/1 7/1  12/3 10/1  b8/1 10/1 12/1 10/1  11/2 #13/2', counter: '2/4  2/4  0/4  1/4  4/4  5/4  3/4  4/2 1/2' },
      { name: 'B', chords: ['VI', 'VII', 'i', 'i/7', 'iv', 'i/3', 'iiø7', 'V'],
        lead: '7/1 5/0.5 7/0.5 9/2  8/1 6/0.5 8/0.5 10/2  11/1.5 10/0.5 9/0.5 8/0.5 7/1  9/1 7/1 6/2  10/1 7/0.5 10/0.5 12/2  11/1 9/0.5 11/0.5 14/2  12/1 10/1 8/1 12/1  11/1 8/1 #6/1 4/1', counter: '2/4  3/4  4/4  2/4  5/4  4/4  3/4  1/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['VI', 'i/5', 'iv', 'V'], lead: '9/3 10/1  11/3 9/1  10/2 12/2  11/4', counter: '2/4  4/4  3/4  1/4' },
      { name: 'D', dyn: .94, chords: ['i', 'bII', 'iiø7', 'V7'], lead: '7/1 9/1 11/1 14/1  12/1 10/1 b8/2  12/1 10/1 8/1 10/1  #13/1 11/1 8/1 #6/1', counter: '2/4  3/4  3/4  3/2 1/2' }] },
  /* the theme itself in minor, over a bass that sinks by half steps: do, ti, te, la, le, sol */
  castle_boss: { title: 'The Noise King', mode: 'minor', kit: 'castle', style: 'classical', motif: '0/1 4/2 2/1',
    form: [
      { name: 'A', dyn: .93, chords: ['i', 'V/#7', 'i/7', 'IV/#6', 'VI', 'i/5', 'iiø7', 'V7'],
        lead: '7/1 11/2 9/1  8/1 11/2 10/1  9/1 7/2 8/1  10/2 #12/2  12/1 14/2 12/1  11/1 14/2 9/1  10/1 9/1 8/1 7/1  #6/2 11/2', counter: '2/4  1/4  4/4  3/4  2/4  2/4  3/4  3/2 1/2' },
      { name: 'B', chords: ['iv', 'V', 'i', 'VI', 'iv', 'bII', 'V7', 'V7'],
        lead: '10/1.5 12/0.5 14/1 12/1  11/1.5 #13/0.5 15/2  14/1 11/0.5 9/0.5 7/1 9/1  12/2 9/2  10/0.5 12/0.5 14/1 12/1 10/1  b15/1 12/0.5 10/0.5 b8/2  11/1 10/1 8/1 #6/1  11/0.5 11/0.5 11/1 #13/2', counter: '5/4  4/4  4/4  2/4  3/4  3/4  3/4  4/4' },
      { name: 'C', dl: -1, dyn: .8, nofill: true, chords: ['III', 'VII', 'VI', 'III'], lead: '9/1 13/2 11/1  10/1 13/2 12/1  12/1 9/2 10/1  11/3 r/1', counter: '4/4  3/4  2/4  2/4' },
      { name: 'D', dyn: .94, chords: ['iv', 'bII', 'i/5', 'V7'], lead: '10/1 12/2 14/1  b15/2 12/1 10/1  11/1 14/2 9/1  8/1 #6/1 11/2', counter: '3/4  3/4  2/4  1/4' }] }
};

/* ---- the clock band (first guardian): ticking wood, plucked strings, low winds ---- */
KITS.clock = { name: 'Clockwork', g: 1.1, dg: .72, parts: [
  { r: 'bass', i: 'pizz', s: 'march', lo: 36, v: .85 }, { r: 'bass', i: 'tuba', s: 'march', lo: 34, v: .7, from: 1 }, { r: 'comp', i: 'pizz', s: 'ost8', n: 3, lo: 53, hi: 69, v: .56 }, { r: 'comp', i: 'celesta', s: 'ost16', n: 2, lo: 67, hi: 86, v: .3, from: 1 },
  { r: 'pad', i: 'trem', n: 3, lo: 52, hi: 70, v: .34, from: 1 }, { r: 'counter', i: 'horn', v: .5, from: 1 }, { r: 'lead', i: 'bassoon', oct: -12, v: .7, to: 1 }, { r: 'lead', i: 'clarinet', v: .72 }, { r: 'lead', i: 'trumpet', short: 'tptstac', v: .72, from: 2 }, { r: 'lead', i: 'xylo', oct: 12, v: .36, from: 1 }, { r: 'comp', i: 'spic', s: 'ost16', n: 2, lo: 53, hi: 68, v: .5, from: 3 }],
  drums: [{ wood: 'x.......x.......', woodL: '....x.......x...' }, { wood: 'x...o...x...o...', woodL: '..x...x...x...x.', bdrumS: 'x.......x.......', triM: '....x.......x...' }, { wood: 'x...x...x...x...', woodL: '..x...x...x...x.', bdrum: 'X.......x.......', msnare: '....x..o....x.oo', anvil: '............o...' }, { wood: 'xoxoxoxoxoxoxoxo', bdrum: 'X...x...X...x...', msnare: 'o.oxo.oxo.oxoxxx', anvil: '....x.......x...' }],
  fill: { msnare: '........xoxoxxXX', wood: '........x.x.x.x.' }, safe: { hat: 'x...x...x...x...', clap: '..o...o...o...o.' } };
/* a land without its song: a lonely music box over cold strings */
KITS.lost = { name: 'Lost', g: 2.1, parts: [{ r: 'pad', i: 'trem', n: 3, lo: 53, hi: 70, v: .3 }, { r: 'comp', i: 'harp', s: 'roll', n: 3, lo: 52, hi: 88, v: .3 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .34 }, { r: 'lead', i: 'mbox', oct: 24, v: .7 }, { r: 'counter', i: 'choir', v: .34 }], drums: [{}, {}, {}, {}], fill: {}, safe: {} };

/* ---- solo chords for the Practice Room and the Composer Studio ---- */
const SOLO_MAJOR = { 1: [['I'], ['V I'], ['IV I'], ['I V']], 2: [['I', 'V I'], ['IV', 'V I'], ['ii', 'V I'], ['vi', 'IV V'], ['I', 'IV V'], ['I', 'V/7']], 4: [['I', 'IV', 'V', 'I'], ['I', 'vi', 'ii V', 'I'], ['IV', 'V', 'iii', 'vi'], ['I', 'V/7', 'vi', 'IV V']] };
const SOLO_MINOR = { 1: [['i'], ['V i'], ['iv i']], 2: [['i', 'V i'], ['iv', 'V i'], ['VI', 'iv V'], ['i', 'iio V']], 4: [['i', 'iv', 'V', 'i'], ['i', 'VI', 'iv V', 'i'], ['i', 'VII', 'VI', 'V']] };
Object.keys(BAND_SONGS).forEach(id => { const s = BAND_SONGS[id]; s.solo = s.mode === 'minor' ? SOLO_MINOR : SOLO_MAJOR; });

/* ---- the lands on the road: the Great Song of each land. Before it is free: only a music box remembers bits of it ---- */
const LAND_SONGS = { meadow: ['order', 'classical', 84], bamboo: ['wind', 'pentatonic', 88], neon: ['swing', 'jazz', 104], coast: ['rhythm', 'latin', 96], volcano: ['fire', 'rock', 108], frost: ['depth', 'baroque', 84], arcade: ['harmony', 'chip', 116], castle: ['order', 'castle', 92] };
const holes = (str, keep) => { let b = 0; return str.trim().split(/\s+/).map(t => { const d = +t.split('/')[1], bar = Math.floor(b / 4 + 1e-6); b += d; return keep.indexOf(bar % 8) >= 0 ? t : 'r/' + d; }).join(' '); };
const up = (str, k) => str.replace(/(^|\s)(#|b)?(-?\d+)\//g, (m, a, acc, n) => `${a}${acc || ''}${+n + k}/`);
Object.keys(LAND_SONGS).forEach(w => {
  const [id, kit, bpm] = LAND_SONGS[w], jazz = kit === 'jazz', ch = jazz ? ['I6', 'V7/7', 'vi7', 'iii7', 'IVmaj7', 'I6/3', 'ii7', 'V7sus4 V7'] : kit === 'pentatonic' ? ['Iadd9', 'V/7', 'vi7', 'iii7', 'IVmaj7', 'I/3', 'ii7', 'V7sus4 V7'] : P8, har = jazz || kit === 'pentatonic' ? GREAT_LINES.harmonyJazz : GREAT_LINES.harmony, line = id === 'depth' || id === 'harmony' ? GREAT_LINES.order : GREAT_LINES[id], k4 = kit === 'baroque' ? 'organ' : kit;
  BAND_SONGS['lost_' + w] = { title: 'A land without its song', mode: 'major', kit: 'lost', style: 'classical', bpm: 66, key: w === 'castle' ? 'Am' : 'D', form: [{ name: 'A', chords: ch, lead: holes(line, [0, 1, 4]), counter: har, dyn: .9 }, { name: 'B', chords: ['vi', 'iii', 'IVmaj7', 'I/3', 'ii7', 'vi', 'IV', 'V7sus4'], lead: holes(GREAT_LINES.order, [2, 3, 6]), dyn: .8 }] };
  if (w === 'castle') Object.assign(BAND_SONGS.lost_castle, { mode: 'minor', form: [{ name: 'A', chords: ['i', 'V/#7', 'i/7', 'IV/#6', 'VI', 'i/5', 'iiø7', 'V7'], lead: holes(BAND_SONGS.castle_boss.form[0].lead, [0, 1, 4, 5]), counter: '2/4 1/4 4/4 3/4 2/4 2/4 3/4 1/4' }] });
  BAND_SONGS['free_' + w] = { title: 'Song of the free land', home: w === 'neon' || w === 'arcade' ? 28 : 0, mode: 'major', kit: k4 === 'organ' ? 'baroque' : k4, style: 'classical', bpm, key: { meadow: 'D', bamboo: 'G', neon: 'F', coast: 'D', volcano: 'G', frost: 'C', arcade: 'G', castle: 'D' }[w], form: [
    { name: 'A', chords: ch, lead: up(line, id === 'fire' || id === 'wind' ? 7 : id === 'order' ? 0 : 0), counter: har, lv: 1 }, { name: 'B', chords: ch, lead: GREAT_LINES.soar, counter: id === 'wind' ? up(GREAT_LINES.wind, 7) : har, lv: 2 },
    { name: 'C', chords: ['vi', 'iii', 'IVmaj7', 'I/3', 'ii7', 'vi', jazz ? 'iv7 bVII7' : 'II7', 'V7sus4 V7'], lead: '9/1.5 8/0.5 7/1 5/1  6/1.5 5/0.5 4/2  5/1 7/1 9/1.5 7/0.5  4/3 4/1  8/1.5 7/0.5 5/1 3/1  9/1.5 7/0.5 5/2  ' + (jazz ? '7/1 b5/1 b6/1 8/1' : '#3/1 5/1 8/1 9/1') + '  8/2 6/2', lv: 1 }, { name: 'A2', chords: ch.slice(0, 7).concat(['V7sus4 V7']), lead: GREAT_LINES.crown.replace(/10\/1 9\/1 8\/1 6\/1\s+7\/4$/, '10/1 9/1 8/1 7/1  8/2 6/2'), counter: up(line, id === 'rhythm' || id === 'swing' ? 0 : 0), lv: 2 }] };
});

/* ---- title, story, victory, ending ---- */
const S_ = (i, v, o) => Object.assign({ r: 'pad', i, n: 3, lo: 52, hi: 71, v }, o || {});
Object.assign(BAND_SONGS, {
  title: { title: 'The Song of Melodia', g: 1.25, mode: 'major', kit: 'classical', style: 'classical', key: 'D', bpm: 78, form: [
    { name: 'Intro', once: true, nofill: true, nocrash: true, chords: ['I', 'IV/1', 'I', 'V7sus4'], drums: {}, dyn: .7, lead: 'r/4 r/4 r/4 r/4', parts: [{ r: 'comp', i: 'harp', s: 'roll', n: 3, lo: 50, hi: 90, v: .7 }, S_('strings', .34), { r: 'comp', i: 'celesta', s: 'arp8', n: 3, lo: 72, hi: 96, v: .2 }] },
    { name: 'A', nofill: true, nocrash: true, chords: P8, drums: {}, dyn: .78, lead: GREAT_LINES.order, counter: GREAT_LINES.harmony, parts: [{ r: 'lead', i: 'piano', oct: 12, v: .92 }, { r: 'comp', i: 'piano', s: 'ballad', lo: 36, v: .6 }, { r: 'counter', i: 'strings', v: .4 }, S_('strings', .2, { lo: 50, hi: 70 })] },
    { name: 'A2', nocrash: true, chords: P8, dyn: .88, drums: { triM: 'x.......x.......', bdrumS: 'o...............' }, lead: GREAT_LINES.soar, counter: up(GREAT_LINES.wind, 7), parts: [{ r: 'lead', i: 'strings', oct: 12, v: .72 }, { r: 'lead', i: 'horn', v: .5 }, { r: 'counter', i: 'flute', oct: 0, v: .4 }, { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 57, hi: 88, v: .44 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .5 }, { r: 'bass', i: 'pizz', s: 'march', lo: 36, v: .5 }, S_('strings', .26), { r: 'guide', i: 'clarinet', lo: 57, hi: 71, v: .34 }] },
    { name: 'B', nofill: true, nocrash: true, chords: ['vi7', 'iii7', 'IVmaj7', 'I/3', 'ii7', 'vi7', 'II7', 'V7sus4 V7'], dyn: .8, drums: {}, lead: '9/1.5 8/0.5 7/1 5/1  6/1.5 5/0.5 4/2  5/1 7/1 9/1.5 7/0.5  4/3 4/1  8/1.5 7/0.5 5/1 3/1  9/1.5 7/0.5 5/2  #3/1 5/1 8/1 9/1  8/2 6/2', counter: '0/2 2/2  -1/2 1/2  0/4  2/4  3/4  2/2 0/2  0/4  0/2 -1/2', parts: [{ r: 'lead', i: 'oboe', v: .78 }, { r: 'comp', i: 'piano', s: 'ballad', lo: 36, v: .5 }, { r: 'counter', i: 'horn', v: .4 }, S_('strings', .3), { r: 'comp', i: 'harp', s: 'roll', n: 3, lo: 57, hi: 93, v: .34 }] },
    { name: 'A3', chords: P8.slice(0, 7).concat(['V7sus4 V7']), dyn: 1, lv: 2, drums: { msnareS: 'x..ox.x.x..ox.oo', bdrumS: 'x.......x.......', triM: '....x.......x...' }, lead: GREAT_LINES.crown.replace(/10\/1 9\/1 8\/1 6\/1\s+7\/4$/, '10/1 9/1 8/1 7/1  8/2 6/2'), counter: up(GREAT_LINES.rhythm, 0), parts: [{ r: 'lead', i: 'strings', oct: 0, v: .8 }, { r: 'lead', i: 'trumpet', v: .56 }, { r: 'lead', i: 'choir', v: .4 }, { r: 'lead', i: 'flute', oct: 12, v: .4 }, { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 60, hi: 90, v: .44 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .6 }, { r: 'bass', i: 'trombone', s: 'pedal', lo: 38, v: .44 }, S_('strings', .36), { r: 'guide', i: 'horn', lo: 55, hi: 70, v: .6 }, { r: 'counter', i: 'horn', oct: -12, v: .4 }] },
    { name: 'Tag', nofill: true, nocrash: true, chords: ['I', 'IV/1', 'iv/1', 'V7sus4'], dyn: .7, drums: {}, lead: '7/3 4/1  5/3 7/1  b5/3 7/1  8/4', parts: [{ r: 'lead', i: 'piano', oct: 0, v: .8 }, { r: 'comp', i: 'harp', s: 'roll', n: 3, lo: 50, hi: 90, v: .56 }, S_('strings', .34), { r: 'comp', i: 'celesta', s: 'arp8', n: 3, lo: 72, hi: 96, v: .2 }] }] },
  story: { title: 'Once in Melodia', home: 28, g: 1.35, mode: 'major', kit: 'lost', style: 'classical', key: 'F', bpm: 72, form: [
    { name: 'A', chords: P8, drums: {}, lead: GREAT_LINES.order, counter: GREAT_LINES.harmony, parts: [{ r: 'lead', i: 'celesta', oct: 12, v: .72 }, { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 55, hi: 84, v: .46 }, { r: 'counter', i: 'strings', v: .42 }, S_('strings', .24)] },
    { name: 'B', chords: ['vi', 'V/7', 'bVI', 'V', 'vi', 'IV', 'iv', 'V7sus4 V7'], drums: {}, lead: '9/1.5 8/0.5 7/2  8/1.5 7/0.5 6/2  b9/1.5 7/0.5 b5/2  6/4  9/1.5 8/0.5 7/2  5/1 7/1 10/2  b5/1 7/1 10/2  8/2 6/2', counter: '0/4  4/4  0/4  1/4  2/4  0/4  0/4  0/2 -1/2', parts: [{ r: 'lead', i: 'oboe', v: .7 }, { r: 'comp', i: 'harp', s: 'roll', n: 3, lo: 50, hi: 84, v: .5 }, { r: 'pad', i: 'trem', n: 3, lo: 52, hi: 72, v: .36 }, { r: 'counter', i: 'choir', v: .4 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .5 }] }] },
  win: { title: 'Victory', g: .9, mode: 'major', kit: 'classical', style: 'classical', key: 'C', bpm: 138, loop: false, form: [{ name: 'A', nofill: true, chords: ['I V/7', 'IV V7', 'I', 'I'], lv: 3, dyn: .95, drums: { msnare: 'x.xxx.x.x.xxx.xx', bdrumS: 'x.......x.......', clash: 'x...............' }, lead: '7/0.5 11/1 9/0.5 8/0.5 11/1 10/0.5  10/0.5 7/0.5 8/1 11/2  14/4  r/4', parts: [{ r: 'lead', i: 'trumpet', short: 'tptstac', v: .84 }, { r: 'lead', i: 'horn', oct: -12, v: .6 }, { r: 'lead', i: 'glock', oct: 12, v: .4 }, { r: 'comp', i: 'harp', s: 'arp16', n: 3, lo: 60, hi: 96, v: .44 }, { r: 'bass', i: 'tuba', s: 'march', lo: 34, v: .8 }, S_('strings', .5), S_('choir', .36)] }] },
  freed: { title: 'The noise lifts', mode: 'major', kit: 'classical', style: 'classical', key: 'D', bpm: 82, loop: false, form: [{ name: 'A', nofill: true, chords: ['bVI', 'bVII', 'I', 'V/7', 'vi', 'IV', 'V7sus4 V7', 'I', 'I'], lv: 2, dyn: .95, drums: { bdrumS: 'x...............', triM: 'x.......x.......' }, lead: '7/2 b9/2  8/2 10/2  9/1 11/2 9/1  8/1 11/2 10/1  9/1 7/2 8/1  10/2 12/2  11/2 10/1 8/1  7/4  r/4', parts: [{ r: 'lead', i: 'strings', oct: 0, v: .8 }, { r: 'lead', i: 'choir', v: .5 }, { r: 'lead', i: 'trumpet', v: .5 }, { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 57, hi: 92, v: .54 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .6 }, { r: 'bass', i: 'trombone', s: 'pedal', lo: 38, v: .4 }, S_('strings', .36), { r: 'guide', i: 'horn', lo: 55, hi: 70, v: .56 }] }] },
  lose: { title: 'Rest', home: 30, g: 1.35, mode: 'minor', kit: 'classical', style: 'classical', key: 'Am', bpm: 70, loop: false, form: [{ name: 'A', nofill: true, chords: ['i', 'VImaj7', 'iv V', 'i'], lv: 0, dyn: 1.2, drums: {}, lead: '0/1 4/2 2/1  5/2 4/2  3/1 2/1 1/2  0/4', parts: [{ r: 'lead', i: 'piano', oct: 0, v: .8 }, { r: 'comp', i: 'piano', s: 'roll', n: 3, lo: 45, hi: 72, v: .5 }, S_('strings', .4), { r: 'lead', i: 'clarinet', oct: -12, v: .4 }] }] },
  levelup: { title: 'Level up', home: 30, mode: 'major', kit: 'classical', style: 'classical', key: 'C', bpm: 150, loop: false, form: [{ name: 'A', nofill: true, nocrash: true, chords: ['I IV', 'I'], lv: 2, drums: { triM: 'x...x...x.......' }, lead: '0/0.5 2/0.5 4/0.5 7/0.5 9/0.5 10/0.5 11/1  14/4', parts: [{ r: 'lead', i: 'glock', oct: 12, v: .7 }, { r: 'lead', i: 'harp', oct: 0, v: .8 }, { r: 'lead', i: 'flute', oct: 12, v: .5 }, S_('strings', .4)] }] }
});
/* the ending: the seven songs join one after another, then all together */
(() => {
  const G = GREAT_LINES, L = (i, line, o) => Object.assign({ r: 'line', i, line, v: .6 }, o || {}), dep = L('piano', G.depth, { oct: -12, v: .7 }), har = [L('strings', G.harmony, { v: .5 }), L('choir', G.harmony, { oct: 12, v: .34 })], win = L('flute', up(G.wind, 7), { v: .5 }), swi = L('sax', G.swing, { v: .56 }), rhy = L('marimba', G.rhythm, { oct: 0, v: .6 }), fir = L('horn', G.fire, { v: .56 }), firb = L('spic', G.fire, { oct: 0, v: .6 });
  BAND_SONGS.ending = { title: 'The Song of Melodia, together', mode: 'major', kit: 'classical', style: 'classical', key: 'C', bpm: 88, form: [
    { name: '1', nofill: true, nocrash: true, chords: P8, drums: {}, dyn: .75, lead: G.order, parts: [{ r: 'lead', i: 'piano', oct: 0, v: .9 }, dep] },
    { name: '2', nofill: true, nocrash: true, chords: P8, drums: { triM: 'x.......x.......' }, dyn: .8, lead: G.order, parts: [{ r: 'lead', i: 'piano', v: .85 }, dep, win].concat(har) },
    { name: '3', nofill: true, chords: P8, drums: { shakeD: 'x.x.x.x.x.x.x.x.', shakeU: '.o.o.o.o.o.o.o.o', side: 'x..x..x...x..x..', kickS: 'x.......x.......' }, dyn: .86, lead: G.order, parts: [{ r: 'lead', i: 'piano', v: .85 }, { r: 'bass', i: 'ebass', s: 'pedal', lo: 29, v: .6 }, dep, win, rhy].concat(har) },
    { name: '4', chords: P8, drums: { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tamb: '....x.......x...' }, dyn: .92, lead: G.soar, parts: [{ r: 'lead', i: 'strings', oct: 12, v: .66 }, { r: 'lead', i: 'piano', v: .7 }, { r: 'bass', i: 'ebass', s: 'march', lo: 29, v: .76 }, dep, win, rhy, swi].concat(har) },
    { name: '5', chords: P8.slice(0, 7).concat(['V7sus4 V7']), lv: 3, drums: { kick: 'x..x..x.x.x.....', snareH: '....x.......x..o', hatO: 'x...x...x...x...', tamb: '..x...x...x...x.', taiko: 'x.......x.......' }, dyn: 1, lead: G.crown.replace(/10\/1 9\/1 8\/1 6\/1\s+7\/4$/, '10/1 9/1 8/1 7/1  8/2 6/2'), parts: [{ r: 'lead', i: 'trumpet', v: .7 }, { r: 'lead', i: 'strings', oct: 12, v: .66 }, { r: 'lead', i: 'choir', v: .5 }, { r: 'bass', i: 'ebass', s: 'march', lo: 29, v: .8 }, { r: 'bass', i: 'trombone', s: 'pedal', lo: 38, v: .5 }, win, rhy, swi, fir, firb, S_('strings', .3)].concat(har) },
    { name: 'End', nofill: true, chords: ['I', 'V/7', 'vi', 'I/5', 'IV', 'I/3', 'ii7 V7', 'I', 'IV/1', 'I'], lv: 2, drums: { bdrumS: 'x...............', triM: 'x.......x.......' }, dyn: .9, lead: G.crown.replace(/\s+7\/4$/, '  7/4  12/2 10/2  7/4'), parts: [{ r: 'lead', i: 'strings', oct: 0, v: .8 }, { r: 'lead', i: 'choir', v: .5 }, { r: 'lead', i: 'piano', oct: 12, v: .6 }, { r: 'comp', i: 'harp', s: 'arp8', n: 3, lo: 57, hi: 92, v: .5 }, { r: 'bass', i: 'strings', s: 'pedal', lo: 36, v: .6 }, S_('strings', .34), { r: 'guide', i: 'horn', lo: 55, hi: 70, v: .56 }] }] };
})();
