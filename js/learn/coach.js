/* ==== COACH: what to look at before playing, and the one most useful thing after ==== */
'use strict';
const Coach = {
  last: '',
  ORD: ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'octave'],
  interval: steps => Math.abs(steps) === 7 ? 'an octave' : 'a ' + (Coach.ORD[Math.min(8, Math.abs(steps) + 1)] || 'long way'),
  word: (d, alter) => LETTERS[mod(d, 7)] + (alter > 0 ? ' sharp' : alter < 0 ? ' flat' : ''),
  /* where a note sits, in words */
  spot(d, clef) {
    const k = d - (Staff.top(clef) - 8), n = ['first', 'second', 'third', 'fourth', 'fifth'];
    if (k >= 0 && k <= 8) return k % 2 === 0 ? (k === 0 ? 'the bottom line' : k === 8 ? 'the top line' : `the ${n[k / 2]} line`) : `the ${n[(k - 1) / 2]} space`;
    if (k === -1) return 'just under the staff';
    if (k === 9) return 'just above the staff';
    if (k === -2) return 'on the first little line below the staff';
    if (k === 10) return 'on the first little line above the staff';
    return k < 0 ? 'on the little lines below the staff' : 'on the little lines above the staff';
  },
  /* the notes of a phrase in playing order, with the staff they are on */
  line(ph) {
    return ph.rh.map(n => [n, 'R']).concat(ph.lh.map(n => [n, 'L'])).filter(x => !x[0].rest).sort((a, b) => a[0].beat - b[0].beat)
      .map(([n, h]) => Object.assign({}, n, { h, clef: ph.clef === 'grand' ? (h === 'L' ? 'bass' : 'treble') : ph.clef }));
  },
  finger(ph, n) {
    if (!ph.level || ph.level > 2) return 0;
    const lo = Composer.rangeOf(ph.level, n.h, ph.key)[0], k = n.d - lo;
    return k < 0 || k > 4 ? 0 : n.h === 'L' ? 5 - k : k + 1;
  },
  look(ph) {
    const line = Coach.line(ph), name = n => Coach.word(n.d, n.alter), one = n => `${name(n)}${Coach.finger(ph, n) ? ' with finger ' + Coach.finger(ph, n) : ''}`;
    let start = '';
    if (line.length) {
      const a = line[0], both = ph.hand === 'B' && line.find(n => n.h !== a.h && n.beat === a.beat);
      if (both) { const r = a.h === 'R' ? a : both, l = a.h === 'R' ? both : a; start = `Right hand starts on ${one(r)}, left hand on ${one(l)}`; }
      else if (ph.hand === 'A') start = `The ${a.h === 'L' ? 'left' : 'right'} hand starts on ${one(a)}`;
      else start = `Start on ${one(a)}`;
    }
    const k = KEYS[ph.key], order = k.sig > 0 ? SHARP_ORDER : FLAT_ORDER, sign = k.sig > 0 ? 'sharp' : 'flat';
    const letters = order.slice(0, Math.abs(k.sig)).map(l => LETTERS[l]), list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    let key = `${LETTERS[k.l]}${k.a < 0 ? ' flat' : ''} ${k.mode}: `;
    key += !letters.length ? 'no sharps or flats at the start' : letters.length === 1 ? `play every ${letters[0]} as ${letters[0]} ${sign}` : `play ${list(letters)} ${sign}`;
    const odd = line.find(n => n.sign && n.alter !== keyAlter(ph.key)[mod(n.d, 7)]);
    if (odd) key += `. Watch for ${name(odd)}`;
    let big = null, skips = 0, moves = 0;
    ['R', 'L'].forEach(h => {
      const ns = line.filter(n => n.h === h);
      for (let i = 1; i < ns.length; i++) {
        const d = ns[i].d - ns[i - 1].d; moves++;
        if (Math.abs(d) > 1) skips++;
        if (Math.abs(d) >= 3 && (!big || Math.abs(d) > Math.abs(big.d))) big = { d, bar: ns[i].bar };
      }
    });
    const move = big ? `Bar ${big.bar + 1} jumps ${big.d > 0 ? 'up' : 'down'} ${Coach.interval(big.d)}`
      : !skips ? (moves ? 'Only steps and repeats' : 'Hold it and count') : skips * 3 < moves ? 'Mostly steps' : 'Steps and skips';
    return { start, key, move };
  },
  /* every true thing worth saying, most useful first */
  notes(rec, stats) {
    const ph = rec.ph, out = [], evs = rec.evs || [], right = e => e.grade === 'perfect' || e.grade === 'good';
    const noteOf = r => (r[0] === 'R' ? ph.rh : ph.lh)[+r.slice(1)];
    const full = evs.map(e => ({ e, ns: e.refs.map(r => { const n = noteOf(r); return Object.assign({ h: r[0] }, n, { clef: ph.clef === 'grand' ? (r[0] === 'L' ? 'bass' : 'treble') : ph.clef }); }) }));
    const line = Coach.line(ph), name = n => Coach.word(n.d, n.alter), sig = keyAlter(ph.key);
    /* a hand that stayed quiet */
    const lost = { R: 0, L: 0 }, had = { R: 0, L: 0 };
    full.forEach(({ e, ns }) => ns.forEach(n => { had[n.h]++; if (!right(e) && (e.got || []).indexOf(mod(n.midi, 12)) < 0 && e.grade !== 'wrong') lost[n.h]++; }));
    ['L', 'R'].forEach(h => {
      const o = h === 'L' ? 'R' : 'L';
      if (ph.clef === 'grand' && had[h] >= 1 && had[o] >= 1 && lost[h] / had[h] > 0.6 && lost[o] / had[o] < 0.4) {
        const first = line.find(n => n.h === h);
        out.push(`The ${h === 'L' ? 'left' : 'right'} hand went quiet. Look at the ${h === 'L' ? 'bottom' : 'top'} staff: it starts on ${name(first)}.`);
      }
    });
    /* a wrong note */
    full.forEach(({ e, ns }, i) => {
      if (e.heard === undefined || e.heard === null) return;
      const n = ns[0], pc = mod(e.heard, 12);
      if (pc === mod(n.midi, 12)) {
        if (e.heard !== n.midi && ns.length === 1) out.push(`Right letter, ${e.heard > n.midi ? 'too high' : 'too low'}: this ${name(n)} is ${Coach.spot(n.d, n.clef)}.`);
        return;
      }
      if (right(e)) return;
      if (n.alter && pc === mod(n.midi - n.alter, 12)) {
        out.push(sig[mod(n.d, 7)] === n.alter ? `You played ${LETTERS[mod(n.d, 7)]}, but this song uses ${name(n)}. Check the signs next to the clef.` : `You played ${LETTERS[mod(n.d, 7)]}, but the sign makes it ${name(n)} for the whole bar.`);
        return;
      }
      let d = null; for (let k = n.d - 6; k <= n.d + 6; k++) if (mod(stepMidi(k, sig[mod(k, 7)]), 12) === pc && (d === null || Math.abs(k - n.d) < Math.abs(d - n.d))) d = k;
      if (d === null) return;
      const prev = i ? full[i - 1].ns.find(x => x.h === n.h) : null;
      if (prev && Math.abs(n.d - prev.d) === 2 && Math.abs(d - prev.d) === 1) out.push(`${name(prev)} to ${name(n)} is a skip, not a step. ${name(n)} is ${Coach.spot(n.d, n.clef)}.`);
      else if (Math.abs(d - n.d) === 1) out.push(`You played ${LETTERS[mod(d, 7)]} where ${name(n)} was written: ${name(n)} is ${Coach.spot(n.d, n.clef)}.`);
      else out.push(`That note was ${name(n)}, ${Coach.spot(n.d, n.clef)}.`);
    });
    /* rhythm: a long note cut short, a rest skipped */
    full.forEach(({ e, ns }) => {
      if (!e.got || !e.got.length && e.grade !== 'wrong' || !(e.dt < -110)) return;
      const n = ns[0], arr = n.h === 'L' ? ph.lh : ph.rh, k = arr.findIndex(x => !x.rest && x.beat === n.beat), before = arr[k - 1];
      if (before && before.rest) out.push(`Wait through the rest before ${name(n)}. Count it quietly.`);
      else if (before && before.dur >= 2) out.push(`Hold the long ${Coach.word(before.d, before.alter)} for ${before.dur} beats before you move on.`);
    });
    const hits = evs.filter(e => right(e) && e.dt !== undefined);
    const mean = hits.length ? hits.reduce((a, e) => a + e.dt, 0) / hits.length : 0;
    if (hits.length >= 3 && mean < -70) out.push('You were a little early. Let the beat come to you.');
    if (hits.length >= 3 && mean > 90) out.push('You were a little late. Look one note ahead.');
    const missed = full.find(x => !right(x.e) && x.e.grade);
    if (missed) {
      const n = missed.ns[0];
      out.push(`The ${name(n)} in bar ${n.bar + 1} slipped by. It is ${Coach.spot(n.d, n.clef)}.`);
      return out;
    }
    if (!evs.length || !evs.every(right)) return out;
    /* all right: say what was really good */
    for (let i = 1; i < line.length; i++) {
      const d = line[i].d - line[i - 1].d;
      if (line[i].h === line[i - 1].h && Math.abs(d) >= 3) { out.push(`That jump ${d > 0 ? 'up' : 'down'} to ${name(line[i])} was clean.`); break; }
    }
    if (ph.hand === 'B') out.push('Both hands landed together.');
    if (ph.hand === 'A') out.push('Your hands passed the tune to each other smoothly.');
    if (line.some(n => n.dur < 1)) out.push('Your quick notes came out even.');
    if (ph.rh.concat(ph.lh).some(n => n.rest && !n.whole)) out.push('You waited through the rest. Well counted.');
    if (hits.length && hits.every(e => Math.abs(e.dt) < 90)) out.push('Every note was right on the beat.');
    if (line.length) out.push(`You read all ${line.length} notes, right to the last ${name(line[line.length - 1])}.`);
    return out;
  },
  after(rec, stats) {
    if (typeof Skill !== 'undefined' && Skill.phrase) Skill.phrase(rec);
    const all = Coach.notes(rec, stats);
    let say = all.find(s => s !== Coach.last);
    if (!say) say = all.length ? 'Same spot again. Play it slowly once in your head first.' : 'Look at the first note before the music starts.';
    Coach.last = say;
    return say;
  }
};
