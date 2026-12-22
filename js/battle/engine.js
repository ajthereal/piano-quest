/* ==== ENGINE: the battle core. The gap ladder on the song clock, the judge, and the phrase plan ====
   Stage 1 call and response: read 1 bar, count-in 1 bar, play, then the band answers
   Stage 2 short read:        the phrase appears with the count-in bar, play on the next bar
   Stage 3 trading:           the enemy plays the song for as many bars as the phrase, the phrase appears as it starts; answer at once
   Stage 4 read ahead:        play phrase after phrase; the next one shows up 1 bar before it starts
   Stage 5 scrolling chart:   one staff that never stops (bosses and the castle)
   Everything is placed on the band's bar grid, so the playing is always in time with the song. */
'use strict';
const STAGES = {
  1: { name: 'Call and response', view: 'page' },
  2: { name: 'Short read', view: 'page' },
  3: { name: 'Trading', view: 'page' },
  4: { name: 'Read ahead', view: 'scroll' },
  5: { name: 'Scrolling chart', view: 'scroll' }
};
/* timing windows (ms either side of the beat): wider when the tempo is slow */
function windowsFor(bpm) {
  const msb = 60000 / bpm;
  return { perfect: Math.max(75, Math.min(120, msb * 0.13)), good: Math.max(190, Math.min(330, msb * 0.34)) };
}

/* ---- the judge: every note to play, with its time on the song clock ---- */
class Judge {
  constructor(bpm, swing) { this.ev = []; this.win = windowsFor(bpm); this.swing = swing || 0.62; this.nextId = 1; this.onJudge = null; }
  /* add a phrase whose beat 0 falls on song beat `start`. Gives every note its event id */
  add(ph, start, beatPerf) {
    const evs = [];
    ph.events.forEach(e => {
      let b = e.beat;
      if (ph.swing && Math.abs((b % 1) - 0.5) < 1e-6) b += this.swing - 0.5;
      const id = this.nextId++;
      const o = { id, ph, beat: start + e.beat, t: beatPerf(start + b), midis: e.midis.slice(), pcs: e.midis.map(m => mod(m, 12)), got: [], grade: null, refs: e.refs };
      e.refs.forEach(r => { const arr = r[0] === 'R' ? ph.rh : ph.lh; arr[+r.slice(1)].ev = id; });
      this.ev.push(o); evs.push(o);
    });
    return evs;
  }
  open() { return this.ev.filter(e => !e.grade); }
  expected(now) {
    const e = this.ev.find(x => !x.grade && x.t > now - this.win.good);
    return e ? e.midis : null;
  }
  /* a note heard (or tapped) at time t (ms, latency already removed) */
  input(midi, t, src) {
    const pc = mod(midi, 12), W = this.win.good;
    let best = null, bd = 1e9, match = null, md = 1e9;
    this.ev.forEach(e => {
      if (e.grade) return;
      const d = Math.abs(t - e.t); if (d > W) return;
      if (d < bd) { bd = d; best = e; }
      if (e.pcs.indexOf(pc) >= 0 && e.got.indexOf(pc) < 0 && d < md) { md = d; match = e; }
    });
    if (match) {
      // notes before this one that are still open count as missed
      this.ev.forEach(e => { if (!e.grade && e.t < match.t - 1 && e !== match && t - e.t > 0) this.grade(e, e.got.length ? 'half' : 'miss'); });
      if (!match.firstT) match.firstT = t;
      match.got.push(pc);
      if (match.pcs.every(p => match.got.indexOf(p) >= 0)) {
        const d = match.firstT - match.t, a = Math.abs(d);
        this.grade(match, a <= this.win.perfect ? 'perfect' : 'good', d);
      }
      return match;
    }
    if (best) {
      if (best.pcs.length > 1) return null;   // two hands: a mixed-up pitch is not a wrong note
      const ringing = this.ev.some(e => e.grade && e.hitAt && e.pcs.indexOf(pc) >= 0 && t - e.hitAt < 2500);
      if (!ringing && src !== 'chord') this.grade(best, 'wrong', t - best.t, midi);
    }
    return null;
  }
  grade(e, g, dt, heard) {
    if (e.grade) return;
    e.grade = g; e.dt = dt || 0; if (heard !== undefined) e.heard = heard;
    if (g === 'perfect' || g === 'good') e.hitAt = e.firstT;
    if (this.onJudge) this.onJudge(e, g);
  }
  tick(now) { this.ev.forEach(e => { if (!e.grade && now > e.t + this.win.good) this.grade(e, e.got.length ? 'half' : 'miss'); }); }
  stats(list) {
    const g = { perfect: 0, good: 0, half: 0, miss: 0, wrong: 0 };
    (list || this.ev).forEach(e => { if (e.grade) g[e.grade]++; });
    const n = Object.values(g).reduce((a, b) => a + b, 0), hits = g.perfect + g.good + g.half * 0.5;
    return { g, n, hits, acc: n ? (g.perfect + g.good * 0.8 + g.half * 0.4) / n : 0 };
  }
}

/* ---- the plan: which bars are band, read, count or play, and which phrase each play bar holds ---- */
class Plan {
  /* def: { stage, tier, bars (phrase length), density, style, breakEvery } ; song: band song ; key */
  constructor(def, song, key, judge, beatPerf) {
    this.def = def; this.song = song; this.key = key; this.judge = judge; this.beatPerf = beatPerf;
    this.bars = [];          // bar specs by song bar
    this.phrases = [];       // { ph, start (song beat), show (song beat), evs, done }
    this.formAt = 0;         // next bar of the song form for band bars
    this.next = 0;           // first bar not planned yet
    this.drop = 0; this.missRun = 0; this.count = 0;
    this.intro(2);
  }
  formLen() { let t = 0; this.song.form.forEach(s => t += s.chords.length); return t; }
  formBar() {
    let k = this.formAt % this.formLen(); this.formAt++;
    for (let i = 0; i < this.song.form.length; i++) { if (k < this.song.form[i].chords.length) return { sec: i, bar: k }; k -= this.song.form[i].chords.length; }
    return { sec: 0, bar: 0 };
  }
  put(mode, extra) { const b = this.next++; this.bars[b] = Object.assign({ mode, bar: b }, extra || {}); return b; }
  band(n, extra) { for (let i = 0; i < n; i++) this.put('band', Object.assign({ form: this.formBar() }, extra || {})); }
  intro(n) { this.band(n, { intro: true }); }
  /* write the next phrase. x: { chords (keep these), soft (fewer notes, for calm magic) } */
  compose(x) {
    x = x || {};
    const d = this.def, P = d.bars || 1, solo = (this.song.solo && this.song.solo[P]) || [['I']];
    const prog = x.chords || solo[Math.floor(Math.random() * solo.length)].slice();
    // the gentle help: one step of notes easier, but the clef never changes in the middle of a battle
    const hands = (d.tier || 1) >= 5, tier = Math.max(1, (d.tier || 1) - (hands ? 0 : this.drop)), style = d.style || this.song.style || 'classical';
    if (!x.chords && typeof Phrasebook !== 'undefined') {   // now and then, a phrase a person wrote or loved in the Composer Studio
      const own = Phrasebook.pick({ tier, bars: P, style, key: this.key });
      if (own) return own;
    }
    const ph = Composer.compose({ tier, key: this.key, bars: P, chords: prog, style, favour: d.favour,
      density: Math.max(0.1, (d.density || 0.4) - this.drop * (hands ? 0.3 : 0.15) - (x.soft || 0)) });
    ph.dropped = this.drop > 0;
    return ph;
  }
  avoidFn() {
    const self = this;
    return beat => {
      const out = [];
      self.phrases.forEach(p => { if (!p.evs) return; p.evs.forEach(e => { if (!e.grade && Math.abs(e.beat - beat) < 1.1) out.push(...e.pcs); }); });
      return out;
    };
  }
  /* add a play segment: the phrase on bars [b0, b0 + P) */
  playSeg(ph, show) {
    const P = ph.bars, b0 = this.next, start = b0 * 4;
    const rec = { ph, start, show, idx: this.count++ };
    for (let i = 0; i < P; i++) this.put('listen', { chordSyms: ph.chords[i], phrase: rec, lh: ph.clef !== 'treble', avoid: this.avoidFn() });
    rec.evs = this.judge.add(ph, start, this.beatPerf);
    rec.end = start + P * 4;
    this.phrases.push(rec);
    return rec;
  }
  /* magic was chosen for a phrase that is about to appear: write it again in that magic's style, over the same chords */
  recast(rec, x) {
    const old = rec.evs;
    rec.ph = this.compose(Object.assign({ chords: rec.ph.chords }, x));
    this.judge.ev = this.judge.ev.filter(e => old.indexOf(e) < 0);
    rec.evs = this.judge.add(rec.ph, rec.start, this.beatPerf);
    this.judge.ev.sort((a, b) => a.t - b.t);
  }
  /* plan until at least bar `upTo` exists */
  ensure(upTo) {
    let guard = 0;
    while (this.next <= upTo && guard++ < 20) this.segment();
  }
  segment() {
    const st = this.def.stage || 1, B = this.def.band || 2;
    if (st === 1) {
      const ph = this.compose(), r = this.next;
      this.put('read', { chordSyms: 'I', showPhrase: true });
      this.put('count', { chordSyms: this.song.count || 'V' });
      this.playSeg(ph, r * 4);
      this.band(B);
    } else if (st === 2) {
      const ph = this.compose(), r = this.next;
      this.put('count', { chordSyms: this.song.count || 'V', reading: true });
      this.playSeg(ph, r * 4);
      this.band(B);
    } else if (st === 3) {
      const ph = this.compose(), r = this.next, E = Math.max(2, ph.bars);
      for (let i = 0; i < E; i++) this.put('band', { form: this.formBar(), reading: true, countIn: i === E - 1 });
      this.playSeg(ph, r * 4);
    } else {
      // read ahead / scrolling: phrases back to back, a short break for the band now and then
      const every = this.def.breakEvery || (st === 4 ? 3 : 4);
      if (this.count > 0 && this.count % every === 0 && !this.justBroke) { this.justBroke = true; this.band(2, { brk: true }); return; }
      this.justBroke = false;
      const ph = this.compose(), b0 = this.next;
      this.playSeg(ph, Math.max(0, b0 * 4 - (st === 4 ? 4 : 8)));
    }
  }
  spec(bar) { this.ensure(bar + 1); return this.bars[bar] || { mode: 'band', form: this.formBar() }; }
  /* after a phrase is over: the gentle help */
  phraseDone(rec) {
    if (rec.done) return; rec.done = true;
    const s = this.judge.stats(rec.evs);
    let run = 0; rec.evs.forEach(e => { if (e.grade === 'miss' || e.grade === 'wrong') { run++; this.missRun++; } else this.missRun = 0; });
    if (this.missRun >= 5 || s.acc < 0.3) { if (this.drop < 1 && (this.def.tier || 1) > 1) this.drop = 1; this.missRun = 0; }
    else if (s.acc >= 0.85 && this.drop > 0) this.drop = 0;
    return s;
  }
}
