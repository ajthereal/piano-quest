/* ==== ENGINE: the battle core. The form of the song, the judge, and the phrase plan ====
   The song's form runs on and on, in groups of 4 bars. The player has the first bars of a group, the band answers.
   Stage 1 call and response: play, answer, then a bar to read the next phrase and a count-in
   Stage 2 short read:        the phrase appears with the count-in bar
   Stage 3 trading:           the phrase appears in the last 2 bars of the band's answer
   Stage 4 read ahead:        phrase after phrase; the next one shows up 1 bar before it starts
   Stage 5 scrolling chart:   one staff that never stops; the next phrase shows 2 bars before
   How long each part of a cycle is lives in Rules.cycle (rules.js). */
'use strict';
// ADAPTER: remove after the reading engine is merged
if (!Composer.LEVELS) (() => {
  const OLD = { 1: [1, 'R'], 2: [3, 'R'], 3: [3, 'R'], 4: [4, 'R'], 5: [3, 'L'], 6: [3, 'B'] };
  const tierOf = (level, hand) => hand === 'L' ? 5 : hand === 'B' || hand === 'A' ? 6 : Math.max(1, Math.min(4, level));
  globalThis.Reading = { of(n) {
    const read = (typeof Store !== 'undefined' && Store.d && Store.d.read) || 1, [lv, hd] = OLD[n.tier || 1];
    const level = Math.max(1, Math.min(6, (n.level || lv) + read - 1)), hand = n.hand || hd;
    return { level, hand: read >= 3 && hand === 'A' ? 'B' : hand, meter: n.meter || 4, stage: n.stage || 1, bars: n.bars || 1, density: n.density || 0.4 };
  } };
  const old = Composer.compose, sigOf = ph => ph.key + ':' + ph.events.map(e => e.beat + '.' + e.midis.join('+')).join(' ');
  Composer.keysFor = (level, mode) => { const k = Composer.TIER[Math.max(1, Math.min(6, level))].keys.filter(x => (KEYS[x].mode === 'minor') === (mode === 'minor')); return k.length ? k : [mode === 'minor' ? 'Am' : 'C']; };
  Composer.compose = spec => {
    if (!spec.level) return old(spec);
    const ph = old(Object.assign({}, spec, { tier: tierOf(spec.level, spec.hand) })), m = spec.meter || 4;
    if (m === 3) {   // the old writer only knows 4 beats: cut the fourth one off each bar
      const cut = a => a.filter(n => n.beat - n.bar * 4 < 3).map(n => Object.assign({}, n, { dur: Math.min(n.dur, 3 - (n.beat - n.bar * 4)), beat: n.beat - n.bar }));
      ph.rh = cut(ph.rh); ph.lh = cut(ph.lh); ph.beats = ph.bars * 3; ph.events = Composer.eventsOf(ph);
    }
    return Object.assign(ph, { meter: m, level: spec.level, hand: spec.hand, sig: sigOf(ph) });
  };
  if (typeof Phrasebook !== 'undefined') { const pick = Phrasebook.pick.bind(Phrasebook); Phrasebook.pick = q => q.level ? (q.meter === 3 ? null : pick(Object.assign({ tier: tierOf(q.level, q.hand) }, q))) : pick(q); }
  if (typeof Staff !== 'undefined') {   // the old staff draws 4 beats a bar: a 3 beat bar leaves the last one empty
    const wide = b => Math.floor(b / 3 + 1e-6) * 4 + (b - Math.floor(b / 3 + 1e-6) * 3);
    const fit = sc => sc.meter === 3 ? Object.assign({}, sc, { rh: (sc.rh || []).map(n => Object.assign({}, n, { beat: wide(n.beat) })), lh: (sc.lh || []).map(n => Object.assign({}, n, { beat: wide(n.beat) })) }) : sc;
    ['render', 'strip'].forEach(f => { const draw = Staff[f]; Staff[f] = (sc, o) => {
      const r = draw(fit(sc), sc.meter === 3 && o && o.labels ? Object.assign({}, o, { labels: o.labels.map(l => ({ beat: wide(l.beat), text: l.text })) }) : o);
      if (sc.meter === 3) { const x = r.xOf, row = r.rowOf; r.xOf = b => x(wide(b)); if (row) r.rowOf = b => row(wide(b)); }
      return r;
    }; });
  }
})();
// end of ADAPTER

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
const RIGHT = { perfect: 1, good: 1, octave: 1 };

/* ---- the judge: every note to play, with its time on the song clock ----
   Sources: 'tap' (on-screen keys) and 'midi' know the exact key. 'mic' may hear an overtone, so it is only
   believed about the octave when it is sure. 'chord' is the mic's two-note listener. */
class Judge {
  constructor(bpm, swing, rhythmOnly) { this.ev = []; this.win = windowsFor(bpm); this.swing = swing || 0.62; this.rhythm = !!rhythmOnly; this.nextId = 1; this.onJudge = null; this.onHeard = null; }
  /* add a phrase whose beat 0 falls on song beat `start`. Gives every note its event id */
  add(ph, start, beatPerf) {
    const evs = [];
    ph.events.forEach(e => {
      let b = e.beat;
      if (ph.swing && Math.abs((b % 1) - 0.5) < 1e-6) b += this.swing - 0.5;
      const id = this.nextId++;
      const o = { id, ph, beat: start + e.beat, t: beatPerf(start + b), midis: e.midis.slice(), got: [], oct: 0, grade: null, refs: e.refs };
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
  /* is the octave of this note to be believed? */
  sure(src, info) { return src === 'tap' || src === 'midi' || !!(info && info.why === 'attack' && info.clarity >= 0.93); }
  /* which note of event e does this key answer: { want, exact } or null */
  fits(e, midi) {
    const left = e.midis.filter(m => e.got.indexOf(m) < 0);
    if (left.indexOf(midi) >= 0) return { want: midi, exact: true };
    const want = left.find(m => mod(m - midi, 12) === 0);
    return want === undefined ? null : { want, exact: false };
  }
  take(e, f, midi, src, info) {
    e.got.push(f.want);
    if (!f.exact && this.sure(src, info)) e.oct = midi > f.want ? Math.ceil((midi - f.want) / 12) : -Math.ceil((f.want - midi) / 12);
  }
  /* a note heard (or played) at time t (ms, latency already removed) */
  input(midi, t, src, info) {
    const W = this.win.good, keys = src === 'tap' || src === 'midi';
    const last = this.last;   // when the next key came: a cheap hint whether a long note was held
    if (keys && last && last.nextAfter === undefined && t - last.firstT > 60) last.nextAfter = t - last.firstT;
    if (this.rhythm) return this.beatOnly(t);
    let best = null, bd = 1e9, match = null, mf = null, md = 1e9;
    this.ev.forEach(e => {
      if (e.grade) return;
      const d = Math.abs(t - e.t); if (d > W) return;
      if (d < bd) { bd = d; best = e; }
      const f = this.fits(e, midi);
      if (f && (!mf || f.exact && !mf.exact || f.exact === mf.exact && d < md)) { mf = f; md = d; match = e; }
    });
    if (match) {
      // notes before this one that are still open count as missed
      this.ev.forEach(e => { if (!e.grade && e.t < match.t - 1 && t > e.t) this.grade(e, e.got.length ? 'half' : 'miss'); });
      if (match.firstT === undefined) match.firstT = t;
      this.take(match, mf, midi, src, info);
      if (match.got.length >= match.midis.length) {
        const d = match.firstT - match.t;
        this.grade(match, match.oct ? 'octave' : Math.abs(d) <= this.win.perfect ? 'perfect' : 'good', d);
      }
      return match;
    }
    if (!best) return null;
    if (best.midis.length > 1) {   // two hands: remember and show the wrong key, the right one can still come
      if (keys) { best.heard = midi; if (this.onHeard) this.onHeard(best, midi); }
      return null;
    }
    // a note that is still ringing on the piano is not a mistake; a key pressed again at once is a slip of the finger
    const ringing = this.ev.some(e => e.grade && e.hitAt !== undefined && (keys ? e.midis.indexOf(midi) >= 0 && t - e.hitAt < 250 : e.midis.some(m => mod(m - midi, 12) === 0) && t - e.hitAt < 2500));
    if (!ringing && src !== 'chord') this.grade(best, 'wrong', t - best.t, midi);
    return null;
  }
  /* rhythm practice: any key, only the time counts */
  beatOnly(t) {
    if (t - (this.lastTap || -1e9) < 90) return null;
    let e = null; this.ev.forEach(x => { if (!x.grade && Math.abs(t - x.t) <= this.win.good && (!e || Math.abs(t - x.t) < Math.abs(t - e.t))) e = x; });
    if (!e) return null;
    this.lastTap = t; e.firstT = t; e.got = e.midis.slice();
    this.ev.forEach(x => { if (!x.grade && x.t < e.t - 1) this.grade(x, 'miss'); });
    this.grade(e, Math.abs(t - e.t) <= this.win.perfect ? 'perfect' : 'good', t - e.t);
    return e;
  }
  /* waiting practice: no clock. The first open note has to be played; wrong keys are only shown */
  step(midi, t, src, info) {
    const e = this.ev.find(x => !x.grade); if (!e) return null;
    const f = this.fits(e, midi);
    if (f && (f.exact || !this.sure(src, info))) {
      e.got.push(f.want); if (e.firstT === undefined) e.firstT = t;
      if (e.got.length >= e.midis.length) { this.grade(e, e.tries ? 'good' : 'perfect', 0); this.prevAt = t; this.prevMidis = e.midis; }
      return e;
    }
    if (src === 'chord' || src === 'mic' && t - (this.prevAt || -1e9) < 1500 && this.prevMidis.indexOf(midi) >= 0) return null;
    e.heard = midi; e.tries = (e.tries || 0) + 1; if (this.onHeard) this.onHeard(e, midi);
    return null;
  }
  grade(e, g, dt, heard) {
    if (e.grade) return;
    e.grade = g; e.dt = dt !== undefined ? dt : e.firstT !== undefined ? e.firstT - e.t : 0; if (heard !== undefined) e.heard = heard;
    if (g === 'half' && e.midis.length > 1) { const i = e.midis.findIndex(m => e.got.indexOf(m) < 0); if (i >= 0 && e.refs) e.missing = e.refs[i][0] === 'L' ? 'left' : 'right'; }
    if (e.firstT !== undefined) e.hitAt = e.firstT;   // a key that sounded may ring on
    if (RIGHT[g]) this.last = e;
    if (this.onJudge) this.onJudge(e, g);
  }
  tick(now) { this.ev.forEach(e => { if (!e.grade && now > e.t + this.win.good) this.grade(e, e.got.length ? 'half' : 'miss'); }); }
  stats(list) {
    const g = { perfect: 0, good: 0, half: 0, octave: 0, miss: 0, wrong: 0 }; let early = 0, late = 0;
    (list || this.ev).forEach(e => { if (!e.grade) return; g[e.grade]++; if (e.grade !== 'miss' && e.grade !== 'wrong') { if (e.dt < -this.win.perfect) early++; else if (e.dt > this.win.perfect) late++; } });
    const n = Object.values(g).reduce((a, b) => a + b, 0), hits = g.perfect + g.good + (g.half + g.octave) * 0.5;
    return { g, n, hits, octave: g.octave, early, late, acc: n ? (g.perfect + g.good * 0.8 + (g.half + g.octave) * 0.4) / n : 0 };
  }
}

/* chords too colourful to read over are made plain, for the phrase and for the band alike */
function readable(bar, mode) {
  const minor = mode === 'minor';
  return bar.trim().split(/\s+/).map(sym => {
    const [head, bass] = sym.split('/');
    const to = /^bVII/.test(head) ? 'V' : /^bVI/.test(head) ? (minor ? 'VI' : 'vi') : /^bII(?!I)/.test(head) ? (minor ? 'iv' : 'ii')
      : /^iv/.test(head) && !minor ? 'IV' : head === 'II7' ? 'ii' : head === 'VI7' ? (minor ? 'VI' : 'vi') : head === 'III7' && !minor ? 'iii' : null;
    return to === null ? sym : to + (bass ? '/' + bass.replace(/^[b#]/, '') : '');
  }).join(' ');
}
/* a piece of the song's tune at this place of the form, for phrases that grow out of it */
function motifAt(song, f, bars) {
  const lead = song.form[f.sec].lead, meter = song.meter || 4, from = f.bar * meter, to = from + bars * meter, out = []; let beat = 0;
  (lead || '').trim().split(/\s+/).forEach(tok => { const d = +tok.split('/')[1] || 0; if (beat >= from - 1e-6 && beat < to - 1e-6) out.push(tok); beat += d; });
  return out.filter(t => t[0] !== 'r').length > 1 && !(song.motif && Math.random() < 0.5) ? out.join(' ') : song.motif;
}

/* ---- the plan: which bars are band, read, count or play, and which phrase each play bar holds ----
   Bar 0 is the first bar of the intro; a phrase's beats count from the start of bar 0. */
const SEEN = [];   // sigs of the last phrases of this session, so that no battle repeats them
class Plan {
  /* def: { level, hand, stage, bars (phrase length), density, style, boss, script } ; song: band song ; key */
  constructor(def, song, key, judge, beatPerf) {
    this.def = def.level || def.script ? def : Object.assign({}, def, Reading.of(def));
    this.song = song; this.key = key; this.judge = judge; this.beatPerf = beatPerf; this.meter = song.meter || 4;
    this.bars = [];          // bar specs by song bar
    this.phrases = [];       // { ph, chords, start (song beat), show (song beat), end, evs, done }
    this.next = 0;           // first bar not planned yet
    this.drop = 0; this.missRun = 0; this.count = 0;
    this.todo = [];          // parts of the form still to be written, one at a time
    this.formAt = 0;
    if (def.script) { this.todo.push(() => this.script(def.script)); return; }
    this.cy = Rules.cycle(this.def.stage || 1, this.def.bars || 1);
    const intro = this.def.boss ? 4 : 2;
    this.formAt = this.formLen() - intro;
    this.todo.push(() => this.intro(intro));
  }
  formLen() { let t = 0; this.song.form.forEach(s => t += s.chords.length); return t; }
  /* the next bar of the song form */
  formBar() {
    const L = this.formLen(); let k = ((this.formAt % L) + L) % L; this.formAt++;
    for (let i = 0; i < this.song.form.length; i++) { if (k < this.song.form[i].chords.length) return { sec: i, bar: k }; k -= this.song.form[i].chords.length; }
    return { sec: 0, bar: 0 };
  }
  chordsAt(f) { return this.song.form[f.sec].chords[f.bar]; }
  put(mode, extra) { const b = this.next++; this.bars[b] = Object.assign({ mode, bar: b, meter: this.meter }, extra || {}); return b; }
  intro(n) { for (let i = 0; i < n; i++) this.put(i === n - 1 ? 'count' : 'band', { form: this.formBar(), intro: true, countIn: i === n - 1 }); }
  /* one time round the form: play (several times in stages 4 and 5), the band's answer, then reading bars */
  cycle() {
    const c = this.cy, st = this.def.stage || 1, P = this.def.bars || 1, t = this.todo;
    for (let i = 0; i < c.n; i++) t.push(() => this.play(P));
    t.push(() => {
      for (let i = 0; i < c.answer; i++) this.put('band', { form: this.formBar(), brk: st >= 4, answerStart: i === 0, attack: c.answer === 1 && this.meter === 3 ? 1 : 2 });
      const end = this.bars[this.next - 1].form;
      c.tail.forEach(kind => {
        const count = kind === 'count', extra = { reading: true, countIn: count };
        if (c.outside) Object.assign(extra, { outside: true, form: end, chordSyms: count ? (this.meter === 4 ? 'V7sus4 V7' : 'V7') : this.chordsAt(end) });
        else extra.form = this.formBar();
        this.put(count ? 'count' : 'vamp', extra);
      });
    });
  }
  /* the player's bars: the form goes on, the tune drops out, the phrase is written over these chords */
  play(P) {
    const forms = [], chords = [];
    for (let i = 0; i < P; i++) { const f = this.formBar(); forms.push(f); chords.push(readable(this.chordsAt(f), this.song.mode)); }
    const ph = this.compose({ chords, form: forms[0] });
    const lead = this.cy.lead, b0 = this.next;
    this.playSeg(ph, chords, Math.max(0, b0 - lead) * this.meter, forms);
    for (let b = Math.max(0, b0 - lead); b < b0; b++) if (this.bars[b].mode !== 'listen') this.bars[b].reading = true;
    const prev = this.bars[b0 - 1]; if (prev && prev.mode === 'band') prev.countIn = true;
  }
  /* write a phrase over these chords. x: { chords, form, soft (fewer notes, for calm magic), before (rewriting this one) } */
  compose(x) {
    const d = this.def, P = x.chords.length, mode = this.song.mode === 'minor' ? 'minor' : 'major';
    const style = d.style || this.song.style || 'classical';
    // the gentle help: fewer notes first, then one level easier. Never another hand or clef in the middle of a battle
    let level = d.level || 1;
    if (this.drop > 1 && level > 1 && Composer.keysFor(level - 1, mode).indexOf(this.key) >= 0) level--;
    const density = Math.max(0.1, (d.density || 0.4) - (this.drop ? 0.2 : 0) - (x.soft || 0));
    if (!x.soft && typeof Phrasebook !== 'undefined') {   // now and then, a phrase a person wrote or loved, if it fits these chords
      const own = Phrasebook.pick({ level, hand: d.hand, bars: P, meter: this.meter, style, key: this.key, chords: x.chords });
      const plain = a => a.map(s => s.trim().split(/\s+/).map(c => c.split('/')[0].replace(/(maj9|maj7|7sus4|add9|9|7|sus4|sus2|6)$/, '')).join(' ')).join('|');
      if (own && plain(own.chords) === plain(x.chords)) return Object.assign(own, { meter: this.meter });
    }
    const i = x.before ? this.phrases.indexOf(x.before) : this.phrases.length, last = this.phrases[i - 1];
    const ph = Composer.compose({ level, hand: d.hand || 'R', key: this.key, bars: P, meter: this.meter, chords: x.chords.slice(), style, density, favour: d.favour,
      motif: x.form ? motifAt(this.song, x.form, Math.min(2, P)) : this.song.motif, prev: last && last.ph, avoid: SEEN.slice() });
    if (ph.sig) { SEEN.push(ph.sig); while (SEEN.length > 60) SEEN.shift(); }
    ph.dropped = this.drop > 0;
    return ph;
  }
  avoidFn() {
    const self = this;
    return beat => {
      const out = [];
      self.phrases.forEach(p => { if (!p.evs) return; p.evs.forEach(e => { if (!e.grade && Math.abs(e.beat - beat) < 1.1) out.push(...e.midis.map(m => mod(m, 12))); }); });
      return out;
    };
  }
  /* put a phrase on the next bars */
  playSeg(ph, chords, show, forms) {
    const P = ph.bars, b0 = this.next, start = b0 * this.meter;
    const rec = { ph, chords, start, show, idx: this.count++ };
    for (let i = 0; i < P; i++) this.put('listen', { form: forms[i], chordSyms: chords[i], phrase: rec, lh: ph.clef !== 'treble', avoid: this.avoidFn() });
    rec.evs = this.judge.add(ph, start, this.beatPerf);
    rec.end = start + P * this.meter;
    this.phrases.push(rec);
    return rec;
  }
  /* a fixed list of phrases (the concert): intro, the whole tune by the player, then the band plays it back */
  script(sc) {
    const n = sc.intro || 2;
    this.formAt = this.formLen() - n;
    this.intro(n); this.bars[n - 2].reading = true;
    this.formAt = 0;
    sc.parts.forEach(p => this.playSeg(p.ph, p.chords, 0, p.chords.map(() => this.formBar())));
    this.formAt = 0; this.repriseBar = this.next;
    for (let i = 0; i < (sc.reprise || 8); i++) this.put('band', { form: this.formBar(), reprise: true });
    this.endBar = this.next;
  }
  /* magic was chosen for a phrase that is about to appear: write it again in that magic's style, over the same chords */
  recast(rec, x) {
    const old = rec.evs, lh = rec.ph.clef !== 'treble', b0 = rec.start / this.meter;
    rec.ph = this.compose(Object.assign({ chords: rec.chords, form: this.bars[b0].form, before: rec }, x));
    this.judge.ev = this.judge.ev.filter(e => old.indexOf(e) < 0);
    rec.evs = this.judge.add(rec.ph, rec.start, this.beatPerf);
    this.judge.ev.sort((a, b) => a.t - b.t);
    if ((rec.ph.clef !== 'treble') !== lh) { for (let i = 0; i < rec.ph.bars; i++) this.bars[b0 + i].lh = !lh; if (typeof Band !== 'undefined' && Band.cache) Band.forget(b0); }
  }
  /* plan until at least bar `upTo` exists */
  ensure(upTo) {
    let guard = 0;
    while (this.next <= upTo && guard++ < 400) {
      if (!this.todo.length) { if (this.def.script) return; this.cycle(); }
      this.todo.shift()();
    }
  }
  /* 4 bars further than asked, so that a phrase always exists before it has to appear */
  spec(bar) { this.ensure(bar + 4); return this.bars[bar] || null; }
  /* after a phrase is over: the gentle help */
  phraseDone(rec) {
    if (rec.done) return; rec.done = true;
    const s = this.judge.stats(rec.evs);
    rec.evs.forEach(e => { if (e.grade === 'miss' || e.grade === 'wrong') this.missRun++; else this.missRun = 0; });
    if (this.missRun >= 5 || s.acc < 0.3) { this.drop = Math.min(2, this.drop + 1); this.missRun = 0; }
    else if (s.acc >= 0.85 && this.drop > 0) this.drop--;
    return s;
  }
}

/* ---- the concert: the land's Great Song as real sheet music, 8 bars in two parts of 4 ---- */
function concertScript(landId) {
  const w = worldById(landId), boss = w.nodes.find(n => n.boss), d = Reading.of(boss), free = BAND_SONGS['free_' + w.id];
  const plain = d.level <= 1, id = plain ? 'order' : LAND_SONGS[w.id][0], hand = plain ? 'R' : d.hand;
  const key = !plain && Composer.keysFor(d.level, 'major').indexOf(free.key) >= 0 ? free.key : 'C';
  const line = GREAT_LINES[id], tune = []; let beat = 0;
  line.trim().split(/\s+/).forEach(tok => { const [p, len] = tok.split('/'), m = /^(#|b)?(-?\d+)$/.exec(p); if (m) tune.push({ s: +m[2], shift: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0, beat, dur: +len }); beat += +len; });
  const lo = Math.min(...tune.map(n => n.s)), hi = Math.max(...tune.map(n => n.s)), l = KEYS[key].l;
  let top = l; while (top + lo < 27) top += 7;                 // right hand: the lowest octave from B3 up
  let low = l; while (low + 7 + hi <= 30) low += 7;            // left hand: the highest octave that stays under E4
  const note = (ctx, s, shift, at, dur, h) => { const sp = ctx.spell(s, shift); return { d: sp.d, alter: sp.alter, midi: sp.midi, beat: at, dur, bar: Math.floor(at / 4 + 1e-6), hand: h }; };
  const rest = bar => ({ rest: true, beat: bar * 4, dur: 4, bar });
  const rc = keyCtx(key, top), lc = keyCtx(key, low), rh = [], lh = [];
  const leftTurn = bar => hand === 'L' || hand === 'A' && Math.floor(bar / 2) % 2 === 1;
  tune.forEach(n => { const bar = Math.floor(n.beat / 4 + 1e-6), left = leftTurn(bar); (left ? lh : rh).push(note(left ? lc : rc, n.s, n.shift, n.beat, n.dur, left ? 'L' : 'R')); });
  if (hand === 'A') for (let b = 0; b < 8; b++) (leftTurn(b) ? rh : lh).push(rest(b));
  if (hand === 'B') {   // a bass line under the tune: one note a bar while it can be, else two
    let prev = 23;
    P8.forEach((bar, b) => {
      const ch = barChords(bar, key), two = ch[0].bassPc !== ch[1].bassPc || d.level > 2;
      (two ? [0, 1] : [0]).forEach(h => {
        let best = 23, bs = 1e9; for (let dd = 19; dd <= 27; dd++) { const s = dd - low, c = Math.abs(dd - prev); if (lc.pc(s, 0) === ch[h].bassPc && c < bs) { bs = c; best = dd; } }
        prev = best; lh.push(note(lc, best - low, 0, b * 4 + h * 2, two ? 2 : 4, 'L'));
      });
    });
  }
  rh.sort((a, b) => a.beat - b.beat); lh.sort((a, b) => a.beat - b.beat);
  const clef = hand === 'R' ? 'treble' : hand === 'L' ? 'bass' : 'grand';
  const parts = [0, 1].map(k => {
    const cut = a => a.filter(n => n.bar >= k * 4 && n.bar < k * 4 + 4).map(n => Object.assign({}, n, { beat: n.beat - k * 16, bar: n.bar - k * 4 }));
    const chords = P8.slice(k * 4, k * 4 + 4);
    const ph = { key, bars: 4, meter: 4, beats: 16, clef, hand, level: d.level, swing: false, style: 'classical', rh: clef === 'bass' ? [] : cut(rh), lh: clef === 'treble' ? [] : cut(lh), chords, sig: 'great:' + id + k };
    Composer.signs(ph.rh, key); Composer.signs(ph.lh, key); ph.events = Composer.eventsOf(ph);
    return { ph, chords };
  });
  const title = 'The Song of ' + { order: 'Order', wind: 'Wind', swing: 'Swing', rhythm: 'Rhythm', fire: 'Fire', depth: 'Depth', harmony: 'Harmony' }[id];
  return { title, intro: 2, parts, reprise: 8, key, bpm: Math.min(free.bpm, boss.bpm), style: 'classical',
    song: { title, mode: 'major', kit: free.kit, style: 'classical', form: [{ name: 'Great Song', chords: P8, lead: line, counter: GREAT_LINES.harmony }] } };
}
