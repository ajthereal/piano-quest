/* ==== THEORY: keys, scales, chords, spelling ====
   Pitches are written as a diatonic step d (C4 = 28, D4 = 29 ... like Cat-Piano) plus an alteration (-1, 0, +1).
   Melodies are composed in scale steps s (0 = the key's tonic in the phrase's home octave), then spelled. */
'use strict';
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];   // F C G D A E B (letter indexes)
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];    // B E A D G C F
/* l: tonic letter, a: tonic alteration, sig: sharps (+) or flats (-) */
const KEYS = {
  C: { l: 0, a: 0, sig: 0, mode: 'major' }, G: { l: 4, a: 0, sig: 1, mode: 'major' }, D: { l: 1, a: 0, sig: 2, mode: 'major' },
  A: { l: 5, a: 0, sig: 3, mode: 'major' }, E: { l: 2, a: 0, sig: 4, mode: 'major' }, F: { l: 3, a: 0, sig: -1, mode: 'major' },
  Bb: { l: 6, a: -1, sig: -2, mode: 'major' }, Eb: { l: 2, a: -1, sig: -3, mode: 'major' }, Ab: { l: 5, a: -1, sig: -4, mode: 'major' },
  Am: { l: 5, a: 0, sig: 0, mode: 'minor' }, Em: { l: 2, a: 0, sig: 1, mode: 'minor' }, Bm: { l: 6, a: 0, sig: 2, mode: 'minor' },
  Dm: { l: 1, a: 0, sig: -1, mode: 'minor' }, Gm: { l: 4, a: 0, sig: -2, mode: 'minor' }, Cm: { l: 0, a: 0, sig: -3, mode: 'minor' }
};
function keyAlter(keyName) {
  const k = KEYS[keyName], a = [0, 0, 0, 0, 0, 0, 0];
  if (k.sig > 0) for (let i = 0; i < k.sig; i++) a[SHARP_ORDER[i]] = 1;
  if (k.sig < 0) for (let i = 0; i < -k.sig; i++) a[FLAT_ORDER[i]] = -1;
  return a;
}
const mod = (n, m) => ((n % m) + m) % m;
function keyTonicPc(keyName) { const k = KEYS[keyName]; return mod(LETTER_PC[k.l] + k.a, 12); }
function keyLabel(keyName) { const k = KEYS[keyName]; return LETTERS[k.l] + (k.a < 0 ? '♭' : k.a > 0 ? '♯' : '') + (k.mode === 'minor' ? ' minor' : ' major'); }
function stepMidi(d, alter) { const oct = Math.floor(d / 7), l = mod(d, 7); return 12 * (oct + 1) + LETTER_PC[l] + alter; }
function stepName(d, alter) { return LETTERS[mod(d, 7)] + (alter > 0 ? '♯' : alter < 0 ? '♭' : ''); }
function midiName(m) { return ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'][mod(m, 12)] + (Math.floor(m / 12) - 1); }

/* A key context: turns scale steps into spelled pitches. home = the tonic's diatonic step for s = 0 */
function keyCtx(keyName, home) {
  const k = KEYS[keyName], ka = keyAlter(keyName);
  const ctx = {
    name: keyName, minor: k.mode === 'minor', tonicPc: keyTonicPc(keyName), home,
    /* scale step s (+ chromatic shift) -> {d, alter, midi} */
    spell(s, shift) { const d = home + s, alter = ka[mod(d, 7)] + (shift || 0); return { d, alter, midi: stepMidi(d, alter) }; },
    pc(s, shift) { return mod(ctx.spell(s, shift).midi, 12); },
    degree(s) { return mod(s, 7); }
  };
  return ctx;
}
/* the tonic's diatonic step nearest the middle of a range (lo..hi, diatonic) */
function homeFor(keyName, lo, hi) {
  const l = KEYS[keyName].l, mid = (lo + hi) / 2;
  let best = l, bd = 1e9;
  for (let o = 0; o < 9; o++) { const d = l + 7 * o, dd = Math.abs(d - mid); if (dd < bd) { bd = dd; best = d; } }
  return best;
}

/* ---- chords, written as roman numerals relative to the key (I, ii, V7, bVII, VI7, iiø7, V7sus4, Iadd9 ...) ----
   A slash gives the bass note as a scale degree: V/7 = the dominant over the leading tone, i/7 = tonic over the natural 7th, V/#7 (minor) over the raised one.
   A chord: { name, root (scale step 0..6), shift (root alteration), tones: [{s, shift}], pcs, rootPc, bassPc } */
const ROMAN = { I: 0, II: 1, III: 2, IV: 3, V: 4, VI: 5, VII: 6 };
function parseChord(sym, keyName) {
  const m = /^(b|#)?(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(o|ø|\+)?(maj9|maj7|7sus4|add9|9|7|sus4|sus2|6)?(?:\/(b|#)?([1-7]))?$/.exec(sym);
  if (!m) throw new Error('bad chord ' + sym);
  const minorKey = KEYS[keyName].mode === 'minor', root = ROMAN[m[2].toUpperCase()], upper = m[2] === m[2].toUpperCase();
  const rootShift = m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0;
  // the chord's third and fifth as wanted pitch intervals above the root
  const third = m[3] === 'o' || m[3] === 'ø' ? 3 : upper ? 4 : 3, fifth = m[3] === 'o' || m[3] === 'ø' ? 6 : m[3] === '+' ? 8 : 7;
  const x = m[4] || '', dim7 = m[3] === 'o' ? 9 : 10;
  // [semitones above the root, letters above the root]
  const ivl = x === 'sus4' ? [[0, 0], [5, 3], [7, 4]] : x === 'sus2' ? [[0, 0], [2, 1], [7, 4]] : x === '7sus4' ? [[0, 0], [5, 3], [7, 4], [10, 6]] : [[0, 0], [third, 2], [fifth, 4]];
  if (x === '7' || x === '9' || m[3] === 'ø' && !x) ivl.push([dim7, 6]); if (x === 'maj7' || x === 'maj9') ivl.push([11, 6]); if (x === '6') ivl.push([9, 5]); if (x === '9' || x === 'maj9' || x === 'add9') ivl.push([14, 8]);
  const ka = keyAlter(keyName), k = KEYS[keyName];
  // root pitch from the key (diatonic) + the written alteration
  const rootLetter = mod(k.l + root, 7), rootPc = mod(LETTER_PC[rootLetter] + ka[rootLetter] + rootShift, 12);
  const pcs = ivl.map(iv => mod(rootPc + iv[0], 12));
  // spell each tone as a scale step with the shift that reaches the pitch
  const tones = ivl.map((iv, i) => {
    const s = root + iv[1];
    const letter = mod(k.l + s, 7), nat = mod(LETTER_PC[letter] + ka[letter], 12);
    let shift = mod(pcs[i] - nat, 12); if (shift > 6) shift -= 12;
    return { s: mod(s, 7), shift };
  });
  let bassPc = rootPc;
  if (m[6]) { const l = mod(k.l + +m[6] - 1, 7); bassPc = mod(LETTER_PC[l] + ka[l] + (m[5] === 'b' ? -1 : m[5] === '#' ? 1 : 0), 12); }
  // third and seventh: the notes that give a chord its colour
  const color = ivl.map((iv, i) => (iv[1] === 2 || iv[1] === 3 || iv[1] === 6 || iv[1] === 5) ? pcs[i] : -1).filter(p => p >= 0);
  return { name: sym, root, rootShift, rootPc, bassPc, pcs, tones, color, minorThird: third === 3, dominant: root === 4 && upper, minorKey };
}
/* "I", "ii V" -> two chords per bar (half-bar each) */
function barChords(bar, keyName) {
  const parts = bar.trim().split(/\s+/);
  const c = parts.map(p => parseChord(p, keyName));
  return c.length === 1 ? [c[0], c[0]] : [c[0], c[1]];
}
/* pc of a scale step with shift; is it a chord tone? */
function isChordTone(ctx, s, shift, chord) { return chord.pcs.indexOf(ctx.pc(s, shift)) >= 0; }

const THEORY = { KEYS, keyAlter, keyTonicPc, keyCtx, homeFor, parseChord, barChords, stepMidi, stepName, midiName, isChordTone, mod, LETTERS, LETTER_PC, keyLabel };
if (typeof module !== 'undefined') module.exports = THEORY; else Object.assign(window, THEORY);
