/* ==== PHRASES: keys, spelling, the sight-reading phrase generator ==== */
'use strict';
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const WHITE = { 0: 1, 2: 1, 4: 1, 5: 1, 7: 1, 9: 1, 11: 1 };   // an altered note must land on a black key (no C♭, F♭, E♯, B♯)
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];   // F C G D A E B (letter indexes)
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];    // B E A D G C F
const KEYS = {
  C: { tonic: 0, sig: 0 }, G: { tonic: 4, sig: 1 }, D: { tonic: 1, sig: 2 }, A: { tonic: 5, sig: 3 },
  F: { tonic: 3, sig: -1 }, Bb: { tonic: 6, sig: -2, flatTonic: true }, Eb: { tonic: 2, sig: -3, flatTonic: true }
};
/* alteration (-1, 0, +1) the key signature gives to each letter */
function keyAlter(keyName) {
  const k = KEYS[keyName], a = [0, 0, 0, 0, 0, 0, 0];
  if (k.sig > 0) for (let i = 0; i < k.sig; i++) a[SHARP_ORDER[i]] = 1;
  if (k.sig < 0) for (let i = 0; i < -k.sig; i++) a[FLAT_ORDER[i]] = -1;
  return a;
}
/* d = diatonic step (C4 = 28, like Cat-Piano); midi from step + alteration */
function stepMidi(d, alter) { const oct = Math.floor(d / 7), l = ((d % 7) + 7) % 7; return 12 * (oct + 1) + LETTER_PC[l] + alter; }
function stepName(d, alter) { return LETTERS[((d % 7) + 7) % 7] + (alter > 0 ? '♯' : alter < 0 ? '♭' : ''); }

/* ---- difficulty: where you are (area 0..3) and your level ---- */
const TIERS = [
  { name: 'Whispering Meadow', keys: ['C'], lo: 28, hi: 32, min: 3, max: 4, maxCap: 5, eighths: false, acc: 0, leap: 0.2, bpm: 72, preview: 4, bars: 1 },
  { name: 'Echo Woods', keys: ['C', 'G', 'F'], lo: 28, hi: 35, min: 4, max: 5, maxCap: 7, eighths: true, acc: 0.06, leap: 0.3, bpm: 80, preview: 4, bars: 1 },
  { name: 'Crystal Caverns', keys: ['G', 'F', 'D', 'Bb'], lo: 27, hi: 37, min: 5, max: 7, maxCap: 9, eighths: true, acc: 0.12, leap: 0.35, bpm: 88, preview: 2, bars: 2 },
  { name: 'Noise Castle', keys: ['D', 'Bb', 'A', 'Eb'], lo: 27, hi: 38, min: 7, max: 8, maxCap: 10, eighths: true, acc: 0.18, leap: 0.4, bpm: 92, preview: 2, bars: 2 }
];
function tierFor(area, level, extra) {
  const t = Object.assign({}, TIERS[Math.min(3, area)]);
  const lb = Math.max(0, level - 1);
  t.max = Math.min(t.maxCap, t.max + Math.floor(lb / 2) + (extra || 0));
  t.min = Math.min(t.max, t.min + Math.floor(lb / 3));
  t.acc = Math.min(t.acc + 0.02 * lb + (extra ? 0.08 : 0), 0.3);
  if (area === 0 && level >= 3) t.eighths = true;
  if (t.max > 4 * t.bars) t.bars = Math.min(2, Math.ceil(t.max / 4));
  return t;
}

function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function chance(p) { return Math.random() < p; }

/* rhythm: list of durations (beats) filling `bars` bars of 4/4 with about n notes */
function makeRhythm(n, bars, eighths) {
  let r = [];
  for (let b = 0; b < bars * 4; b++) r.push(1);
  const merge = () => {   // two quarters on beats 1-2 or 3-4 of a bar -> a half note
    const opts = []; let beat = 0;
    for (let i = 0; i < r.length - 1; i++) {
      if (r[i] === 1 && r[i + 1] === 1 && beat % 2 === 0) opts.push(i);
      beat += r[i];
    }
    if (!opts.length) return false;
    let i = opts[opts.length - 1];
    if (!chance(0.5)) i = opts[Math.floor(Math.random() * opts.length)];
    r.splice(i, 2, 2); return true;
  };
  const split = () => {
    const opts = []; r.forEach((d, i) => { if (d === 1 && i < r.length - 1) opts.push(i); });
    if (!opts.length) return false;
    const i = opts[Math.floor(Math.random() * opts.length)]; r.splice(i, 1, 0.5, 0.5); return true;
  };
  let guard = 0;
  while (r.length > n && guard++ < 20) if (!merge()) break;
  while (r.length < n && eighths && guard++ < 40) if (!split()) break;
  if (eighths && r.length === n && chance(0.45)) { if (split()) merge(); }
  // end on a longer note when possible
  if (r.length >= 2 && r[r.length - 1] === 1 && r[r.length - 2] === 1 && chance(0.6) && r.length > n) {
    let beat = 0; for (let i = 0; i < r.length - 2; i++) beat += r[i];
    if (beat % 2 === 0) r.splice(r.length - 2, 2, 2);
  }
  return r;
}

/* the phrase: [{d, alter, midi, dur, beat, bar}] plus its key */
function makePhrase(tier) {
  const keyName = tier.keys[Math.floor(Math.random() * tier.keys.length)];
  const ka = keyAlter(keyName), k = KEYS[keyName];
  const n = rint(tier.min, tier.max);
  const rhythm = makeRhythm(n, tier.bars, tier.eighths);
  // tonic step closest to the middle of the range
  const mid = (tier.lo + tier.hi) / 2;
  let tonicD = k.tonic + 28; while (tonicD - 7 >= tier.lo && Math.abs(tonicD - 7 - mid) < Math.abs(tonicD - mid)) tonicD -= 7;
  while (tonicD < tier.lo) tonicD += 7;
  if (tonicD > tier.hi) tonicD -= 7;
  const chordSteps = [0, 2, 4, -3, 7];
  let d = tonicD + chordSteps[rint(0, 2)];
  if (d > tier.hi) d -= 7; if (d < tier.lo) d += 7;
  const notes = []; let beat = 0;
  rhythm.forEach((dur, i) => {
    if (i > 0) {
      let step;
      const u = Math.random();
      if (u < 1 - tier.leap) step = chance(0.5) ? 1 : -1;
      else if (u < 1 - tier.leap * 0.3) step = chance(0.5) ? 2 : -2;
      else step = (chance(0.5) ? 1 : -1) * rint(3, 4);
      if (chance(0.12) && !tier.eighths) step = 0;   // repeated note now and then (easy levels)
      let nd = d + step;
      if (nd > tier.hi || nd < tier.lo) nd = d - step;
      if (nd > tier.hi || nd < tier.lo) nd = d;
      d = nd;
    }
    if (i === rhythm.length - 1) {   // end on a note of the tonic chord
      let best = d, bd = 99;
      for (let s = tier.lo; s <= tier.hi; s++) { const rel = ((s - tonicD) % 7 + 7) % 7; if ((rel === 0 || rel === 2 || rel === 4) && Math.abs(s - d) < bd) { bd = Math.abs(s - d); best = s; } }
      d = best;
    }
    const l = ((d % 7) + 7) % 7;
    notes.push({ d, alter: ka[l], dur, beat, bar: Math.floor(beat / 4) });
    beat += dur;
  });
  // chromatic notes: a raised or lowered note that leads by half step into the next note
  if (tier.acc > 0) {
    for (let i = 1; i < notes.length - 1; i++) {
      if (!chance(tier.acc)) continue;
      const a = notes[i], b = notes[i + 1];
      if (b.d === a.d + 1 && a.alter < 1) {
        // raise toward a note a step above (only if that leaves a half step)
        const m1 = stepMidi(a.d, a.alter + 1), m2 = stepMidi(b.d, b.alter);
        if (m2 - m1 === 1 && !WHITE[m1 % 12]) a.alter += 1;
      } else if (b.d === a.d - 1 && a.alter > -1) {
        const m1 = stepMidi(a.d, a.alter - 1), m2 = stepMidi(b.d, b.alter);
        if (m1 - m2 === 1 && !WHITE[m1 % 12]) a.alter -= 1;
      }
    }
  }
  notes.forEach(nt => { nt.midi = stepMidi(nt.d, nt.alter); });
  // which accidental sign to draw (key signature + earlier notes of the same bar)
  let barMem = {}, lastBar = -1;
  notes.forEach(nt => {
    if (nt.bar !== lastBar) { barMem = {}; lastBar = nt.bar; }
    const l = ((nt.d % 7) + 7) % 7, cur = barMem[nt.d] !== undefined ? barMem[nt.d] : ka[l];
    nt.sign = nt.alter === cur ? '' : (nt.alter > 0 ? '#' : nt.alter < 0 ? 'b' : 'n');
    barMem[nt.d] = nt.alter;
  });
  return { key: keyName, notes, beats: tier.bars * 4, bars: tier.bars };
}

/* ---- harmony for the battle song while a spell plays ----
   keyPc: the spell key's tonic pitch class. Returns a low bass root (E1..D#2, below the pitch detector) for each half bar,
   choosing I, IV, V or vi to fit the spell's notes. */
function keyTonicPc(keyName) { const k = KEYS[keyName]; return (LETTER_PC[k.tonic] + keyAlter(keyName)[k.tonic] + 12) % 12; }
function lowRoot(pc) { return 28 + ((pc - 4 + 12) % 12); }
function harmonize(ph) {
  const tp = keyTonicPc(ph.key);
  const chords = [[0, 4, 7], [5, 9, 0], [7, 11, 2], [9, 0, 4]];   // I IV V vi (from the tonic)
  const out = [];
  for (let bar = 0; bar < ph.bars; bar++) {
    const row = [];
    for (let half = 0; half < 2; half++) {
      const b0 = bar * 4 + half * 2, last = bar === ph.bars - 1 && half === 1;
      let best = 0, bs = -1;
      chords.forEach((ch, ci) => {
        let sc = 0;
        ph.notes.forEach(n => {
          const s = Math.max(n.beat, b0), e = Math.min(n.beat + n.dur, b0 + 2); if (e <= s) return;
          const rel = ((n.midi - tp) % 12 + 12) % 12;
          if (ch.indexOf(rel) >= 0) sc += (e - s) * (n.beat === b0 ? 2 : 1);
        });
        sc -= ci * 0.1;                        // prefer I, then IV, V, vi
        if (last && ci === 0) sc += 1.5;       // end at home
        if (sc > bs) { bs = sc; best = ci; }
      });
      row.push(lowRoot(tp + chords[best][0]));
    }
    out.push(row);
  }
  return out;
}
