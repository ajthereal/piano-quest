/* ==== COMPOSE: a rule-based melody writer for the sight-reading phrases ====
   Two dials: LEVEL (1..6, how much music vocabulary) and HAND (R right, L left, A hands take turns, B hands together).
   A phrase is written over the song's chords the way a composer would:
   - rhythm: cells the level has taught, built into a sentence (idea, idea again or answer, ending)
   - pitch: a guided walk that cannot break the hard rules (no see-saw, no ugly intervals, dissonance moves by step,
     the ending is a chord note), then a score for shape
   Many candidates are written. One is picked AT RANDOM among all the good ones, so phrases stay fresh. */
'use strict';
(function (G) {
  const T = (typeof module !== 'undefined') ? require('./theory.js') : G;
  const { KEYS, keyCtx, barChords, mod } = T;

  /* ---- the ladder (DESIGN section 2). R / L: diatonic range of each hand (C4 = 28). span: most steps in one phrase ---- */
  const LEVELS = {
    1: { name: 'First five notes', about: 'Five notes, long and short.', major: ['C'], minor: ['Am'], R: [28, 37], L: [19, 25], span: 4, leap: 4 },
    2: { name: 'New positions', about: 'The hand moves to new places. Eighth notes.', major: ['C', 'G', 'F'], minor: ['Am'], R: [28, 37], L: [17, 25], span: 4, leap: 4 },
    3: { name: 'One octave', about: 'A whole octave and four eighth notes in a row.', major: ['C', 'G', 'F'], minor: ['Am', 'Dm'], R: [28, 38], L: [16, 28], span: 7, leap: 4 },
    4: { name: 'Dots, rests, minor keys', about: 'Dotted notes, rests, sharps and flats.', major: ['G', 'F', 'D', 'Bb'], minor: ['Am', 'Em', 'Dm'], R: [26, 39], L: [16, 29], span: 7, leap: 5 },
    5: { name: 'Off-beats, more keys', about: 'Notes between the beats and more keys.', major: ['G', 'F', 'D', 'Bb', 'A', 'Eb'], minor: ['Am', 'Em', 'Dm', 'Gm', 'Bm'], R: [26, 41], L: [14, 30], span: 8, leap: 5 },
    6: { name: 'Fast notes, all keys', about: 'Very short notes, big jumps, every key.', major: ['G', 'F', 'D', 'Bb', 'A', 'Eb', 'E', 'Ab'], minor: ['Am', 'Em', 'Dm', 'Gm', 'Bm', 'Cm'], R: [25, 42], L: [14, 31], span: 9, leap: 7 }
  };
  const HANDS = {
    R: { name: 'Right hand', clef: 'treble' }, L: { name: 'Left hand', clef: 'bass' },
    A: { name: 'Hands take turns', clef: 'grand' }, B: { name: 'Hands together', clef: 'grand' }
  };
  const keysFor = (level, mode) => LEVELS[clamp(level)][mode === 'minor' ? 'minor' : 'major'].slice();
  const clamp = l => Math.max(1, Math.min(6, Math.round(l || 1)));
  /* levels 1 and 2 are five-finger positions on the key note; above that a range */
  function rangeOf(level, hand, key) {
    const td = LEVELS[clamp(level)];
    if (level <= 2) { let b = hand === 'L' ? 17 : 28; while (mod(b, 7) !== KEYS[key].l) b++; return [b, b + 4]; }
    return td[hand === 'L' ? 'L' : 'R'].slice();
  }

  /* ---- rhythm cells: 'durations' of one bar (r = rest) and the level that teaches them ---- */
  const table = rows => rows.map(([s, lv]) => {
    const toks = s.split(' ').map(t => ({ rest: t[0] === 'r', dur: +t.replace('r', '') }));
    let at = 0; const starts = toks.map(t => { const a = at; at += t.dur; return a; });
    return { s, lv, toks, starts, n: toks.filter(t => !t.rest).length, rests: toks.some(t => t.rest), sync: toks.some((t, i) => !t.rest && t.dur >= 1 && starts[i] % 1 !== 0),   // a long note off the beat: an off-beat (level 5)
      pairs: toks.some((t, i) => !t.rest && t.dur === 0.5 && starts[i] % 1 === 0) };
  });
  const CELLS = {
    4: table([['1 1 1 1', 1], ['2 2', 1], ['2 1 1', 1], ['1 1 2', 1], ['1 2 1', 1], ['3 1', 1], ['4', 1],
      ['0.5 0.5 1 1 1', 2], ['1 1 0.5 0.5 1', 2], ['1 0.5 0.5 1 1', 2], ['0.5 0.5 1 2', 2], ['1 0.5 0.5 2', 2], ['1 1 1 0.5 0.5', 2], ['0.5 0.5 1 0.5 0.5 1', 2], ['2 0.5 0.5 1', 2],
      ['0.5 0.5 0.5 0.5 1 1', 3], ['1 1 0.5 0.5 0.5 0.5', 3], ['0.5 0.5 0.5 0.5 2', 3], ['2 0.5 0.5 0.5 0.5', 3], ['1 0.5 0.5 0.5 0.5 1', 3], ['0.5 0.5 1 0.5 0.5 0.5 0.5', 3],
      ['1.5 0.5 1 1', 4], ['1.5 0.5 2', 4], ['1 1 1.5 0.5', 4], ['1.5 0.5 1.5 0.5', 4], ['r1 1 1 1', 4], ['1 1 1 r1', 4], ['2 1 r1', 4], ['r1 1 2', 4], ['2 r1 1', 4], ['r1 1 r1 1', 4],
      ['r0.5 0.5 1 1 1', 5], ['0.5 1 0.5 1 1', 5], ['1.5 1.5 1', 5], ['1 0.5 1 0.5 1', 5], ['0.5 1 0.5 2', 5], ['1.5 0.5 r1 1', 5], ['r1 0.5 0.5 1 1', 5], ['1 1 0.5 1 0.5', 5],
      ['0.25 0.25 0.25 0.25 1 1 1', 6], ['1 0.25 0.25 0.25 0.25 2', 6], ['0.5 0.25 0.25 1 2', 6], ['0.25 0.25 0.5 1 1 1', 6], ['1 1 0.75 0.25 1', 6], ['0.75 0.25 0.75 0.25 2', 6], ['0.25 0.25 0.25 0.25 0.5 0.5 2', 6], ['1 0.5 0.25 0.25 1 1', 6], ['0.5 0.25 0.25 0.5 0.25 0.25 1 1', 6]]),
    3: table([['1 1 1', 1], ['2 1', 1], ['1 2', 1], ['3', 1],
      ['0.5 0.5 1 1', 2], ['1 0.5 0.5 1', 2], ['1 1 0.5 0.5', 2], ['0.5 0.5 2', 2], ['2 0.5 0.5', 2],
      ['0.5 0.5 0.5 0.5 1', 3], ['1 0.5 0.5 0.5 0.5', 3], ['0.5 0.5 0.5 0.5 0.5 0.5', 3], ['0.5 0.5 1 0.5 0.5', 3],
      ['1.5 0.5 1', 4], ['r1 1 1', 4], ['2 r1', 4], ['1 1 r1', 4], ['1.5 0.5 r1', 4],
      ['r0.5 0.5 1 1', 5], ['0.5 1 0.5 1', 5], ['1 0.5 1 0.5', 5], ['1.5 1.5', 5],
      ['0.25 0.25 0.25 0.25 1 1', 6], ['1 0.75 0.25 1', 6], ['0.5 0.25 0.25 1 1', 6], ['0.25 0.25 0.5 2', 6]])
  };

  /* style: what a genre adds */
  const STYLE = {
    classical: { sync: 0.6, chroma: 0.08, copy: 0.65 },
    pentatonic: { sync: 0.8, chroma: 0, copy: 0.55, penta: true },
    jazz: { sync: 1.8, pairs: 1.6, chroma: 0.35, copy: 0.45, swing: true },
    rock: { sync: 2.2, chroma: 0.08, copy: 0.6 },
    latin: { sync: 2.2, chroma: 0.15, copy: 0.55 },
    baroque: { sync: 0.3, chroma: 0.1, copy: 0.75 },
    chip: { sync: 1, chroma: 0.05, copy: 0.55, arp: true }
  };
  const PENTA = { major: [0, 1, 2, 4, 5], minor: [0, 2, 3, 4, 6] };

  let rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const wpick = (items, w) => { let s = 0; for (const x of w) s += x; let r = rnd() * s; for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; };

  /* ---- rhythm ---- */
  /* the cells a bar may use. o: { level, meter, style, density, final, long (the ending needs 2 beats), splitAt, busy } */
  function cellsFor(o) {
    const lv = o.level, young = o.density < 0.3 && lv > 1;   // a very light bar keeps to the older rhythm words
    let ok = CELLS[o.meter].filter(c => {
      if (c.lv > lv) return false;   // no style runs ahead of the reader: off-beats wait for level 5, jazz too
      if (young && c.lv >= lv) return false;
      const last = c.toks[c.toks.length - 1];
      if (o.final) { if (last.rest || last.dur < (o.long ? 2 : 1)) return false; } else if (c.s === '4') return false;
      if (o.splitAt !== undefined && c.starts.indexOf(o.splitAt) < 0) return false;
      return true;
    });
    let want = (1.5 + o.density * 5) * o.meter / 4 + (o.busy || 0);
    if (o.density <= 0.25) { const f = ok.filter(c => c.n <= Math.ceil(want)); if (f.length) ok = f; }
    if (!ok.length) ok = CELLS[o.meter].filter(c => c.lv === 1 && c.s !== '4');
    const st = STYLE[o.style] || STYLE.classical;
    const w = ok.map(c => (1 / (1 + (c.n - want) * (c.n - want) * 0.4)) * (c.lv === lv && lv > 1 ? 2.2 : 1) * (c.rests ? 0.6 : 1) * (c.sync ? st.sync : 1) * (c.pairs && st.pairs || 1));   // jazz likes long-short pairs (they swing)
    return { ok, w };
  }
  const pickCell = o => { const { ok, w } = cellsFor(o); return wpick(ok, w); };
  /* the sentence: idea, idea again or answer, (idea), ending */
  function rhythmPlan(P, first) {
    const base = i => ({ level: P.rhythmLevel, meter: P.meter, style: P.style, density: P.density, busy: P.busy, splitAt: P.split && P.bars === 1 ? 2 : undefined, extra: P.extra });
    const end = () => Object.assign(base(), { final: true, long: P.bars > 1 });
    if (P.bars === 1) return [first && fits(first, end()) ? first : pickCell(end())];
    const A = first && fits(first, base()) ? first : pickCell(base());
    const out = [A];
    for (let b = 1; b < P.bars; b++) {
      if (b === P.bars - 1) {
        let c = pickCell(end());
        for (let k = 0; k < 4 && c.toks[0].dur !== A.toks[0].dur; k++) c = pickCell(end());
        out.push(c);
      } else out.push(rnd() < (b === 2 ? 0.7 : P.bars === 4 ? 0.35 : 0.6) ? A : pickCell(base()));
    }
    return out;
  }
  const fits = (cell, o) => cellsFor(o).ok.indexOf(cell) >= 0;

  /* slots: every note and rest with its place in the bar */
  function slotsOf(plan, meter) {
    const slots = [];
    plan.forEach((c, bar) => c.toks.forEach((t, i) => {
      const pos = c.starts[i];
      slots.push({ beat: bar * meter + pos, dur: t.dur, rest: t.rest, bar, pos, strong: pos === 0 || (meter === 4 && pos === 2) });
    }));
    return slots;
  }

  /* ---- what may sound in a slot: scale steps, with the accidentals the chord asks for ---- */
  function options(P, chord, slot) {
    const id = chord.name + (slot.strong ? 's' : '') + (slot.dur < 1 ? 'a' : slot.dur <= 1 ? 'b' : 'c');
    if (P.cache[id]) return P.cache[id];
    const out = P.cache[id] = [], ctx = P.ctx, alt = {};
    chord.tones.forEach(t => { if (t.shift) alt[t.s] = t.shift; });
    for (let s = P.sLo; s <= P.sHi; s++) {
      const deg = mod(s, 7);
      if (P.penta && P.penta.indexOf(deg) < 0) continue;
      if (alt[deg] !== undefined && Math.abs(alt[deg] + ctx.spell(s, 0).alter) <= 1) {
        const hard = ctx.minor && deg === 6 && alt[deg] === 1;   // the raised 7th of a minor key
        if (P.level >= 4 && !P.penta) {
          out.push({ s, shift: alt[deg], raised: hard });
          if (!hard && !slot.strong && slot.dur < 1) out.push({ s, shift: 0 });
        } else if (!slot.strong && slot.dur <= 1) out.push({ s, shift: 0 });   // not yet taught: stay away from it on the beat
        continue;
      }
      out.push({ s, shift: 0 });
      if (P.level >= 4 && ctx.minor && deg === 5 && chord.dominant && !P.penta && ctx.spell(s, 1).alter <= 1) out.push({ s, shift: 1, raised: true });
    }
    out.forEach(o => { o.m = midiOf(P, o); o.ct = chord.pcs.indexOf(mod(o.m, 12)) >= 0; });
    return out;
  }
  const midiOf = (P, o) => P.ctx.spell(o.s, o.shift).midi;
  const chordAt = (P, slot) => P.ch[slot.bar * 2 + (slot.pos < 2 ? 0 : 1)];   // the very last note always takes the last chord

  /* a minor key's raised note must go up; everything else is free */
  function follows(P, prev, o, m) {
    if (!prev.raised) return true;
    const up = m - prev.m;
    return o.s === prev.s + 1 && (up === 1 || up === 2) && (mod(prev.s, 7) === 6 ? mod(o.s, 7) === 0 : mod(o.s, 7) === 6);
  }

  /* one candidate melody: a guided walk that never breaks a hard rule. Returns null when it gets stuck */
  function walk(P, snd, want) {
    const mel = [], n = snd.length, mid = (P.sLo + P.sHi) / 2;
    let big = 0;
    for (let k = 0; k < n; k++) {
      const sl = snd[k], prev = mel[k - 1], last = k === n - 1, chord = last ? P.ch[P.ch.length - 1] : chordAt(P, sl);
      const cands = [], weights = [];
      for (const o of options(P, chord, sl)) {
        const m = o.m, ct = o.ct, deg = mod(o.s, 7);
        let w = 1;
        if (prev) {
          const d = o.s - prev.s, a = Math.abs(d), semi = Math.abs(m - prev.m);
          const hop = P.split && P.hand(sl) !== P.hand(snd[k - 1]);
          if (a > P.leap || (hop && a > 2)) continue;
          if (!hop && (a > 2 && (sl.dur < 0.5 || prev.dur < 0.5) || a > 3 && sl.dur < 1 && prev.dur < 1)) continue;   // quick notes move close
          if (semi === 6 || (a === 1 && semi === 3)) continue;           // tritone leap, augmented second
          if (a === 0 && o.shift !== prev.shift) continue;               // F then F sharp
          if (a === 0 && k > 1 && mel[k - 2].s === o.s) continue;        // the same note three times
          if (a === 0 && sl.dur >= 2 && prev.dur >= 2) continue;         // two long notes that just sit there
          if (k > 2 && mel[k - 2].s === o.s && mel[k - 3].s === prev.s && a) continue;   // a b a b: a see-saw
          if (a > 2 && P.level === 1 && big) continue;                   // one big jump at most
          if (!follows(P, prev, o, m)) continue;
          if (!P.penta) {
            if (!prev.ct && a !== 1) continue;                          // a passing note moves on by step
            if (!ct && a !== 1) continue;                                // and is reached by step
            if (!prev.ct && prev.strong && !ct) continue;
          } else if ((!prev.ct || !ct) && a > 2) continue;
          w = (P.level === 1 && P.bars === 1 ? [0.35, 6, 2.6, 0.35, 0.2, 0.1, 0.08, 0.1] : [P.level === 1 ? 0.8 : 0.5, 6, 2.2, 0.8, 0.4, 0.15, 0.08, 0.1])[Math.min(a, 7)];   // three notes that sing, not a drill
          if (P.arp && a === 2 && ct && prev.ct) w *= 3;
          if (k > 1) {
            const p = prev.s - mel[k - 2].s;
            if (Math.abs(p) >= 3) w *= Math.sign(d) === -Math.sign(p) && a <= 2 ? 5 : 0.3;   // after a jump, step back
            else if (a === 1 && Math.sign(d) === Math.sign(p)) w *= 1.4;                     // lines keep going
          }
          if (want && want[k] !== undefined && d === want[k]) w *= 14;
        }
        if (ct) { if (sl.strong) w *= 3; }
        else {
          if (!P.penta) {
            if (sl.strong && (P.level < 2 || sl.bar === P.bars - 1)) w *= 0.15; else if (sl.strong) w *= 0.25;
            if (sl.dur >= 2) continue;
          }
          if (last) continue;
        }
        if (last) {
          if (!ct || o.raised) continue;
          if (P.cadence === 'full') { if (deg === 0) w *= P.bars > 1 ? 4 : 3; }
          else if (deg === 0) continue;
        }
        if (o.raised && (k === n - 2 ? deg !== 6 : sl.dur > 1)) w *= 0.3;
        if (P.under && !P.under(sl, m, chord, mel)) continue;
        if (k === n - 2 && P.cadence === 'full' && P.hasTonic && P.bars > 1) w *= [1, 3, 2, 0.8, 0.5, 0.3, 0.3, 0.3][Math.min(7, Math.min(...[-7, 0, 7].map(t => Math.abs(o.s - t))))];   // look ahead to the ending
        w *= 1 / (1 + Math.abs(o.s - mid) * (k ? 0.08 : 0.15));
        cands.push({ s: o.s, shift: o.shift, raised: o.raised, m, ct, dur: sl.dur, strong: sl.strong, slot: sl });
        weights.push(w);
      }
      if (!cands.length) return null;
      const c = wpick(cands, weights);
      if (prev && Math.abs(c.s - prev.s) > 2) big++;
      mel.push(c);
    }
    if (mel[n - 1].raised) return null;
    const hi = Math.max(...mel.map(x => x.s)), lo = Math.min(...mel.map(x => x.s));
    if (hi === lo || (n >= 4 && (hi - lo < 2 || mel.filter(x => x.s === hi).length > 2))) return null;   // one clear high point
    return mel;
  }

  /* how well shaped is it (higher is better) */
  function score(P, mel) {
    const n = mel.length, s = mel.map(m => m.s), iv = []; for (let i = 1; i < n; i++) iv.push(s[i] - s[i - 1]);
    let sc = 0, steps = 0, zig = 0, run = 0, maxRun = 0;
    iv.forEach((d, i) => {
      if (Math.abs(d) <= 1) steps++;
      if (d === 0) sc -= P.bars === 1 && P.level === 1 ? 1.4 : 0.6;
      if (i > 0) {
        const p = iv[i - 1];
        if (Math.abs(p) >= 3) sc += Math.sign(d) === -Math.sign(p) && Math.abs(d) <= 2 ? 1 : Math.sign(d) === Math.sign(p) && Math.abs(d) >= 2 ? -2.5 : -0.5;
        zig = d && Math.sign(d) === -Math.sign(p) ? zig + 1 : 0; if (zig > 2) sc -= 1.5;
        run = d && Math.sign(d) === Math.sign(p) ? run + 1 : 0; maxRun = Math.max(maxRun, run);
      }
    });
    if (iv.length) sc += 5 * (steps / iv.length - 0.55);
    if (maxRun > 4) sc -= 1.5;
    const hi = Math.max(...s), lo = Math.min(...s), at = s.indexOf(hi) / Math.max(1, n - 1);
    if (s.filter(x => x === hi).length === 1) sc += 1.2;
    if (n >= 4 && at >= 0.25 && at <= 0.85) sc += 0.8;
    if (n >= 5 && hi - lo < 3) sc -= 1;
    const cnt = {}; s.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
    if (n >= 5 && Math.max(...Object.values(cnt)) / n > 0.4) sc -= 1.5;
    mel.forEach((m, i) => {
      if (!m.ct && m.strong) sc -= P.penta ? 0.4 : 1;
      if (i < n - 1 && m.shift && !m.raised && Math.abs(mel[i + 1].m - m.m) > 2) sc -= 1.5;   // a sharp note moves on closely
    });
    if (mod(s[n - 1], 7) === 0 && P.cadence === 'full') sc += P.bars > 1 ? 2 : 1;
    if (Math.abs(iv[n - 2]) === 1) sc += 1.2;
    if (P.bars === 4) { const e = mel.filter(m => m.slot.bar === 1).pop(); if (e && e.ct && e.dur >= 1) sc += 1.2; }
    if (P.bars > 1) {   // the answer sounds like the idea
      const bar = b => mel.filter(m => m.slot.bar === b).map(m => m.s), a = bar(0), b = bar(1);
      let same = 0; const m = Math.min(a.length, b.length) - 1;
      for (let i = 0; i < m; i++) if (Math.sign(a[i + 1] - a[i]) === Math.sign(b[i + 1] - b[i])) same++;
      if (m > 0) sc += 2 * same / m;
    }
    return sc;
  }
  /* what the composer (a person) asked for in the Studio: smooth, lively, ending, busy, each about -1..1 */
  function tasteScore(mel, t) {
    const n = mel.length; let leaps = 0, still = 0;
    for (let i = 1; i < n; i++) { const a = Math.abs(mel[i].s - mel[i - 1].s); if (a > 2) leaps++; if (a === 0) still++; }
    const ss = mel.map(m => m.s), span = Math.max(...ss) - Math.min(...ss);
    let x = -(t.smooth || 0) * 4.5 * leaps + (t.lively || 0) * (0.7 * Math.min(6, span) - 2.5 * still);
    if (t.ending && n > 1) { const last = mod(mel[n - 1].s, 7), step = Math.abs(mel[n - 1].s - mel[n - 2].s) === 1; x += t.ending * ((last === 0 ? 2 : -1) + (step ? 1.5 : 0) + (mel[n - 1].dur >= 2 ? 1 : -0.5)); }
    return x;
  }
  /* bring in the notes this player still finds tricky (midi numbers) */
  const favourScore = (notes, midis) => Math.min(3, notes.filter(x => midis.indexOf(x.midi) >= 0).length) * 2.4;

  /* chromatic colour (level 4+): a short weak note leans by half step into the next chord note */
  function addChroma(P, mel) {
    const p = P.level >= 4 ? (STYLE[P.style] || STYLE.classical).chroma : 0;
    if (!p || P.penta) return;
    for (let i = 1; i < mel.length - 1; i++) {
      const a = mel[i - 1], b = mel[i], c = mel[i + 1];
      if (b.strong || b.shift || b.dur > 1 || !c.ct || c.shift || Math.abs(c.s - b.s) !== 1 || a.s === b.s || rnd() > p) continue;
      const sh = c.s > b.s ? 1 : -1;
      if (sh < 0 && P.style !== 'jazz') continue;                    // only jazz leans down with a flat
      if (Math.abs(c.m - b.m) !== 2) continue;                       // a whole step away: room for one half step
      const sp = P.ctx.spell(b.s, sh);
      if (Math.abs(sp.alter) > 1 || [4, 11].indexOf(mod(sp.midi - sp.alter, 12)) >= 0 && sp.alter > 0 || [0, 5].indexOf(mod(sp.midi - sp.alter, 12)) >= 0 && sp.alter < 0) continue;
      const jump = Math.abs(sp.midi - a.m);
      if (jump === 6 || jump === 3 && Math.abs(b.s - a.s) === 1) continue;
      b.shift = sh; b.m = sp.midi;
    }
  }

  /* ---- hands together: the left hand, more alive with each level ---- */
  function leftStyle(P, bar, rhBusy) {
    const l = P.level, m3 = P.meter === 3;
    if (l <= 1) return 'held';
    if (l === 2) return pick(['held', 'halves']);
    if (l === 3) return m3 ? pick(['waltz', 'waltz', 'halves']) : pick(['halves', 'broken', 'halves']);
    if (l === 4) return rhBusy ? pick(['halves', 'walk']) : pick(['walk', 'alberti', m3 ? 'waltz' : 'broken']);
    if (l === 5) return m3 ? pick(['waltz', 'walk']) : pick(['walk', 'broken', 'halves']);
    return rhBusy ? pick(['halves', 'held']) : pick(['alberti', 'walk', m3 ? 'waltz' : 'broken']);
  }
  /* returns notes [{ d, alter, midi, beat, dur, bar }]; plan tells how busy the right hand is */
  function leftHand(ch, bars, P, plan) {
    const meter = P.meter, lctx = P.lctx, lo = P.lLo, hi = P.lHi, out = [];
    let prev = lo + 2;
    const tones = chord => {
      const list = [];
      for (let d = lo; d <= hi; d++) {
        let sp = lctx.spell(d - lctx.home, 0);
        if (P.level >= 4) { const t = chord.tones.find(x => x.s === mod(d - lctx.home, 7) && x.shift); if (t) sp = lctx.spell(d - lctx.home, t.shift); }
        if (chord.pcs.indexOf(mod(sp.midi, 12)) >= 0 && Math.abs(sp.alter) <= 1) list.push(sp);
      }
      return list.length ? list : [lctx.spell(lo - lctx.home, 0)];
    };
    const best = (list, cost) => list.reduce((a, b) => cost(b) < cost(a) ? b : a);
    for (let bar = 0; bar < bars; bar++) {
      const c0 = ch[bar * 2], c1 = ch[bar * 2 + 1], last = bar === bars - 1;
      const bassOf = chord => best(tones(chord), x => (mod(x.midi, 12) === chord.bassPc ? 0 : mod(x.midi, 12) === chord.rootPc ? 2 : 5) + Math.abs(x.d - prev) * 0.5 + rnd() * 2);
      const above = (chord, base, k) => { const up = tones(chord).filter(x => x.d > base.d).sort((a, b) => a.d - b.d); return up.length ? up[Math.min(k, up.length - 1)] : base; };
      let style = leftStyle(P, bar, plan[bar].n > meter);
      if (last && P.level < 6) style = 'held';
      /* broken chords need a low note with two different chord notes over it */
      const triad = chord => {
        const list = tones(chord).sort((a, b) => a.d - b.d), roots = list.filter((x, i) => mod(x.midi, 12) === chord.bassPc && i + 2 < list.length);
        const l = roots.length ? roots[0] : list[0], i = list.indexOf(l);
        return i + 2 < list.length ? [l, list[i + 1], list[i + 2]] : null;
      };
      if (/broken|alberti/.test(style) && !(triad(c0) && triad(c1))) style = 'walk';
      const push = (sp, pos, dur) => { out.push({ d: sp.d, alter: sp.alter, midi: sp.midi, beat: bar * meter + pos, dur, bar, hand: 'L' }); };
      const lo0 = bassOf(c0); prev = lo0.d;
      const second = 2;
      if (style === 'held' && c0.name === c1.name) push(lo0, 0, meter);
      else if (style === 'held' || style === 'halves') {
        const x = c0.name === c1.name ? best(tones(c1), t => (t.d === lo0.d ? 3 : 0) + Math.abs(t.d - lo0.d) + rnd() * 2) : bassOf(c1);
        push(lo0, 0, second); push(x, second, meter - second); prev = x.d;
      } else if (style === 'waltz') { push(lo0, 0, 1); push(above(c0, lo0, 0), 1, 1); push(above(c1, lo0, 1), 2, 1); }
      else if (style === 'broken') {   // low, middle, high, middle
        const a = triad(c0), b = triad(c1), up = rnd() < 0.5 ? [0, 1, 2, 1] : [0, 2, 1, 2];
        for (let i = 0; i < meter; i++) push((i < 2 ? a : b)[up[i]], i, 1);
        prev = a[0].d;
      } else if (style === 'alberti') {   // low, high, middle, high
        const fig = chord => { const [l, mid, top] = triad(chord); return [l, top, mid, top]; };
        const a = fig(c0), b = c0.name === c1.name ? a : fig(c1), seq = a.concat(b);
        for (let i = 0; i < meter * 2; i++) push(seq[i], i / 2, 0.5);
        prev = a[0].d;
      } else {   // walk: quarters that move by step between chord notes
        let at = lo0;
        for (let b = 0; b < meter; b++) {
          const chord = b < 2 ? c0 : c1;
          if (b) {
            const dir = at.d > lo + 4 ? -1 : at.d < lo + 2 ? 1 : pick([1, -1]);
            const step = lctx.spell(Math.max(lo, Math.min(hi, at.d + dir)) - lctx.home, 0);
            at = b === 2 && c0.name !== c1.name ? bassOf(c1) : b % 2 ? step : best(tones(chord), x => (x.d === at.d ? 4 : Math.abs(x.d - at.d)) + rnd());
          }
          push(at, b, 1);
        }
        prev = at.d;
      }
    }
    return out;
  }
  /* the right hand over a written left hand: no crossing, no harsh clash and no parallel fifths or octaves on strong beats */
  function over(lh, meter) {
    const sounding = t => lh.find(n => n.beat <= t + 1e-6 && n.beat + n.dur > t + 1e-6);
    return (slot, m, chord, mel) => {
      for (const n of lh) if (n.beat < slot.beat + slot.dur - 1e-6 && n.beat + n.dur > slot.beat + 1e-6 && n.midi >= m) return false;
      if (!slot.strong) return true;
      const low = sounding(slot.beat); if (!low) return true;
      const i = mod(m - low.midi, 12);
      if ((i === 1 || i === 11 || i === 6) && chord.pcs.indexOf(mod(m, 12)) < 0) return false;
      if (i !== 0 && i !== 7) return true;
      let rh; for (let k = mel.length - 1; k >= 0 && !rh; k--) if (mel[k].slot.strong) rh = mel[k];
      if (!rh || slot.beat - rh.slot.beat > meter - 1) return true;     // only neighbouring strong beats
      const l2 = sounding(rh.slot.beat);
      return !(l2 && low.midi !== l2.midi && mod(rh.m - l2.midi, 12) === i && Math.sign(m - rh.m) === Math.sign(low.midi - l2.midi));
    };
  }

  /* spelling: which accidental to print (key signature + earlier notes in the same bar) */
  function signs(notes, keyName) {
    const ka = T.keyAlter(keyName); let mem = {}, bar = -1;
    notes.forEach(nt => {
      if (nt.rest) return;
      if (nt.bar !== bar) { mem = {}; bar = nt.bar; }
      const cur = mem[nt.d] !== undefined ? mem[nt.d] : ka[mod(nt.d, 7)];
      nt.sign = nt.alter === cur ? '' : nt.alter > 0 ? '#' : nt.alter < 0 ? 'b' : 'n';
      mem[nt.d] = nt.alter;
    });
  }
  /* fill the silent parts of one hand with rests that follow the beat; an empty bar gets one whole-bar rest */
  function withRests(notes, bars, meter) {
    const out = [];
    for (let b = 0; b < bars; b++) {
      const mine = notes.filter(n => n.bar === b).sort((a, c) => a.beat - c.beat), start = b * meter;
      if (!mine.some(n => !n.rest)) { out.push({ rest: true, whole: true, beat: start, dur: meter, bar: b }); continue; }
      let at = start;
      const gap = to => {
        while (at < to - 1e-6) {
          const p = at - start;
          const d = [2, 1, 0.5, 0.25].find(x => x <= to - at + 1e-6 && Math.abs(p % x) < 1e-6 && (x < 2 || meter === 4));
          out.push({ rest: true, beat: at, dur: d || 0.25, bar: b }); at += d || 0.25;
        }
      };
      mine.forEach(n => { gap(n.beat); out.push(n); at = n.beat + n.dur; });
      gap(start + meter);
    }
    return out;
  }

  /* the moments to play: notes of both hands that start together form one event (a two-note chord) */
  function eventsOf(ph) {
    const map = new Map();
    [['R', ph.rh], ['L', ph.lh]].forEach(([hand, arr]) => arr.forEach((n, i) => {
      if (n.rest) return;
      const key = n.beat.toFixed(3);
      if (!map.has(key)) map.set(key, { beat: n.beat, midis: [], refs: [] });
      const e = map.get(key); e.midis.push(n.midi); e.refs.push(hand + i);
    }));
    return [...map.values()].sort((a, b) => a.beat - b.beat);
  }
  const sigOf = ph => ph.key + '|' + (ph.meter || 4) + '|' + ph.hand + '|' + [ph.rh, ph.lh].map(a => a.map(n => n.rest ? 'r' + n.dur : n.midi + '/' + n.dur).join(' ')).join('|');

  /* old phrases and old callers speak of tiers 1..6 */
  const OLD = { 1: [1, 'R'], 2: [3, 'R'], 3: [3, 'R'], 4: [4, 'R'], 5: [3, 'L'], 6: [3, 'B'] };
  const TIER = {};
  [['First five notes', ['C'], 28, 32], ['C major, one octave', ['C'], 27, 35], ['G and F major', ['C', 'G', 'F'], 27, 36],
    ['More keys, dotted notes, rests', ['G', 'F', 'D', 'Bb', 'Am', 'Em', 'Dm'], 26, 37], ['Left hand, bass clef', ['C', 'G', 'F', 'Am', 'Dm'], 19, 28], ['Both hands', ['C', 'G', 'F', 'D', 'Am', 'Dm', 'Em'], 27, 37]]
    .forEach(([name, keys, lo, hi], i) => { TIER[i + 1] = { name, keys, lo, hi, level: OLD[i + 1][0], code: OLD[i + 1][1], hand: OLD[i + 1][1] === 'L' ? 'L' : OLD[i + 1][1] === 'B' ? 'both' : undefined }; });

  /* the first bar of a written phrase, as its rhythm cell and interval shape */
  function ideaOf(prev, meter) {
    const line = (prev.hand === 'L' ? prev.lh : prev.hand === 'A' ? prev.rh.concat(prev.lh).filter(n => !n.rest).sort((a, b) => a.beat - b.beat) : prev.rh).filter(n => n.bar === 0);
    const s = line.map(n => (n.rest ? 'r' : '') + n.dur).join(' '), ns = line.filter(n => !n.rest);
    return { cell: CELLS[meter].find(c => c.s === s), ivs: ns.slice(1).map((n, i) => n.d - ns[i].d) };
  }
  function motifOf(str, meter) {
    let sum = 0; const toks = [], steps = [];
    for (const t of String(str).trim().split(/\s+/)) {
      const [n, d] = t.split('/'); if (sum >= meter - 1e-6) break;
      toks.push((n === 'r' ? 'r' : '') + +d); sum += +d; if (n !== 'r') steps.push(parseInt(n.replace(/[#b]/, ''), 10));
    }
    return { cell: CELLS[meter].find(c => c.s === toks.join(' ')), ivs: steps.slice(1).map((s, i) => s - steps[i]) };
  }

  const recent = [];   // what was written lately, so it does not come back soon
  /* ---- the composer ----
     spec: { level, hand, key?, bars (1, 2, 4), meter (4 or 3), chords: ['I', 'V I'], style, density 0..1, cadence, motif, prev, favour, avoid, taste, tries }
     returns a phrase: { key, bars, meter, beats, clef, hand, level, swing, style, rh, lh, events, chords, cadence, score, sig } */
  function compose(spec) {
    const old = !spec.level && spec.tier ? OLD[clamp(spec.tier)] : null;
    const level = clamp(old ? old[0] : spec.level), hand = HANDS[spec.hand] ? spec.hand : old ? old[1] : 'R';
    const meter = spec.meter === 3 ? 3 : 4, bars = spec.bars || 1, style = STYLE[spec.style] ? spec.style : 'classical', sd = STYLE[style];
    const density = spec.density === undefined ? 0.4 : spec.density;
    const keyName = KEYS[spec.key] ? spec.key : pick(keysFor(level, 'major'));
    const prog = (spec.chords || ['I']).slice(0, bars); while (prog.length < bars) prog.push(prog[prog.length - 1]);
    const ch = []; prog.forEach(b => { const c = barChords(b, keyName); ch.push(c[0], c[1]); });
    const lastChord = ch[ch.length - 1];
    const cadence = spec.cadence || (lastChord.root === 4 && !lastChord.rootShift ? 'half' : 'full');
    const taste = spec.taste !== undefined ? spec.taste : (typeof Phrasebook !== 'undefined' ? Phrasebook.taste(style) : null);
    const span = LEVELS[level].span, mode = KEYS[keyName].mode;
    const split = hand === 'A';

    /* where the hands sit for this phrase: a window inside the level's range, and the tonic in it */
    const homeIn = a => { let h = KEYS[keyName].l; while (h < a) h += 7; return h; };
    function place() {
      const w = { home: 0, drop: 0 };
      const main = hand === 'L' ? 'L' : 'R';
      if (level <= 2) {
        const r = rangeOf(level, main, keyName); w.lo = r[0]; w.home = r[0];
        if (split) w.drop = r[0] - rangeOf(level, 'L', keyName)[0];
      } else {
        let [lo, hi] = rangeOf(level, main, keyName);
        if (hand === 'B') lo = Math.max(lo, 29);                       // above the left hand
        const mid = main === 'L' ? 22 : hand === 'B' ? 33 : 32.5, starts = [], weights = [];
        for (let a = lo; a <= hi - span; a++) {
          if (split) { const L = rangeOf(level, 'L', keyName), top = a - 7; if (top < L[0] || top + span > L[1] + 1) continue; }
          starts.push(a); const d = a + span / 2 - mid; weights.push(1 / (1 + d * d / (level >= 5 ? 9 : 4)));
        }
        w.lo = starts.length ? wpick(starts, weights) : Math.max(lo, hi - span);
        w.home = homeIn(w.lo - 2); w.drop = split ? 7 : 0;
      }
      return w;
    }

    const rhythmLevel = hand === 'B' ? Math.max(1, level - 1) : level;
    const want = { motif: spec.motif && rnd() < 0.34 ? motifOf(spec.motif, meter) : null, prev: spec.prev && spec.prev.rh && (spec.prev.meter || 4) === meter && rnd() < 0.5 ? ideaOf(spec.prev, meter) : null };
    const idea = want.prev || want.motif;
    const turn = want.prev && rnd() < 0.5 ? -1 : 1;   // an answer may turn the shape upside down

    const handOrder = rnd() < 0.5, pairs = bars === 4 && rnd() < 0.5;
    const handAt = sl => {
      if (hand !== 'A') return hand === 'L' ? 'L' : 'R';
      let first;
      if (bars === 1) first = meter === 3 && level < 2 ? true : sl.pos < 2;
      else if (bars === 2) first = sl.bar === 0;
      else first = pairs ? sl.bar < 2 : sl.bar % 2 === 0;
      return first === handOrder ? 'R' : 'L';
    };

    const found = [], seen = new Set(), avoid = spec.avoid || [];
    const N = spec.tries || (bars === 1 ? 150 : hand === 'B' ? 90 : bars === 2 ? 100 : 80);
    let W, plan, under, lhB, P;
    for (let t = 0; t < N || (!found.length && t < N * 6); t++) {
      if (t % (hand === 'B' ? 4 : 2) === 0 || !plan) {
        W = place();
        const home = W.home;
        P = {
          level, rhythmLevel, meter, bars, style, density, busy: taste && taste.busy, ch, cadence,
          split: split && !(bars === 1 && meter === 3 && level < 2), hand: handAt, leap: LEVELS[level].leap + (style === 'jazz' ? 1 : 0), arp: sd.arp,
          penta: sd.penta ? PENTA[mode] : null, ctx: keyCtx(keyName, home), cache: {}, sLo: W.lo - home, sHi: W.lo - home + span
        };
        let s = P.sLo; while (mod(s, 7)) s++; P.hasTonic = s <= P.sHi && lastChord.pcs.indexOf(P.ctx.pc(s, 0)) >= 0;
        plan = rhythmPlan(P, idea && rnd() < 0.8 ? idea.cell : null);
        if (hand === 'B' && level === 5 && rnd() < 0.5) {   // level 5 adds an easy off-beat on top
          const off = CELLS[meter].find(c => c.s === (meter === 4 ? '0.5 1 0.5 1 1' : '0.5 1 0.5 1'));
          if (bars > 1) plan[0] = off;
        }
        lhB = null; under = null;
        if (hand === 'B') {
          const lLo = level <= 2 ? rangeOf(level, 'L', keyName)[0] : (() => { let b = 17; while (mod(b, 7) !== KEYS[keyName].l) b++; return b - (level >= 5 ? 2 : 1); })();
          let lh0 = KEYS[keyName].l; while (lh0 < lLo) lh0 += 7;
          P.lctx = keyCtx(keyName, lh0); P.lLo = lLo; P.lHi = Math.min(lLo + (level <= 2 ? 4 : 7), 28);
          lhB = leftHand(ch, bars, P, plan);
          under = over(lhB, meter);
        }
        P.under = under;
      }
      const sl = slotsOf(plan, meter), snd = sl.filter(s => !s.rest);
      if (snd.length < 2 || (hand === 'B' && sl[0].rest)) { plan = null; continue; }
      if (split && bars === 1 && P.split && !(snd.some(s => handAt(s) === 'R') && snd.some(s => handAt(s) === 'L'))) { plan = null; continue; }
      /* the shape to lean on: the song's tune or the phrase before, then bar 1 again in a later bar */
      const want0 = [];
      if (idea && idea.ivs.length) { let k = 1; for (let i = 0; i < snd.length && snd[i].bar === 0; i++) if (i) want0[i] = idea.ivs[k++ - 1] * turn; }
      let mel = walk(P, snd, want0) || walk(P, snd, want0) || walk(P, snd, []);
      if (!mel) continue;
      if (bars > 1 && rnd() < sd.copy) {
        const idx = snd.map((s, i) => s.bar === 0 ? i : -1).filter(i => i >= 0), to = bars === 4 && rnd() < 0.5 ? 2 : 1;
        const tgt = snd.map((s, i) => s.bar === to ? i : -1).filter(i => i >= 0), shape = want0.slice();
        for (let k = 1; k < Math.min(tgt.length, idx.length); k++) shape[tgt[k]] = mel[idx[k]].s - mel[idx[k - 1]].s;
        mel = walk(P, snd, shape) || mel;
      }
      addChroma(P, mel);
      /* write it down */
      const notes = { R: [], L: [] };
      let k = 0;
      sl.forEach(s => {
        const h = handAt(s);
        if (s.rest) { notes[h].push({ rest: true, beat: s.beat, dur: s.dur, bar: s.bar }); return; }
        const m = mel[k++], sp = P.ctx.spell(m.s - (split && h === 'L' ? W.drop : 0), m.shift);
        notes[h].push({ d: sp.d, alter: sp.alter, midi: sp.midi, beat: s.beat, dur: s.dur, bar: s.bar, hand: h });
      });
      if (split) { notes.R = withRests(notes.R, bars, meter); notes.L = withRests(notes.L, bars, meter); }
      if (lhB) notes.L = lhB.map(n => Object.assign({}, n));
      signs(notes.R, keyName); signs(notes.L, keyName);
      const ph = { key: keyName, bars, meter, rh: notes.R, lh: notes.L, hand };
      const sig = sigOf(ph);
      if (seen.has(sig)) continue;
      seen.add(sig);
      let sc = score(P, mel);
      if (taste) sc += tasteScore(mel, taste);
      if (spec.favour && spec.favour.length) sc += favourScore(notes.R.concat(notes.L), spec.favour);
      found.push({ sc, sig, ph });
    }
    if (!found.length) {   // never in practice: a plain line rather than nothing
      const ctx = keyCtx(keyName, rangeOf(Math.min(level, 2), hand === 'L' ? 'L' : 'R', keyName)[0]);
      const notes = [2, 1, 0].map((s, i) => { const sp = ctx.spell(s, 0); return { d: sp.d, alter: sp.alter, midi: sp.midi, beat: [0, 1, 2][i] + meter * (bars - 1), dur: i === 2 ? meter - 2 : 1, bar: bars - 1, hand: hand === 'L' ? 'L' : 'R', sign: '' }; });
      const ph = { key: keyName, bars, meter, rh: hand === 'L' ? [] : notes, lh: hand === 'L' ? notes : [], hand };
      found.push({ sc: 0, sig: sigOf(ph), ph });
    }
    let pool = found.filter(f => avoid.indexOf(f.sig) < 0);
    if (!pool.length) pool = found;
    const fresh = pool.filter(f => recent.indexOf(f.sig) < 0);
    if (fresh.length >= 4) pool = fresh;
    const top = Math.max(...pool.map(f => f.sc));
    /* the quality bar: anything close to the best, or simply good enough, may be chosen */
    /* one bar is short: there the hard rules already carry the quality, so the bar is wider */
    const good = pool.filter(f => f.sc >= (bars === 1 ? Math.min(top - 1, Math.max(top - 7.5, -0.5)) : Math.min(top - 1, Math.max(top - 6.5, 0.5))));
    const chosen = wpick(good, good.map(f => Math.pow(f.ph.rh.concat(f.ph.lh).filter(x => !x.rest).length, 2) * (bars === 1 && level < 3 ? Math.exp((f.sc - top) * 0.3) : 1)));   // fuller phrases hold more variety
    const ph = Object.assign(chosen.ph, {
      beats: bars * meter, clef: HANDS[hand].clef, level, style, swing: !!sd.swing && spec.swing !== false,
      chords: prog, cadence, score: Math.round(chosen.sc * 10) / 10, sig: chosen.sig
    });
    ph.events = eventsOf(ph);
    recent.push(ph.sig); if (recent.length > (bars > 1 ? 300 : 40)) recent.shift();
    return ph;
  }

  /* a left hand for a tune a person played (Studio): the same styles the writer uses */
  function accompany(chords, bars, keyName, level, meter) {
    const ch = []; chords.forEach(b => { const c = barChords(b, keyName); ch.push(c[0], c[1]); });
    const lv = clamp(level), lLo = lv <= 2 ? rangeOf(lv, 'L', keyName)[0] : (() => { let b = 17; while (mod(b, 7) !== KEYS[keyName].l) b++; return b - (lv >= 5 ? 2 : 1); })();
    let home = KEYS[keyName].l; while (home < lLo) home += 7;
    const P = { level: lv, meter: meter || 4, lctx: keyCtx(keyName, home), lLo, lHi: Math.min(lLo + (lv <= 2 ? 4 : 7), 28) };
    return leftHand(ch, bars, P, Array.from({ length: bars }, () => ({ n: 2 })));
  }

  const API = { compose, accompany, LEVELS, HANDS, keysFor, rangeOf, CELLS, STYLE, TIER, OLD, eventsOf, sigOf, signs, withRests, setRandom(f) { rnd = f; } };
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, { Composer: API });
})(typeof window !== 'undefined' ? window : globalThis);
