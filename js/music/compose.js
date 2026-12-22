/* ==== COMPOSE: a rule-based melody writer for the sight-reading phrases ====
   A phrase is written over the song's chords (two per bar), the way a composer would:
   - rhythm: a motif cell that fits the meter and the genre, repeated or varied, ending on a cadence cell
   - pitch: chord tones on strong beats, passing and neighbour tones on weak beats, mostly steps,
     a leap is followed by a step back, one clear high point, motifs repeat or move in sequence,
     and the phrase ends on a cadence (home on the tonic, or a half cadence that asks a question)
   Many candidates are written and scored against these rules; a weak one is never used. */
'use strict';
(function (G) {
  const T = (typeof module !== 'undefined') ? require('./theory.js') : G;
  const { KEYS, keyCtx, homeFor, barChords, mod } = T;

  /* ---- note tiers (the "notes" dial) ----
     range: diatonic steps (C4 = 28). keys: which keys can appear. cells: rhythm vocabulary allowed. */
  const TIER = {
    1: { name: 'C position', keys: ['C'], lo: 28, hi: 32, cells: ['q', 'h'], leap: 2, span: 4, acc: 0 },
    2: { name: 'C major, one octave', keys: ['C'], lo: 27, hi: 35, cells: ['q', 'h', 'dh'], leap: 4, span: 6, acc: 0 },
    3: { name: 'G and F major', keys: ['C', 'G', 'F'], lo: 27, hi: 36, cells: ['q', 'h', 'dh', 'e'], leap: 4, span: 7, acc: 0 },
    4: { name: 'More keys, dotted notes, rests', keys: ['G', 'F', 'D', 'Bb', 'Am', 'Em', 'Dm'], lo: 26, hi: 37, cells: ['q', 'h', 'dh', 'e', 'dq', 'r'], leap: 5, span: 8, acc: 0.35 },
    5: { name: 'Left hand, bass clef', keys: ['C', 'G', 'F', 'Am', 'Dm'], lo: 19, hi: 28, cells: ['q', 'h', 'dh', 'e'], leap: 4, span: 7, acc: 0, hand: 'L' },
    6: { name: 'Both hands', keys: ['C', 'G', 'F', 'D', 'Am', 'Dm', 'Em'], lo: 27, hi: 37, cells: ['q', 'h', 'dh', 'e', 'dq'], leap: 4, span: 7, acc: 0.15, hand: 'both' }
  };

  /* ---- rhythm cells (one bar of 4/4). r = rest. tags say what vocabulary a cell needs ---- */
  const CELLS = [
    ['1 1 1 1', 'q'], ['2 2', 'h'], ['1 1 2', 'h'], ['2 1 1', 'h'], ['1 2 1', 'h', 'sync'], ['4', 'h', 'end'],
    ['3 1', 'dh'], ['1 3', 'dh', 'end'],
    ['0.5 0.5 1 1 1', 'e'], ['1 0.5 0.5 1 1', 'e'], ['1 1 0.5 0.5 1', 'e'], ['1 1 1 0.5 0.5', 'e'],
    ['0.5 0.5 0.5 0.5 1 1', 'e'], ['0.5 0.5 1 2', 'e'], ['1 0.5 0.5 2', 'e'], ['0.5 0.5 0.5 0.5 2', 'e'], ['0.5 0.5 1 0.5 0.5 1', 'e'],
    ['1.5 0.5 1 1', 'dq'], ['1.5 0.5 2', 'dq'], ['1 1.5 0.5 1', 'dq'], ['1.5 0.5 1.5 0.5', 'dq'],
    ['r1 1 1 1', 'r'], ['1 1 1 r1', 'r'], ['2 1 r1', 'r'], ['r0.5 0.5 1 1 1', 'r', 'sync'],
    // syncopated cells for rock, latin and fusion
    ['0.5 1 0.5 1 1', 'e', 'sync'], ['1.5 1.5 1', 'dq', 'sync'], ['1 0.5 1 0.5 1', 'e', 'sync'], ['0.5 1 0.5 2', 'e', 'sync']
  ].map(([s, need, tag]) => ({ s, need, tag: tag || '', toks: s.split(' ').map(t => ({ rest: t[0] === 'r', dur: +t.replace('r', '') })) }));
  CELLS.forEach(c => { c.n = c.toks.filter(t => !t.rest).length; c.endsLong = !c.toks[c.toks.length - 1].rest && c.toks[c.toks.length - 1].dur >= 2; });

  /* style: what a genre adds. classical: clean, on the beat. pentatonic: fusion. jazz: swing + chromatic approach.
     rock: syncopation. bass: a bass line (roots on strong beats, leaps of 4ths and 5ths are fine) */
  const STYLE = {
    classical: { sync: 0, chroma: 0.5, penta: false },
    pentatonic: { sync: 0.3, chroma: 0, penta: true },
    jazz: { sync: 0.35, chroma: 1.4, penta: false, swing: true },
    rock: { sync: 0.6, chroma: 0.5, penta: false },
    latin: { sync: 0.7, chroma: 0.6, penta: false },
    baroque: { sync: 0, chroma: 0.6, penta: false },
    chip: { sync: 0.2, chroma: 0.4, penta: false }
  };

  let rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const wpick = (items, w) => { let s = 0; w.forEach(x => s += x); let r = rnd() * s; for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; };

  function cellsFor(tier, style, wantN, final) {
    const t = TIER[tier], st = STYLE[style] || STYLE.classical;
    let ok = CELLS.filter(c => t.cells.indexOf(c.need) >= 0 && (final ? !c.toks[c.toks.length - 1].rest && c.toks[c.toks.length - 1].dur >= 1 && (c.endsLong || c.n >= 3) : c.tag !== 'end'));
    if (!ok.length) ok = CELLS.slice(0, 3);
    const w = ok.map(c => {
      let x = 1 / (1 + Math.abs(c.n - wantN) * 1.6);
      if (c.tag === 'sync') x *= st.sync * 2; else if (st.sync > 0.5) x *= 0.7;
      if (final && c.endsLong) x *= 2.2;
      if (c.need === 'r') x *= 0.6;
      return Math.max(x, 1e-4);
    });
    return { ok, w };
  }
  function pickCell(tier, style, wantN, final) { const { ok, w } = cellsFor(tier, style, wantN, final); return wpick(ok, w); }

  /* bar rhythm plan: motif A, then repeat / vary / contrast, last bar a cadence cell */
  function rhythmPlan(bars, tier, style, density, taste) {
    const nWant = Math.max(1.5, 2 + density * 4.5 + ((taste && taste.busy) || 0));   // notes per bar
    if (bars === 1) return [pickCell(tier, style, nWant, true)];
    const A = pickCell(tier, style, nWant, false);
    const out = [A];
    for (let b = 1; b < bars; b++) {
      const last = b === bars - 1;
      if (last) {
        // a cadence cell that starts like the motif when possible
        let best = null, bs = -1;
        for (let k = 0; k < 8; k++) { const c = pickCell(tier, style, nWant - 0.8, true); const sc = (c.toks[0].dur === A.toks[0].dur ? 1 : 0) + (c.endsLong ? 1 : 0) + rnd() * 0.6; if (sc > bs) { bs = sc; best = c; } }
        out.push(best);
      } else if (b === 1 || (bars === 4 && b === 2 && rnd() < 0.4)) out.push(rnd() < 0.62 ? A : pickCell(tier, style, nWant, false));
      else out.push(pickCell(tier, style, nWant, false));
    }
    return out;
  }

  /* slots: every note (and rest) with its beat, length and metric weight */
  function slotsOf(plan) {
    const slots = []; let beat = 0;
    plan.forEach((c, bar) => c.toks.forEach(t => {
      const pos = beat - bar * 4;
      const strength = pos === 0 ? 3 : pos === 2 ? 2 : Math.abs(pos % 1) < 1e-9 ? 1 : 0;
      slots.push({ beat, dur: t.dur, rest: t.rest, bar, pos, strength });
      beat += t.dur;
    }));
    return slots;
  }

  /* ---- scoring a melody against the rules (higher is better). notes: [{s, shift}] aligned with sounding slots ---- */
  function score(mel, sl, ch, ctx, P) {
    const n = mel.length; let sc = 0;
    const pcs = mel.map(m => ctx.pc(m.s, m.shift));
    const chordAt = i => ch[Math.min(ch.length - 1, Math.floor(sl[i].beat / 2))];
    const ct = i => chordAt(i).pcs.indexOf(pcs[i]) >= 0;
    const iv = i => mel[i].s - mel[i - 1].s;
    const st = P.styleDef;
    for (let i = 0; i < n; i++) {
      const strong = sl[i].strength >= 2;
      const isCt = ct(i);
      if (P.bass) { if (sl[i].strength === 3) sc += pcs[i] === chordAt(i).rootPc ? 3 : isCt ? 0 : -5; }
      if (strong) {
        if (isCt) sc += 2;
        else {
          // appoggiatura: a dissonance that resolves by step to a chord tone (allowed sometimes, not on the final bar)
          const res = i < n - 1 && Math.abs(iv(i + 1)) === 1 && ct(i + 1) && sl[i].bar < P.bars - 1;
          sc += res && P.tier >= 3 ? -1.2 : -4;
        }
      } else if (!isCt) {
        const a = i > 0 ? iv(i) : 9, b = i < n - 1 ? iv(i + 1) : 9;
        const passing = Math.abs(a) === 1 && Math.abs(b) === 1 && Math.sign(a) === Math.sign(b);
        const neighbour = Math.abs(a) === 1 && Math.abs(b) === 1 && Math.sign(a) !== Math.sign(b);
        const chrom = mel[i].shift !== mel[i].base;
        if (passing || neighbour) sc += chrom ? 0.3 * st.chroma : 0.2;
        else sc -= sl[i].dur <= 0.5 ? 3.5 : 5;
      }
      if (st.penta && P.pentaSet.indexOf(mod(mel[i].s, 7)) < 0) sc -= strong ? 4 : 2;
      if (i > 0) {
        const a = Math.abs(iv(i)), semis = Math.abs(ctx.spell(mel[i].s, mel[i].shift).midi - ctx.spell(mel[i - 1].s, mel[i - 1].shift).midi);
        sc += P.bass ? [0, 0.4, 0.3, 0.2, 0.2, -0.6, -3, 0][Math.min(a, 7)] : [P.tier <= 1 ? 0 : P.tier <= 2 ? -0.35 : -1.1, 0.6, 0.15, -0.4, -0.9, -1.8, -5, -1.2][Math.min(a, 7)];
        if (a > 7 || a > P.leap) sc -= 6;
        if (semis === 6) sc -= 20;                               // tritone leap
        if (a === 1 && semis === 3) sc -= 20;                    // augmented second
        if (i > 1) {
          const p = iv(i - 1), c = iv(i);
          if (Math.abs(p) >= 3) {                                // gap fill: after a leap, step back the other way
            if (Math.sign(c) === -Math.sign(p) && Math.abs(c) <= 2) sc += 1.2;
            else if (Math.sign(c) === Math.sign(p) && Math.abs(c) >= 2 && !(ct(i) && ct(i - 1) && ct(i - 2) && Math.abs(p) + Math.abs(c) <= 7)) sc -= 3.5;
            else if (!P.bass) sc -= 1;
          }
          if (c === 0 && p === 0) sc -= P.tier >= 3 ? 5 : 2;      // the same note three times
        }
      }
      // the leading tone wants to go up to the tonic
      const lt = mod(mel[i].s, 7) === 6 && pcs[i] === mod(ctx.tonicPc - 1, 12);
      if (lt && i < n - 1 && !(iv(i + 1) === 1) && sl[i].dur >= 1) sc -= 1.2;
      if (lt && i === n - 1) sc -= 4;
      // minor keys: a raised 7th goes up to the tonic, a raised 6th goes up to the raised 7th
      if (ctx.minor && mel[i].shift > 0 && i < n - 1) {
        const up = ctx.spell(mel[i + 1].s, mel[i + 1].shift).midi - ctx.spell(mel[i].s, mel[i].shift).midi;
        if (up !== 1 && up !== 2) sc -= 6;
      }
      if (ctx.minor && mel[i].shift > 0 && i === n - 1) sc -= 6;
      // a chromatic note must move on by half step in its own direction
      if (mel[i].shift !== mel[i].base && i < n - 1) {
        const d = ctx.spell(mel[i + 1].s, mel[i + 1].shift).midi - ctx.spell(mel[i].s, mel[i].shift).midi;
        if (Math.abs(d) !== 1 || Math.sign(d) !== Math.sign(mel[i].shift - mel[i].base)) sc -= 5;
      }
      if (mel[i].shift !== mel[i].base && i === n - 1) sc -= 6;
    }
    // mostly steps: a tune that leaps around sounds random
    if (n >= 3 && !P.bass) {
      let steps = 0; for (let i = 1; i < n; i++) if (Math.abs(iv(i)) <= 1) steps++;
      sc += 5 * (steps / (n - 1) - 0.55);
    }
    // contour: one clear high point, not at the start, a shape that rises and falls
    const hi = Math.max(...mel.map(m => m.s)), lo = Math.min(...mel.map(m => m.s));
    const hiIdx = mel.map((m, i) => m.s === hi ? i : -1).filter(i => i >= 0);
    if (n >= 4) {
      if (hiIdx.length === 1) sc += 1.6; else if (hiIdx.length > 2) sc -= 1;
      const rel = hiIdx[0] / (n - 1);
      if (rel >= 0.3 && rel <= 0.85) sc += 1; else if (hiIdx[0] === 0) sc -= 1;
      const span = hi - lo;
      if (span < Math.min(2, P.span) || span > P.span) sc -= 2.5;
      if (span < 3 && n >= 6) sc -= 1.5;
      // no long runs in one direction, no endless zig-zag
      let run = 0, zig = 0, maxRun = 0, maxZig = 0, lastD = 0;
      for (let i = 1; i < n; i++) {
        const d = Math.sign(iv(i));
        run = d !== 0 && d === lastD ? run + 1 : d !== 0 ? 1 : 0; maxRun = Math.max(maxRun, run);
        zig = d !== 0 && d === -lastD ? zig + 1 : 0; maxZig = Math.max(maxZig, zig);
        if (d !== 0) lastD = d;
      }
      if (maxRun > 5) sc -= 1.5;
      // sit in the middle of the range, and let the high point really rise
      const mean = mel.reduce((a, m) => a + m.s, 0) / n, centre = (P.sLo + P.sHi) / 2 - 0.5;
      sc -= 1.5 * Math.max(0, Math.abs(mean - centre) - 0.8);
      if (n >= 6 && hi >= centre + 1) sc += 1;
      const cnt = {}; mel.forEach(m => { cnt[m.s] = (cnt[m.s] || 0) + 1; });
      if (n >= 5 && Math.max(...Object.values(cnt)) / n > 0.4) sc -= 1.8;
      if (maxZig > 3) sc -= 3;
      for (let i = 3; i < n; i++) if (mel[i].s === mel[i - 2].s && mel[i - 1].s === mel[i - 3].s && mel[i].s !== mel[i - 1].s) sc -= 1.5;   // a b a b: a trill, not a tune
    }
    // cadence
    const lastCh = ch[ch.length - 1], f = mod(mel[n - 1].s, 7);
    if (P.cadence === 'full') {
      if (f === 0) sc += 5; else if (lastCh.pcs.indexOf(pcs[n - 1]) >= 0) sc += P.bars === 1 ? 1.5 : 0.2; else sc -= 4;
      if (n >= 2 && Math.abs(iv(n - 1)) === 1) sc += 1.5;
      if (n >= 2 && f === 0 && (mod(mel[n - 2].s, 7) === 6 || mod(mel[n - 2].s, 7) === 1)) sc += 1;
    } else {
      // half cadence: end on a tone of the V chord (re, sol or ti), the phrase asks a question
      if (lastCh.pcs.indexOf(pcs[n - 1]) >= 0 && f !== 0) sc += 3; else sc -= 2;
    }
    if (sl[n - 1].strength >= 2 || sl[n - 1].dur >= 2) sc += 0.8;
    // inner cadence of a 4-bar phrase: bar 2 ends on a chord tone, held
    if (P.bars === 4) {
      const e2 = sl.map((s, i) => s.bar === 1 ? i : -1).filter(i => i >= 0).pop();
      if (e2 !== undefined && ct(e2) && sl[e2].dur >= 1) sc += 1.5;
    }
    // motif: bar 2 (and 3) echo the interval shape of bar 1 (repetition or sequence), the way real tunes are built
    if (P.bars >= 2) {
      const bars = [];
      for (let b = 0; b < P.bars; b++) bars.push(mel.map((m, i) => sl[i].bar === b ? i : -1).filter(i => i >= 0));
      const shape = b => bars[b].slice(1).map(i => iv(i));
      const s0 = shape(0);
      [1, 2].forEach(b => {
        if (b >= P.bars - (P.bars >= 2 ? 1 : 0) && P.bars > 2) return;   // the cadence bar is free
        if (!bars[b] || b >= P.bars - 1 && P.bars === 2) {
          // 2-bar phrase: the cadence bar starts like the motif
          if (P.bars === 2 && bars[1].length >= 2 && s0.length >= 1) { const s1 = shape(1); if (s1.length && Math.sign(s1[0]) === Math.sign(s0[0])) sc += 0.8; }
          return;
        }
        const s1 = shape(b), m = Math.min(s0.length, s1.length);
        if (m >= 2) {
          let same = 0, exact = 0;
          for (let k = 0; k < m; k++) { if (Math.sign(s0[k]) === Math.sign(s1[k])) same++; if (s0[k] === s1[k]) exact++; }
          const moving = s0.slice(0, m).filter(x => x !== 0).length / m;   // a motif of repeated notes is no motif
          sc += (2.2 * same / m + 1.2 * exact / m) * moving;
          const t = mel[bars[b][0]].s - mel[bars[0][0]].s;
          if (exact === m && t !== 0) sc += 0.8;   // a true sequence
        }
      });
    }
    return sc;
  }

  /* scale steps a melody may use, with the shift each one takes over this chord (minor: raised 7th over V) */
  function options(ctx, chord, P, sLo, sHi, strong) {
    const out = [];
    for (let s = sLo; s <= sHi; s++) {
      const deg = mod(s, 7);
      let base = 0;
      if (ctx.minor && deg === 6 && chord.dominant && !P.styleDef.penta) base = 1;            // harmonic minor: G♯ over E in A minor
      const o = { s, shift: base, base };
      if (P.styleDef.penta && P.pentaSet.indexOf(deg) < 0 && P.tier < 4) continue;
      out.push(o);
      if (ctx.minor && deg === 5 && chord.dominant && !P.styleDef.penta) out.push({ s, shift: 1, base: 1 });   // melodic minor 6th on the way up to the leading tone
    }
    return out;
  }

  /* what the composer (a person) asked for in the Studio: numbers around 0, each about -1..1
     smooth: fewer leaps. lively: more movement and range. ending: a clear walk home. busy: notes per bar */
  function tasteScore(mel, sl, t) {
    const n = mel.length; let leaps = 0, still = 0;
    for (let i = 1; i < n; i++) { const a = Math.abs(mel[i].s - mel[i - 1].s); if (a > 2) leaps++; if (a === 0) still++; }
    const ss = mel.map(m => m.s), span = Math.max(...ss) - Math.min(...ss);
    let x = -(t.smooth || 0) * 2.5 * leaps + (t.lively || 0) * (0.7 * Math.min(6, span) - 2.5 * still);
    if (t.ending && n > 1) { const last = mod(mel[n - 1].s, 7), step = Math.abs(mel[n - 1].s - mel[n - 2].s) === 1; x += t.ending * ((last === 0 ? 2 : -1) + (step ? 1.5 : 0) + (sl[n - 1].dur >= 2 ? 1 : -0.5)); }
    return x;
  }
  /* bring in the notes this player still finds tricky (midi numbers), without breaking the tune */
  function favourScore(mel, ctx, midis) {
    let hit = 0; mel.forEach(m => { if (midis.indexOf(ctx.spell(m.s, m.shift).midi) >= 0) hit++; });
    return Math.min(3, hit) * 2.2;
  }

  /* one candidate melody: a guided random walk */
  function walk(sl, ch, ctx, P, sLo, sHi, seedFrom) {
    const mel = [];
    const sounding = sl.map((s, i) => i).filter(i => !sl[i].rest);
    const chordAt = i => ch[Math.min(ch.length - 1, Math.floor(sl[i].beat / 2))];
    let lastIv = 0;
    sounding.forEach((si, k) => {
      const chord = chordAt(si), opts = options(ctx, chord, P, sLo, sHi), strong = sl[si].strength >= 2;
      const isCt = o => chord.pcs.indexOf(ctx.pc(o.s, o.shift)) >= 0;
      // copy the motif shape into a later bar (repeat or sequence)
      if (seedFrom && seedFrom[k] !== undefined && k > 0) {
        const want = mel[k - 1].s + seedFrom[k];
        const o = opts.find(x => x.s === want);
        if (o) { mel.push(Object.assign({}, o)); lastIv = seedFrom[k]; return; }
      }
      let cand;
      if (k === 0) {
        const pool = opts.filter(o => isCt(o) && (P.bass ? ctx.pc(o.s, o.shift) === chord.rootPc : true));
        const mid = (sLo + sHi) / 2;
        cand = wpick(pool.length ? pool : opts, (pool.length ? pool : opts).map(o => 1 / (1 + Math.abs(o.s - (P.bass ? sLo + 2 : mid - 1)))));
      } else if (k === sounding.length - 1) {
        const prev = mel[k - 1].s;
        const pool = opts.filter(o => P.cadence === 'full' ? mod(o.s, 7) === 0 : (isCt(o) && mod(o.s, 7) !== 0));
        cand = pool.length ? pool.reduce((a, b) => Math.abs(b.s - prev) < Math.abs(a.s - prev) ? b : a) : pick(opts);
        if (pool.length > 1 && rnd() < 0.15) cand = pick(pool.filter(o => Math.abs(o.s - prev) <= P.leap)) || cand;
      } else {
        const prev = mel[k - 1].s;
        let ivs = P.bass ? [[1, 4], [-1, 4], [2, 2], [-2, 2], [3, 1.2], [-3, 1.2], [4, 1], [-4, 1], [0, 0.6]] :
          [[1, 6], [-1, 6], [2, 2.2], [-2, 2.2], [3, 0.8], [-3, 0.8], [4, 0.45], [-4, 0.45], [0, P.tier <= 1 ? 1.4 : 0.6], [5, 0.1], [-5, 0.1]];
        if (Math.abs(lastIv) >= 3) ivs = ivs.map(([v, w]) => [v, Math.sign(v) === -Math.sign(lastIv) && Math.abs(v) <= 2 ? w * 5 : w * 0.3]);
        ivs = ivs.filter(([v]) => Math.abs(v) <= P.leap);
        let tries = 0;
        do {
          const v = wpick(ivs.map(x => x[0]), ivs.map(x => x[1]));
          const choices = opts.filter(o => o.s === prev + v);
          cand = choices.length ? pick(choices) : null;
          if (cand && strong && !isCt(cand) && rnd() < 0.85) {
            const near = opts.filter(o => isCt(o) && Math.abs(o.s - cand.s) === 1);
            if (near.length) cand = pick(near);
          }
        } while (!cand && ++tries < 12);
        if (!cand) cand = opts.reduce((a, b) => Math.abs(b.s - prev) < Math.abs(a.s - prev) ? b : a);
      }
      lastIv = k > 0 ? cand.s - mel[k - 1].s : 0;
      mel.push(Object.assign({}, cand));
    });
    return mel;
  }

  /* chromatic colour (tier 4+, jazz): a weak passing or neighbour tone moved by half step toward its target */
  function addChroma(mel, sl, ch, ctx, P) {
    if (!P.acc) return;
    const snd = sl.filter(s => !s.rest);
    for (let i = 1; i < mel.length - 1; i++) {
      if (snd[i].strength >= 2 || rnd() > P.acc) continue;
      const a = mel[i - 1], b = mel[i], c = mel[i + 1];
      const mb = ctx.spell(b.s, b.shift).midi, mc = ctx.spell(c.s, c.shift).midi;
      const cand = mc > mb ? b.shift + 1 : b.shift - 1;
      if (cand > 1 || cand < -1 || Math.abs(cand - b.base) > 1) continue;
      const m2 = ctx.spell(b.s, cand).midi;
      if (Math.abs(mc - m2) !== 1 || Math.sign(mc - m2) !== Math.sign(cand - b.shift)) continue;
      const sp = ctx.spell(b.s, cand); if ([0, 5].indexOf(mod(sp.midi, 12)) >= 0 && cand > 0 && [4, 11].indexOf(mod(sp.midi - 1, 12)) >= 0) continue;   // no E♯ / B♯
      if ([4, 11].indexOf(mod(sp.midi, 12)) >= 0 && cand < 0) continue;   // no F♭ / C♭
      const ma = ctx.spell(a.s, a.shift).midi;
      if (Math.abs(m2 - ma) > 4 || Math.abs(m2 - ma) === 3 && Math.abs(b.s - a.s) === 1) continue;
      b.shift = cand;
    }
  }

  /* left hand under the melody (both hands): the chord root, held, moving to the nearest tone of the next chord */
  function leftHand(ch, bars, ctx, keyName, density) {
    const lh = []; const home = homeFor(keyName, 21, 27), lctx = keyCtx(keyName, home);
    const half = density > 0.45;
    let prev = null;
    for (let b = 0; b < bars; b++) {
      const segs = (half && b !== bars - 1) || ch[b * 2].name !== ch[b * 2 + 1].name ? [0, 1] : [0];
      segs.forEach(hseg => {
        const chord = ch[b * 2 + hseg];
        // candidate scale steps whose pitch is the root (or the fifth for a change of colour)
        let best = null, bs = 1e9;
        for (let s = -4; s <= 6; s++) {
          const sp = lctx.spell(s, 0), pc = mod(sp.midi, 12);
          if (sp.d < 19 || sp.d > 27) continue;
          const isRoot = pc === chord.rootPc, isFifth = pc === mod(chord.rootPc + 7, 12);
          const final = b === bars - 1 && hseg === segs.length - 1;
          if (!isRoot && !(isFifth && hseg === 1 && !final)) continue;
          const cost = (prev ? Math.abs(sp.d - prev.d) : Math.abs(sp.d - 22)) + (isRoot ? 0 : 3);
          if (cost < bs) { bs = cost; best = sp; }
        }
        if (!best) best = lctx.spell(0, 0);
        lh.push({ d: best.d, alter: best.alter, midi: best.midi, dur: segs.length === 2 ? 2 : 4, beat: b * 4 + hseg * 2, bar: b, hand: 'L' });
        prev = best;
      });
    }
    return lh;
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

  /* ---- the composer ----
     spec: { tier, key?, bars (1, 2 or 4), chords: ['I', 'V I'] (one string per bar), style, density 0..1, cadence: 'full'|'half' }
     returns a phrase: { key, bars, beats, clef, swing, rh: [notes], lh: [notes], events: [...], score } */
  function compose(spec) {
    const tier = Math.max(1, Math.min(6, spec.tier || 1)), td = TIER[tier];
    const styleName = spec.style || 'classical', styleDef = STYLE[styleName] || STYLE.classical;
    const keyName = spec.key || pick(td.keys), bars = spec.bars || 1, density = spec.density === undefined ? 0.4 : spec.density;
    const bass = td.hand === 'L';
    const prog = (spec.chords || ['I']).slice(0, bars); while (prog.length < bars) prog.push(prog[prog.length - 1]);
    const ch = []; prog.forEach(b => { const c = barChords(b, keyName); ch.push(c[0], c[1]); });
    const lastChord = ch[ch.length - 1];
    const cadence = spec.cadence || (lastChord.root === 0 && !lastChord.rootShift ? 'full' : lastChord.root === 4 ? 'half' : 'full');
    const lo = td.lo, hi = td.hi, home = homeFor(keyName, lo, hi);
    const ctx = keyCtx(keyName, home);
    const sLo = lo - home, sHi = hi - home;
    const P = { tier, bars, leap: td.leap + (styleName === 'jazz' ? 1 : 0), span: td.span, cadence, styleDef, bass, acc: td.acc * styleDef.chroma,
      pentaSet: ctx.minor ? [0, 2, 3, 4, 6] : [0, 1, 2, 4, 5], sLo, sHi };
    if (tier === 1) { P.leap = 2; }
    const taste = spec.taste || (typeof Phrasebook !== 'undefined' ? Phrasebook.taste(styleName) : null);
    let best = null, bestSc = -1e9, pool = [];
    const N = spec.tries || 70;
    for (let t = 0; t < N; t++) {
      if (t % 12 === 0 || !P.plan) P.plan = rhythmPlan(bars, tier, styleName, density, taste);
      const sl = slotsOf(P.plan);
      if (td.hand === 'both' && sl.some(s => s.rest && s.pos === 0)) { P.plan = null; continue; }
      const snd = sl.filter(s => !s.rest);
      if (snd.length < 2) { P.plan = null; continue; }
      let seed = null;
      if (bars >= 2 && rnd() < 0.55) {
        // build the motif first, then copy its intervals into bar 2 (or 3): repetition or sequence
        const m0 = walk(sl, ch, ctx, P, sLo, sHi);
        const idx = snd.map((s, i) => s.bar === 0 ? i : -1).filter(i => i >= 0), copyBar = bars === 4 && rnd() < 0.5 ? 2 : 1;
        const tgt = snd.map((s, i) => s.bar === copyBar ? i : -1).filter(i => i >= 0);
        if (tgt.length === idx.length && copyBar < bars - (bars === 4 ? 1 : 0)) {
          seed = {}; for (let k = 1; k < tgt.length; k++) seed[tgt[k]] = m0[idx[k]].s - m0[idx[k - 1]].s;
        }
      }
      const mel = walk(sl, ch, ctx, P, sLo, sHi, seed);
      addChroma(mel, sl, ch, ctx, P);
      let sc = score(mel, snd, ch, ctx, P) + rnd() * 0.5;
      if (taste) sc += tasteScore(mel, snd, taste);
      if (spec.favour) sc += favourScore(mel, ctx, spec.favour);
      pool.push({ sc, mel, sl });
      if (sc > bestSc) { bestSc = sc; best = { mel, sl }; }
    }
    pool.sort((a, b) => b.sc - a.sc);
    if ((!pool.length || pool[0].sc < 4 + 4 * bars) && !spec.retry) return compose(Object.assign({}, spec, { retry: true, tries: 140 }));   // weak: write more and pick again
    if (!pool.length) {   // never happens in practice: a plain scale phrase rather than nothing
      const sl = slotsOf([CELLS[0]]).map((x, i) => x); const mel = [0, 1, 2, 0].map(s => ({ s, shift: 0, base: 0 }));
      pool.push({ sc: 0, mel, sl });
    }
    const top = pool.filter(p => p.sc >= pool[0].sc - 1.2).slice(0, 3), ch0 = pick(top) || pool[0];
    const notes = []; let k = 0;
    ch0.sl.forEach(s => {
      if (s.rest) { notes.push({ rest: true, beat: s.beat, dur: s.dur, bar: s.bar }); return; }
      const m = ch0.mel[k++], sp = ctx.spell(m.s, m.shift);
      notes.push({ d: sp.d, alter: sp.alter, midi: sp.midi, beat: s.beat, dur: s.dur, bar: s.bar, hand: bass ? 'L' : 'R' });
    });
    signs(notes, keyName);
    let lh = [];
    if (td.hand === 'both') { lh = leftHand(ch, bars, ctx, keyName, density); signs(lh, keyName); }
    const rh = bass ? [] : notes, lhNotes = bass ? notes : lh;
    const ph = { key: keyName, bars, beats: bars * 4, clef: bass ? 'bass' : td.hand === 'both' ? 'grand' : 'treble', swing: !!styleDef.swing && spec.swing !== false,
      style: styleName, tier, rh, lh: lhNotes, chords: prog, cadence, score: Math.round(ch0.sc * 10) / 10 };
    ph.events = eventsOf(ph);
    return ph;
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

  const API = { compose, TIER, CELLS, STYLE, eventsOf, leftHand, signs, setRandom(f) { rnd = f; } };
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, { Composer: API });
})(typeof window !== 'undefined' ? window : globalThis);
