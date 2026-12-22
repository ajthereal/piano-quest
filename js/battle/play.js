'use strict';
/* ---- Play: runs a gap-ladder plan on the band's clock, shows the staff, judges the notes ----
   cfg: { def: {stage, tier, bars, density, style, band, breakEvery}, song, key, bpm, names,
          onCast(rec) -> null or how to rewrite the phrase, called just before a phrase appears,
          onJudge(e, grade), onPhraseDone(rec, stats), onBandStart(spec), onFail(msg), onAbort(msg) } */
const Play = {
  active: false,
  start(cfg) {
    this.stop();
    const c = Snd.safe(x => x);
    if (!c) { cfg.onFail && cfg.onFail('Sound could not start, so the song cannot play. Tap the screen and try again.'); return false; }
    if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
    this.cues = [];
    this.cfg = cfg; this.active = true; this.usedTap = false; this.tapUntil = 0;
    const song = cfg.song;
    this.view = STAGES[cfg.def.stage || 1].view;
    this.judge = new Judge(cfg.bpm, (KITS[song.kit] || {}).swing || 0.62);
    this.judge.onJudge = (e, g) => this.onJudge(e, g);
    this.msb = 60000 / cfg.bpm;
    this.plan = new Plan(cfg.def, song, cfg.key, this.judge, b => Band.beatPerf(b));
    this.shown = null; this.lastBar = -1; this.rendered = null; this.scrollWin = -1; this.doneRecs = new Set();
    this.clef = null;
    if (!Band.start({ song, key: cfg.key, bpm: cfg.bpm, plan: bar => this.plan.spec(bar) })) { this.active = false; cfg.onFail && cfg.onFail('Sound could not start, so the song cannot play. Tap the screen and try again.'); return false; }
    Mic.resetEar();
    Mic.onNote = (m, t, src) => this.input(m, t, src || 'mic');
    Mic.onChord = (ms, t) => ms.forEach(m => this.input(m, t, 'chord'));
    cancelAnimationFrame(this.raf); this.loop();
    return true;
  },
  input(m, t, src) {
    if (!this.active) return;
    if (src === 'mic' && performance.now() < this.tapUntil) return;
    if (src === 'tap') { this.tapUntil = performance.now() + 450; this.usedTap = true; }
    this.judge.input(m, t, src);
  },
  keysVisible() {
    const kb = $('#keysBox'); if (!kb) return;
    const clef = this.clef || 'treble';
    if (keysWanted()) {
      if (kb.dataset.clef !== clef) { const [lo, hi] = Keys.range(clef); kb.innerHTML = Keys.html(lo, hi); kb.dataset.clef = clef; Keys.bind(kb, (m, t) => this.input(m, t, 'tap')); }
    } else { kb.innerHTML = ''; kb.dataset.clef = ''; }
  },
  onJudge(e, g) {
    $$('.ev' + e.id).forEach(el => {
      el.classList.add(g === 'miss' || g === 'wrong' ? 'bad' : g === 'half' ? 'half' : 'good', 'g-' + g);
    });
    const word = { perfect: 'Perfect!', good: e.dt < -this.judge.win.perfect ? 'Early' : e.dt > this.judge.win.perfect ? 'Late' : 'Good', half: 'One hand', miss: 'Miss', wrong: 'Wrong note' }[g];
    const gl = $('#grade'); if (gl) { gl.textContent = word; gl.className = 'grade g-' + g; void gl.offsetWidth; gl.classList.add('pop-in'); }
    if (this.cfg.onJudge) this.cfg.onJudge(e, g);
  },
  /* run something exactly on a beat of the song (hits land on the beat) */
  at(beat, fn) { this.cues.push({ beat, fn }); },
  beat(now) { return (now - Band.beatPerf(0)) / this.msb; },
  /* ---- page view (stages 1-3): one phrase at a time ---- */
  showPage(rec) {
    const box = $('#staffBox'); if (!box) return;
    const ph = rec.ph, narrow = innerWidth < 560 && innerHeight > innerWidth;
    const per = ph.bars === 1 ? 1 : narrow ? 1 : ph.bars === 4 ? (innerWidth < 900 ? 2 : 4) : 2;
    const r = Staff.render({ key: ph.key, clef: ph.clef, bars: ph.bars, rh: ph.rh, lh: ph.lh, swing: ph.swing }, { perRow: per, names: this.cfg.names, beat: narrow ? 60 : 66 });
    r.endBeat = ph.beats;
    box.innerHTML = r.svg; box.className = 'staff-box page' + (ph.clef === 'grand' ? ' grand' : '');
    this.rendered = { r, rec };
    // grades already given (a phrase shown late)
    rec.evs.forEach(e => { if (e.grade) this.onJudgeClass(e); });
    this.setClef(ph.clef);
    if (this.cfg.onShow) this.cfg.onShow(rec);
  },
  cast(rec) {
    if (rec.cast) return; rec.cast = true;
    const x = this.cfg.onCast && this.cfg.onCast(rec);
    if (x) this.plan.recast(rec, x);
  },
  onJudgeClass(e) { $$('.ev' + e.id).forEach(el => el.classList.add(e.grade === 'miss' || e.grade === 'wrong' ? 'bad' : e.grade === 'half' ? 'half' : 'good', 'g-' + e.grade)); },
  setClef(clef) { if (clef !== this.clef) { this.clef = clef; const kb = $('#keysBox'); if (kb) kb.dataset.clef = ''; this.keysVisible(); } },
  /* ---- scroll view (stages 4-5): a strip that moves under a fixed play line ---- */
  scrollRender(beat) {
    const box = $('#staffBox'); if (!box) return;
    const bar = Math.max(0, Math.floor(beat / 4)), w0 = Math.max(0, bar - 1), w1 = bar + 6;
    if (this.scrollWin === w0 && this.scrollStale !== true) return;
    this.scrollWin = w0; this.scrollStale = false;
    const st = this.cfg.def.stage, rh = [], lh = [], labels = [];
    let clef = this.clef || 'treble', key = this.cfg.key, swing = false;
    this.plan.phrases.forEach(rec => {
      if (rec.end <= w0 * 4 || rec.start >= w1 * 4) return;
      if (st === 4 && rec.show > beat + 0.05) return;   // read ahead: the next phrase appears 1 bar before it starts
      clef = rec.ph.clef; swing = swing || rec.ph.swing;
      if (rec.label && rec.start >= w0 * 4) labels.push({ beat: rec.start - w0 * 4, text: rec.label });
      rec.ph.rh.forEach(n => rh.push(Object.assign({}, n, { beat: n.beat + rec.start - w0 * 4 })));
      rec.ph.lh.forEach(n => lh.push(Object.assign({}, n, { beat: n.beat + rec.start - w0 * 4 })));
    });
    for (let b = w0; b < w1; b++) {
      const sp = this.plan.bars[b];
      if (!sp || sp.mode === 'band') labels.push({ beat: (b - w0) * 4 + 0.2, text: sp && sp.brk ? 'Rest' : '' });
    }
    const sc = { key, clef, bars: w1 - w0, rh: rh.filter(n => n.beat >= 0 || n.rest), lh: lh.filter(n => n.beat >= 0 || n.rest) };
    const s = Staff.strip(sc, { names: this.cfg.names, beat: innerWidth < 560 ? 44 : 54, labels });
    let wrap = $('.scrollwrap', box);
    if (!wrap || box.dataset.clef !== clef) {
      box.className = 'staff-box scroll' + (clef === 'grand' ? ' grand' : '');
      box.innerHTML = `<div class="scrollwrap"><div class="strip-head-box"></div><div class="strip-view"><svg class="staff strip" preserveAspectRatio="xMinYMid meet"></svg><div class="playline"></div></div></div>`;
      box.dataset.clef = clef; wrap = $('.scrollwrap', box);
    }
    $('.strip-head-box', wrap).innerHTML = s.headSvg;
    const svg = $('svg.strip', wrap); svg.setAttribute('viewBox', `0 0 ${s.w} ${s.h}`); svg.innerHTML = s.body;
    this.strip = { s, w0, svg, view: $('.strip-view', wrap) };
    this.plan.phrases.forEach(rec => rec.evs.forEach(e => { if (e.grade) this.onJudgeClass(e); }));
    this.setClef(clef);
  },
  scrollMove(beat) {
    const st = this.strip; if (!st) return;
    const vh = st.view.clientHeight || 150, scale = vh / st.s.h, vw = st.view.clientWidth;
    st.svg.style.height = vh + 'px'; st.svg.style.width = (st.s.w * scale) + 'px';
    const lineX = Math.min(vw * (vw < 400 ? 0.18 : 0.26), 140);
    const x = st.s.xOf(Math.max(0, beat - st.w0 * 4)) * scale;
    st.svg.style.transform = `translateX(${(lineX - x).toFixed(1)}px)`;
    const pl = $('.playline', st.view); if (pl) pl.style.left = lineX + 'px';
  },
  /* the beat lights above the staff */
  beatbar(beat, sp) {
    const bb = $('#beatbar'); if (!bb) return;
    let phase = 'off', lit = -1, label = '';
    const inBar = Math.floor(beat - Math.floor(beat / 4) * 4);
    if (sp && beat >= 0) {
      lit = inBar;
      if (sp.mode === 'read') { phase = 'read'; label = 'Read'; }
      else if (sp.mode === 'count') { phase = 'count'; label = String(inBar + 1); }
      else if (sp.mode === 'listen') { phase = 'play'; label = 'Play'; }
      else if (sp.countIn) { phase = 'count'; label = String(inBar + 1); }
      else if (sp.reading) { phase = 'read'; label = 'Read'; }
      else if (sp.brk) { phase = 'band'; label = 'Rest'; }
      else { phase = 'band'; label = sp.intro ? 'Ready' : 'Listen'; }
    }
    const key = phase + lit + label;
    if (key === this._bbKey) return;
    this._bbKey = key;
    bb.className = 'beatbar ' + phase;
    $('#bbLabel', bb).textContent = label;
    bb.querySelectorAll('.pips i').forEach((pip, i) => {
      pip.className = (phase === 'count' ? i <= lit : i === lit) ? 'on' : '';
      if (i === lit) { void pip.offsetWidth; pip.classList.add('now'); }
    });
  },
  loop() {
    if (!this.active) return;
    const now = performance.now(), beat = this.beat(now), bar = Math.floor(beat / 4);
    this.judge.tick(now);
    if (this.cues.length) { const due = this.cues.filter(c => c.beat <= beat); if (due.length) { this.cues = this.cues.filter(c => c.beat > beat); due.forEach(c => c.fn()); } }
    if (!this.active) return;
    Mic.setExpected(this.judge.expected(now));
    const sp = beat >= 0 ? this.plan.spec(Math.max(0, bar)) : null;
    // show phrases when their time comes
    if (this.view === 'page') {
      const due = this.plan.phrases.filter(r => r.show <= beat + 0.12).pop();
      if (due && due !== this.shown) { this.cast(due); this.shown = due; this.showPage(due); }
      if (this.rendered) Staff.head($('#staffBox'), this.rendered.r, beat - this.rendered.rec.start);
    } else {
      if (bar !== this.lastScrollBar || this.plan.phrases.some(r => r.show <= beat + 0.05 && !r.seen)) {
        this.plan.phrases.forEach(r => { if (r.show <= beat + 0.05 && !r.seen) { this.cast(r); r.seen = true; } });
        this.lastScrollBar = bar; this.scrollStale = true; this.scrollRender(beat);
      }
      this.scrollMove(beat);
    }
    const spl = $('#spell'); if (spl) spl.classList.toggle('casting', !!(sp && sp.mode === 'listen'));
    this.beatbar(beat, sp);
    // a phrase is over: grade it as a whole
    this.plan.phrases.forEach(rec => {
      if (this.doneRecs.has(rec)) return;
      const last = rec.evs[rec.evs.length - 1];
      if (rec.evs.every(e => e.grade) || (last && now > last.t + this.judge.win.good + 50)) {
        this.doneRecs.add(rec); const s = this.plan.phraseDone(rec) || this.judge.stats(rec.evs);
        if (this.cfg.onPhraseDone) this.cfg.onPhraseDone(rec, s);
      }
    });
    // a new bar
    if (bar !== this.lastBar && beat >= 0) {
      const prev = this.lastBar >= 0 ? this.plan.bars[this.lastBar] : null;
      this.lastBar = bar;
      if (sp && sp.mode === 'band' && (!prev || prev.mode !== 'band' || sp.brk && !prev.brk) && this.cfg.onBandStart) this.cfg.onBandStart(sp, bar);
      if (this.cfg.onBar) this.cfg.onBar(sp, bar);
    }
    this.raf = requestAnimationFrame(() => this.loop());
  },
  /* why nothing was heard, in plain words */
  problem(s) {
    if (s.hits > 0 || s.g.wrong > 0 || this.usedTap) return '';
    if (Mic.state !== 'on') return 'The mic is off, so I could not hear you. Tap the mic button at the top, or use the on-screen keys.';
    if (Mic.heard.loud < 3) return 'I could not hear the piano. Play a little louder or closer to the iPad, or turn the mic sensitivity up in the Practice Room.';
    if (Mic.heard.pitched < 3) return 'I heard sounds, but no clear piano notes. Is there music or talking nearby? The Practice Room has a mic test.';
    return '';
  },
  stop() {
    this.active = false; cancelAnimationFrame(this.raf); Mic.onNote = null; Mic.onChord = null; Mic.setExpected(null);
    Band.stop(); this.strip = null;
  },
  abort(msg) { if (!this.active) return; const cb = this.cfg && this.cfg.onAbort; this.stop(); if (cb) cb(msg); }
};
function pickKey(tier, song) {
  const keys = Composer.TIER[Math.max(1, Math.min(6, tier))].keys.filter(k => (KEYS[k].mode === 'minor') === (song.mode === 'minor'));
  const pool = keys.length ? keys : ['C'];
  return pool[Math.floor(Math.random() * pool.length)];
}
function spellHead() { return '<div class="spell-head"><span class="grade" id="grade"></span><span class="beatbar" id="beatbar"><span class="bb-label" id="bbLabel"></span><span class="pips"><i></i><i></i><i></i><i></i></span></span><span class="combo" id="combo"></span></div>'; }
