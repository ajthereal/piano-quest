/* ==== STUDIO NOTES: turns what a person plays into written music, and back. No screen code (tests use it) ==== */
'use strict';
const SNotes = {
  LENS: [4, 3, 2, 1.5, 1, 0.5],
  /* a midi note -> { s, shift } in this key; home: the staff step of the tonic */
  toStep(midi, key, home) {
    const ctx = keyCtx(key, home), order = KEYS[key].mode === 'minor' ? [0, 1, -1] : [0, 1, -1];
    let best = null;
    order.forEach(shift => { for (let s = -28; s <= 28; s++) { const sp = ctx.spell(s, shift); if (sp.midi === midi && Math.abs(sp.alter) <= 1 && (!best || Math.abs(shift) < Math.abs(best.shift))) best = { s, shift }; } });
    // E flat and B flat read better than D sharp and A sharp in a major key
    if (best && best.shift === 1 && KEYS[key].mode === 'major' && [1, 5].indexOf(mod(best.s, 7)) >= 0) best = { s: best.s + 1, shift: -1 };
    return best;
  },
  /* raw: [{ midi, beat }] as played -> [{ beat, midi }] on the grid; one note at a time */
  quantise(raw, beats, grid) {
    const at = {};
    raw.slice().sort((a, b) => a.beat - b.beat).forEach(r => { const q = Math.max(0, Math.round(r.beat / grid) * grid); if (q < beats && !(q in at)) at[q] = r.midi; else if (q + grid < beats && !(q + grid in at) && r.beat - q > 0.12) at[q + grid] = r.midi; });
    return Object.keys(at).map(k => ({ beat: +k, midi: at[k] })).sort((a, b) => a.beat - b.beat);
  },
  /* onsets with an optional len -> notes and rests that stay inside their bars. notes: [{ beat, s, shift, len? }] */
  fill(notes, beats, meter) {
    meter = meter || 4;
    const out = [], rest = (from, to) => { let b = from; while (b < to - 1e-6) { const barEnd = (Math.floor(b / meter + 1e-6) + 1) * meter, room = Math.min(to, barEnd) - b; let d = (meter === 4 ? [4, 2, 1, 0.5] : [2, 1, 0.5]).find(x => x <= room + 1e-6 && Math.abs((b % meter) % x) < 1e-6) || 0.5; out.push({ rest: true, beat: b, dur: d }); b += d; } };
    const ns = notes.slice().sort((a, b) => a.beat - b.beat);
    if (!ns.length) { rest(0, beats); return out; }
    rest(0, ns[0].beat);
    ns.forEach((n, i) => {
      const next = i < ns.length - 1 ? ns[i + 1].beat : beats, barEnd = (Math.floor(n.beat / meter + 1e-6) + 1) * meter, room = Math.min(next, barEnd) - n.beat;
      const d = this.LENS.find(x => x <= Math.min(room, n.len || 9) + 1e-6) || 0.5;
      out.push({ s: n.s, shift: n.shift, beat: n.beat, dur: d, src: n }); rest(n.beat + d, next);
    });
    return out;
  },
  write: filled => filled.map(n => (n.rest ? 'r' : (n.shift > 0 ? '#' : n.shift < 0 ? 'b' : '') + n.s) + '/' + n.dur).join(' '),
  read(str) {
    let beat = 0; const out = [];
    (str || '').trim().split(/\s+/).filter(Boolean).forEach(tok => { const [p, d] = tok.split('/'), m = /^(#|b)?(-?\d+)$/.exec(p); if (m) out.push({ beat, s: +m[2], shift: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0, len: +d }); beat += +d; });
    return out;
  },
  /* put new bars into a melody. Long notes held into the new bars are cut at the bar line */
  splice(str, total, bar0, bars, fresh, meter) {
    meter = meter || 4;
    const a = bar0 * meter, b = a + bars * meter;
    const keep = this.read(str).filter(n => n.beat < a || n.beat >= b).map(n => n.beat < a && n.beat + n.len > a ? Object.assign({}, n, { len: a - n.beat }) : n);
    return this.write(this.fill(keep.concat(fresh.map(n => Object.assign({}, n, { beat: n.beat + a }))), total * meter, meter));
  },
  /* ---- chords ---- */
  PICK: {
    major: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'V7', 'bVII', 'iv', 'bVI', 'VI7', 'Imaj7', 'ii7', 'IVmaj7', 'vi7'],
    minor: ['i', 'iio', 'III', 'iv', 'V', 'VI', 'VII', 'V7', 'bII', 'IV']
  },
  /* the chord's everyday name, in C major or A minor: V7 -> G7, V/7 -> G/B, iiø7 -> Dm7♭5 */
  chordName(sym, key) {
    const c = parseChord(sym, key), k = KEYS[key], name = (letter, pc) => { const a = mod(pc - LETTER_PC[letter] + 6, 12) - 6; return LETTERS[letter] + (a < 0 ? '♭' : a > 0 ? '♯' : ''); };
    const [, roman, mark, tail = '', , degree] = /^[b#]?([ivIV]+)(o|ø|\+)?(maj9|maj7|7sus4|add9|9|7|sus4|sus2|6)?(?:\/(b|#)?([1-7]))?$/.exec(sym);
    const minor = roman !== roman.toUpperCase() && !/sus/.test(tail);
    const kind = mark === 'o' ? '°' + tail : mark === 'ø' ? 'm7♭5' : (mark || '') + (minor ? 'm' : '') + tail;
    return name(mod(k.l + c.root, 7), c.rootPc) + kind + (degree ? '/' + name(mod(k.l + +degree - 1, 7), c.bassPc) : '');
  },
  /* one chord per bar that fits the tune: chord tones on long and strong notes, a home chord at the end */
  suggest(filled, bars, key, meter) {
    meter = meter || 4;
    const mode = KEYS[key].mode, set = mode === 'minor' ? ['i', 'iv', 'V', 'VI', 'VII', 'III'] : ['I', 'IV', 'V', 'vi', 'ii', 'iii'], ctx = keyCtx(key, homeFor(key, 33, 39)), out = [];
    for (let b = 0; b < bars; b++) {
      let best = set[0], bs = -1e9;
      set.forEach((sym, k) => {
        const c = parseChord(sym, key); let sc = -0.25 * k;
        filled.forEach(n => { if (n.rest || Math.floor(n.beat / meter + 1e-6) !== b) return; const w = n.dur * (n.beat % meter === 0 ? 1.8 : meter === 4 && n.beat % 2 === 0 ? 1.3 : 1); sc += c.pcs.indexOf(ctx.pc(n.s, n.shift)) >= 0 ? w : -0.8 * w; });
        if (b === bars - 1 && k === 0) sc += 1.2; if (b === 0 && k === 0) sc += 0.6; if (bars > 1 && b === bars - 2 && sym === 'V') sc += 0.8; if (out[b - 1] === sym) sc -= 0.9;
        if (sc > bs) { bs = sc; best = sym; }
      });
      out.push(best);
    }
    return out;
  },
  /* does a phrase suit these dials { level, hand }? Returns [] or plain reasons why not */
  problems(filled, dials, key) {
    const lv = dials.level, [lo, hi] = Composer.rangeOf(lv, dials.hand === 'L' ? 'L' : 'R', key), ctx = keyCtx(key, homeFor(key, lo, hi)), out = [], ns = filled.filter(n => !n.rest);
    const d = ns.map(n => ctx.spell(n.s, n.shift).d);
    if (ns.length < 2) out.push('It needs at least 2 notes.');
    if (d.some(x => x < lo)) out.push(`It goes below ${stepName(lo, 0)}, the lowest note at this level.`);
    if (d.some(x => x > hi)) out.push(`It goes above ${stepName(hi, 0)}, the highest note at this level.`);
    if (lv < 2 && ns.some(n => n.dur < 1)) out.push('Eighth notes start at level 2.');
    if (lv < 4 && ns.some(n => n.dur === 1.5)) out.push('Dotted quarter notes start at level 4.');
    if (lv < 4 && ns.some(n => n.shift)) out.push('Sharps and flats inside the bar start at level 4.');
    return out;
  }
};
