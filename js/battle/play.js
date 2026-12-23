'use strict';
/* ---- Play: runs a plan on the band's clock, shows the staff, judges the notes ----
   cfg: { def: {stage, level, hand, meter, bars, density, style, band, script}, song, key, bpm,
          names: true|false|'auto', finger (number on the first note), cover (played bars fade),
          mode: 'band' (default) | 'wait' (no clock, the music waits for the right key) | 'rhythm' (any key, only the time counts),
          onCast(rec) -> null or how to rewrite the phrase, called just before a phrase appears,
          onShow(rec), onJudge(e, grade), onPhraseDone(rec, stats), onBandStart(spec, bar), onBar(spec, bar),
          onReprise(), onEnd(stats), onFail(msg), onAbort(msg) } */
const NO_SOUND = 'Sound could not start, so the song cannot play. Tap the screen and try again.';
const Play = {
  active: false,
  start(cfg) {
    this.stop();
    const mode = cfg.mode || 'band', wait = mode === 'wait';
    const c = Snd.safe(x => x);
    if (!c && !wait) { cfg.onFail && cfg.onFail(NO_SOUND); return false; }
    if (c && c.state !== 'running') { try { c.resume(); } catch (e) {} }
    this.cues = []; this.ghosts = new Map(); this.rendered = null; this.stripOld = null; this.lastAt = this.lastBeat = undefined;
    this.cfg = cfg; this.mode = mode; this.active = true; this.clock = performance.now(); this.deaf = false; this.hinted = null; this.usedKeys = false; this.tapUntil = 0;
    const song = cfg.song, script = cfg.def.script;
    this.view = wait || script ? 'page' : STAGES[cfg.def.stage || 1].view;
    this.judge = new Judge(cfg.bpm, (KITS[song.kit] || {}).swing || 0.62, mode === 'rhythm');
    this.judge.onJudge = (e, g) => this.onJudge(e, g);
    this.judge.onHeard = (e, m) => { this.ghost(e, m); if (cfg.onHeard) cfg.onHeard(e, m); };
    this.msb = 60000 / cfg.bpm;
    this.plan = new Plan(cfg.def, song, cfg.key, this.judge, wait ? b => b * this.msb : b => Band.beatPerf(b));
    this.meter = this.plan.meter;
    this.shown = null; this.lastBar = -1; this.lastScrollBar = -1; this.strip = null; this.scrollWin = -1; this.nbars = 7;
    this.doneRecs = new Set(); this.clef = null; this._bbKey = ''; this.wi = 0; this.waitBeat = 0; this.restUntil = 0;
    if (!wait && !Band.start({ song, key: cfg.key, bpm: cfg.bpm, plan: bar => this.plan.spec(bar) })) { this.active = false; cfg.onFail && cfg.onFail(NO_SOUND); return false; }
    Mic.resetEar();
    Mic.onNote = (m, t, src, info) => this.input(m, t, src || 'mic', info);
    Mic.onChord = (ms, t) => ms.forEach(m => this.input(m, t, 'chord'));
    Mic.due = now => !this.judge ? [] : this.mode === 'wait' ? this.judge.ev.filter(e => !e.grade).slice(0, 1) : this.judge.due(now);
    if (typeof Midi !== 'undefined') { Midi.onNote = (m, t) => this.input(m, t, 'midi'); Midi.onChange = () => { this.keysVisible(); }; Midi.start(); }
    this.keyMem = cfg.keyMem || {};   // the on-screen keys of this fight (kept over a pause)
    if (script) { this.plan.ensure(this.plan.next); this.showScript(); }
    else if (!wait) this.plan.ensure(4);   // the first phrases are known: the keys can take their range at once
    cancelAnimationFrame(this.raf); this.loop();
    return true;
  },
  /* the concert: the land's Great Song, read from real sheet music with the band */
  concert(landId, opts) {
    opts = opts || {};
    const sc = concertScript(landId);
    return this.start(Object.assign({ names: false }, opts, {
      def: { script: sc, stage: 1, level: sc.parts[0].ph.level, hand: sc.parts[0].ph.hand },
      song: sc.song, key: sc.key, bpm: opts.bpm || Math.round(sc.bpm * (Store.d.tempo || 1)), mode: 'band'
    }));
  },
  /* sources: 'mic', 'ear' and 'chord' (the microphone, see Judge), 'tap' (on-screen keys), 'midi' (a piano cable) */
  input(m, t, src, info) {
    if (!this.active || this.deaf) return;
    const heard = src === 'mic' || src === 'ear' || src === 'chord';
    if (heard && performance.now() < this.tapUntil) return;   // the mic hears what was just keyed in
    if (!heard) { this.tapUntil = performance.now() + 450; this.usedKeys = true; }
    if (this.mode === 'wait') { this.mark(); if (performance.now() >= this.restUntil) this.judge.step(m, t, src, info); return; }
    this.judge.input(m, t, src, info);
  },
  keysVisible() {
    const kb = $('#keysBox'); if (!kb) return;
    const press = (m, t) => this.input(m, t, 'tap');
    kb.parentNode.classList.toggle('screen-keys', keysWanted() && Store.d.input === 'keys');
    if (!keysWanted()) { kb.innerHTML = ''; kb.dataset.sig = ''; return; }
    if (!this.active && !(this.sheetUp() && kb.dataset.sig)) {   // no music on screen: the plain keys
      const [lo, hi] = Keys.range(this.clef || 'treble'); kb.innerHTML = Keys.html(lo, hi); kb.dataset.sig = ''; Keys.bind(kb, press); return;
    }
    const tall = kb.offsetHeight;
    if (Keys.fitted(kb, this.keyNeed(), press)) { this.hinted = null; if (tall && kb.offsetHeight !== tall && typeof Stage !== 'undefined' && Stage.cv) Stage.layout(); }
  },
  /* which keys the music on the sheet asks for */
  keyNeed() {
    if (this.cfg.keyNeed) return this.cfg.keyNeed;
    const def = this.cfg.def, clef = this.clef || 'treble';
    const hands = def.hand === 'R' ? ['R'] : def.hand === 'L' ? ['L'] : def.hand ? ['L', 'R'] : clef === 'grand' ? ['L', 'R'] : clef === 'bass' ? ['L'] : ['R'];
    const recs = def.script ? this.plan.phrases : this.plan.phrases.filter(r => !this.doneRecs.has(r)).slice(0, 2);
    if (!def.script && this.view === 'page' && this.shown && recs.indexOf(this.shown) < 0) recs.push(this.shown);
    const midis = { L: [], R: [] };
    recs.forEach(r => [['R', r.ph.rh], ['L', r.ph.lh]].forEach(([h, ns]) => (ns || []).forEach(n => { if (!n.rest) midis[h].push(n.midi); })));
    return { hands, level: def.level || 1, key: this.cfg.key, midis, position: !def.script && def.level <= 2, mem: this.keyMem };
  },
  cls: g => g === 'miss' || g === 'wrong' ? 'bad' : g === 'half' || g === 'octave' ? 'half' : 'good',
  /* the one word said after a note */
  word(e, g) {
    const off = this.judge.win.perfect, small = innerWidth < 500;   // a phone has little room beside the beat lights
    if (small && (g === 'half' || g === 'octave' || g === 'wrong')) return g === 'wrong' ? 'Wrong' : g === 'octave' ? 'Octave' : e.missing ? (e.missing === 'left' ? 'Left?' : 'Right?') : 'Half';
    if (g === 'half') return e.missing ? (e.missing === 'left' ? 'Left hand?' : 'Right hand?') : 'One hand';
    if (g === 'octave') return e.oct > 0 ? 'Octave high' : 'Octave low';
    if (g === 'good') return e.dt < -off ? 'Early' : e.dt > off ? 'Late' : 'Good';
    return { perfect: 'Perfect!', miss: 'Miss', wrong: 'Wrong note' }[g];
  },
  /* time spent at the music. When the music waits for a key, the clock stops after 40 seconds without one */
  mark() { const now = performance.now(), ms = Math.min(this.mode === 'wait' ? 40000 : 600000, now - this.clock); this.clock = now; Skill.time(ms / 1000); },
  onJudge(e, g) {
    this.judged = (this.judged || 0) + 1;
    if (!this.cfg.showKey && !this.cfg.lesson) Skill.judged(e, g, this.cfg.names, this.mode === 'wait');   // with the key lit it is not reading
    this.onJudgeClass(e);
    if (g === 'octave') e.message = `Right letter, one octave too ${e.oct > 0 ? 'high' : 'low'}.`;
    const gl = $('#grade'); if (gl) { gl.textContent = this.word(e, g); gl.className = 'grade g-' + (g === 'octave' ? 'half' : g); void gl.offsetWidth; gl.classList.add('pop-in'); }
    if (this.cfg.onJudge) this.cfg.onJudge(e, g);
  },
  onJudgeClass(e) {
    $$('.ev' + e.id).forEach(el => el.classList.add(this.cls(e.grade), 'g-' + e.grade));
    if ((e.grade === 'wrong' || e.grade === 'half') && e.heard !== undefined) this.ghost(e, e.heard);
  },
  /* show where the player really played */
  ghost(e, midi) { const box = $('#staffBox'); this.ghosts.set(e.id, midi); if (box && Staff.ghost) Staff.ghost(box, e.id, midi); },
  /* run something exactly on a beat of the song (hits land on the beat). Waiting practice has no beat: at once */
  at(beat, fn) { this.cues.push({ beat, fn }); },
  beat(now) { return this.mode === 'wait' ? this.waitBeat : (now - Band.beatPerf(0)) / this.msb; },
  /* what Staff needs to know about names, fingers and fading. The old staff only understands true or false */
  staffOpts(ph, more) {
    const v = this.cfg.names, o = Object.assign({ names: Staff.ghost ? v : v === true, cover: !!this.cfg.cover }, more);
    if (this.cfg.finger && typeof Coach !== 'undefined' && Coach.finger) o.finger = p => Coach.finger(ph, { d: p.d, h: p.hand || (ph.clef === 'bass' ? 'L' : 'R') });
    if (this.cfg.count) o.count = this.cfg.count;
    return o;
  },
  /* ---- page view (stages 1-3): one phrase at a time ---- */
  draw(score, ph, per, rec, fixed) {
    const box = $('#staffBox'); if (!box) return false;
    const opts = this.staffOpts(ph);
    // 'auto' names fade as notes are learned: the same phrase laid out again keeps the ones it had
    if (opts.names === 'auto' && ph && typeof Reading !== 'undefined') { const had = ph.printed || (ph.printed = {}); opts.names = p => p.midi in had ? had[p.midi] : (had[p.midi] = Reading.names(p)); }
    const make = (n, beat) => Object.assign(Staff.render(score, Object.assign({}, opts, { perRow: n, beat })), { per: n });
    let r = make(per, 62);
    box.innerHTML = r.svg; box.className = 'staff-box page' + (score.clef === 'grand' ? ' grand' : '');
    // the music fills its paper: try other bars per row and note spacings, and keep the one with the biggest notes
    const svg = box.firstElementChild, W = box.clientWidth, H = parseFloat(getComputedStyle(svg).maxHeight);
    if (W > 0 && H > 0) {
      const fit = c => Math.min(W / c.w, H / c.h);
      const tries = fixed ? (ph && score.bars >= 8 ? [per, 4, 8].filter((n, i, a) => a.indexOf(n) === i) : [per]) : [score.bars, Math.ceil(score.bars / 2), 1].filter((n, i, a) => a.indexOf(n) === i);
      let best = null;
      tries.forEach(n => {
        let beat = 62, c = n === per ? r : make(n, beat);
        for (let k = 0; k < 3; k++) {   // wider or closer notes, until the sheet has the paper's shape
          const head = 110, next = Math.max(score.clef === 'grand' && innerWidth < 500 ? 38 : 48, Math.min(230, beat * Math.max(0.2, c.h * W / H - head) / Math.max(1, c.w - head)));
          if (Math.abs(next - beat) < 3) break;
          beat = next; c = make(n, beat);
        }
        if (!best || fit(c) > fit(best) * 1.04) best = c;
      });
      r = best; box.innerHTML = r.svg;
    }
    r.endBeat = score.bars * this.meter; r.meter = this.meter;
    this.rendered = { r, rec, args: [score, ph, per, rec, fixed], svg: box.firstElementChild }; this._litBar = null;
    this.rendered.size = this.sheetSize();
    this.setClef(score.clef);
    return true;
  },
  /* ---- the screen turned or the sheet changed its size: the same music, laid out again ----
     The band, the judge and the clock run on. Only the picture is written anew, with its marks */
  sheetUp() { const r = this.rendered; return !!(r && r.svg && r.svg.isConnected) || !!(this.strip || this.stripOld || {}).view?.isConnected; },
  sheetSize() {
    const box = $('#staffBox'), r = this.rendered, el = this.view === 'page' ? r && r.svg : (this.strip || this.stripOld || {}).view;
    if (!box || !el || !el.isConnected) return '';
    return [innerWidth, innerHeight, box.clientWidth, this.view === 'page' ? getComputedStyle(el).maxHeight : el.clientHeight].join();
  },
  refit() {
    const box = $('#staffBox'); if (!box || !this.cfg || !this.sheetUp()) return;
    if (this.view !== 'page') {
      const st = this.strip || this.stripOld; if (st.size === this.sheetSize()) return;
      if (this.active) { this.scrollRender(this.lastBeat || 0); this.scrollMove(this.lastBeat || 0); }
      else { this.strip = st; st.size = this.sheetSize(); for (let k = 0; k < 6; k++) this.scrollMove(this.lastBeat || 0); this.strip = null; }   // paused: only scaled (the clef column settles its width)
      return;
    }
    const was = this.rendered, waits = box.classList.contains('waits'); if (was.size === this.sheetSize()) return;
    const lit = [...box.querySelectorAll('.count.lit')].map(e => e.dataset.i);
    if (was.script) this.showScript(true); else this.draw(...was.args);
    if (waits) box.classList.add('waits');
    this.remark();
    lit.forEach(i => $$(`#staffBox .count[data-i="${i}"]`).forEach(e => e.classList.add('lit')));
    if (this.lastAt !== undefined) { Staff.head(box, this.rendered.r, this.lastAt); if (this.rendered.script) this.rowLight(this.rendered.r, this.lastAt); }
  },
  /* right, wrong and the pale heads of wrong keys, put back on a freshly written sheet */
  remark() {
    this.judge.ev.forEach(e => { if (e.grade) this.onJudgeClass(e); });
    this.ghosts.forEach((midi, id) => this.ghost({ id }, midi));
  },
  turned() {
    if (!$('#staffBox')) return;
    if (typeof Stage !== 'undefined' && Stage.cv) Stage.layout();
    if (this.sheetUp()) { this.keysVisible(); this.refit(); }
  },
  showPage(rec, again) {
    const ph = rec.ph;
    if (!this.draw({ key: ph.key, clef: ph.clef, bars: ph.bars, meter: this.meter, rh: ph.rh, lh: ph.lh, swing: ph.swing }, ph, ph.bars, rec)) return;
    rec.evs.forEach(e => { if (e.grade) this.onJudgeClass(e); });   // grades already given (a phrase shown late)
    if (this.cfg.onShow && !again) this.cfg.onShow(rec);
  },
  /* the whole tune on one sheet: 4 bars a row, 2 on a phone */
  showScript(again) {
    const recs = this.plan.phrases, first = recs[0], rh = [], lh = [], slurs = [], dyn = [], hair = []; let bars = 0;
    recs.forEach(rec => {
      const at = rec.start - first.start, move = n => Object.assign({}, n, { beat: n.beat + at, bar: n.bar + bars }), p = rec.ph;
      (p.slurs || []).forEach(x => { const k = x.hand === 'L' ? lh.length : rh.length; slurs.push({ hand: x.hand, from: x.from + k, to: x.to + k }); });
      (p.dyn || []).forEach(x => dyn.push({ beat: x.beat + at, mark: x.mark }));
      (p.hair || []).forEach(x => hair.push({ from: x.from + at, to: x.to + at, type: x.type }));
      rh.push(...rec.ph.rh.map(move)); lh.push(...rec.ph.lh.map(move)); bars += rec.ph.bars;
    });
    const phone = Math.min(innerWidth, innerHeight) < 560, ph = first.ph;
    // a phone on its side with keys on screen: dynamics and the tempo word would push the keys off, so they stay out
    const low = innerHeight < 520 && innerWidth > innerHeight && keysWanted();
    const marks = low ? { slurs } : { slurs, dyn, hair, tempo: this.plan.def.script.tempo };
    if (!this.draw(Object.assign({ key: ph.key, clef: ph.clef, bars, meter: this.meter, rh, lh }, marks), ph, Math.min(bars, phone ? 2 : 4), { start: first.start, evs: [] }, true)) return;
    this.rendered.script = true;
    if (this.cfg.onShow && !again) this.cfg.onShow(first);
  },
  /* light the row that is being played */
  rowLight(r, beat) {
    const box = $('#staffBox'), bar = Math.floor(beat / this.meter), row = beat < 0 ? -1 : Math.floor(bar / r.per);
    if (!box || bar === this._litBar) return; this._litBar = bar;
    box.querySelectorAll('.barbg').forEach(el => { const b = +el.dataset.bar; el.style.fill = b !== bar && Math.floor(b / r.per) === row ? 'rgba(255,190,40,.16)' : ''; });
  },
  cast(rec) {
    if (rec.cast) return; rec.cast = true;
    const x = this.cfg.onCast && this.cfg.onCast(rec);
    if (x) this.plan.recast(rec, x);
  },
  setClef(clef) { this.clef = clef; this.keysVisible(); },
  /* ---- scroll view (stages 4-5): a strip that moves under a fixed play line ---- */
  scrollRender(beat, again) {
    const box = $('#staffBox'); if (!box) return;
    const m = this.meter, bar = Math.max(0, Math.floor(beat / m)), w0 = Math.max(0, bar - 1), w1 = w0 + this.nbars;
    this.plan.ensure(w1);
    this.scrollWin = w0;
    const rh = [], lh = [], labels = [], shown = [];
    const first = this.plan.phrases[0];
    let clef = this.clef || (first && first.ph.clef) || 'treble', swing = false, grades = [];
    this.plan.phrases.forEach(rec => {
      if (rec.end <= w0 * m || rec.start >= w1 * m) return;
      if (rec.show > beat + 0.05) return;   // read ahead: it appears 1 bar (stage 5: 2 bars) before it starts
      clef = rec.ph.clef; swing = swing || rec.ph.swing; shown.push(rec);
      if (rec.label && rec.start >= w0 * m) labels.push({ beat: rec.start - w0 * m, text: rec.label });
      const move = n => Object.assign({}, n, { beat: n.beat + rec.start - w0 * m });
      rh.push(...rec.ph.rh.map(move)); lh.push(...rec.ph.lh.map(move));
      grades = grades.concat(rec.evs);
    });
    for (let b = w0; b < w1; b++) { const sp = this.plan.bars[b]; if (sp && sp.brk) labels.push({ beat: (b - w0) * m + 0.2, text: 'Rest' }); }
    const sc = { key: this.cfg.key, clef, bars: w1 - w0, meter: m, swing, rh: rh.filter(n => n.beat >= 0), lh: lh.filter(n => n.beat >= 0) };
    const s = Staff.strip(sc, this.staffOpts(shown[0] ? shown[0].ph : { clef }, { beat: innerWidth < 560 ? 44 : 54, labels, finger: null }));
    let wrap = $('.scrollwrap', box);
    if (!wrap || box.dataset.clef !== clef) {
      box.className = 'staff-box scroll' + (clef === 'grand' ? ' grand' : '');
      box.innerHTML = `<div class="scrollwrap"><div class="strip-head-box"></div><div class="strip-view"><svg class="staff strip" preserveAspectRatio="xMinYMid meet"></svg><div class="playline"></div></div></div>`;
      box.dataset.clef = clef; wrap = $('.scrollwrap', box);
    }
    $('.strip-head-box', wrap).innerHTML = s.headSvg;
    const svg = $('svg.strip', wrap); svg.setAttribute('viewBox', `0 0 ${s.w} ${s.h}`); svg.dataset.flats = KEYS[this.cfg.key].sig < 0 ? 1 : 0; svg.innerHTML = s.body;
    const view = $('.strip-view', wrap);
    this.strip = { s, w0, svg, view, head: $('.strip-head-box svg', wrap), barW: s.barW || s.w / sc.bars };
    // as many bars as it takes to fill the width, with one to spare
    const barW = this.strip.barW * this.stripScale();
    if (barW > 0 && view.clientWidth) {
      this.nbars = Math.max(4, Math.min(24, Math.ceil(view.clientWidth / barW) + 3));
      if (!again && this.nbars > sc.bars) return this.scrollRender(beat, true);   // too short for this screen: write it again, longer
    }
    this.strip.size = this.sheetSize();
    this.remark();
    this.setClef(clef);
  },
  /* as tall as the box, but never so big that less than a bar and a half can be seen ahead */
  stripScale() {
    const st = this.strip, vh = st.view.clientHeight || 150, vw = st.view.clientWidth;
    return Math.min(vh / st.s.h, vw ? vw / (st.barW * 1.5) : Infinity);
  },
  scrollMove(beat) {
    const st = this.strip; if (!st) return;
    const vh = st.view.clientHeight || 150, scale = this.stripScale(), vw = st.view.clientWidth, h = st.s.h * scale, top = Math.max(0, (vh - h) / 2);
    st.svg.style.height = h + 'px'; st.svg.style.width = (st.s.w * scale) + 'px'; st.svg.style.top = top + 'px';
    if (st.head) { st.head.style.height = h + 'px'; st.head.style.marginTop = top + 'px'; }
    const lineX = Math.min(vw * (vw < 400 ? 0.18 : 0.26), 140);
    const at = beat - st.w0 * this.meter, x = st.s.xOf(Math.max(0, at)) * scale;
    st.svg.style.transform = `translateX(${(lineX - x).toFixed(1)}px)`;
    const pl = $('.playline', st.view); if (pl) pl.style.left = lineX + 'px';
    if (this.cfg.cover && Staff.cover) Staff.cover(st.svg, at, this.meter);
  },
  /* the beat lights above the staff: one for each beat of the bar */
  beatbar(beat, sp) {
    const bb = $('#beatbar'); if (!bb) return;
    const m = this.meter;
    let phase = 'off', lit = -1, label = '';
    const inBar = Math.floor(beat - Math.floor(beat / m) * m);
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
    const key = phase + lit + label + m;
    if (key === this._bbKey) return;
    this._bbKey = key;
    bb.className = 'beatbar ' + phase;
    const l = $('#bbLabel', bb); if (l) l.textContent = label;
    bb.querySelectorAll('.pips i').forEach((pip, i) => {
      pip.style.display = i < m ? '' : 'none';
      pip.className = (phase === 'count' ? i <= lit : i === lit) ? 'on' : '';
      if (i === lit) { void pip.offsetWidth; pip.classList.add('now'); }
    });
  },
  loop() {
    if (!this.active) return;
    if (this.mode === 'wait') this.waitFrame(performance.now()); else this.frame(performance.now());
    if (this.active) this.raf = requestAnimationFrame(() => this.loop());
  },
  runCues(beat) {
    if (!this.cues.length) return;
    const due = this.cues.filter(c => c.beat <= beat); if (due.length) { this.cues = this.cues.filter(c => c.beat > beat); due.forEach(c => c.fn()); }
  },
  /* a phrase is over: grade it as a whole */
  finish(rec) {
    this.doneRecs.add(rec); const s = this.plan.phraseDone(rec) || this.judge.stats(rec.evs);
    this.mark(); if (!this.cfg.showKey && !this.cfg.lesson) Skill.phrase(rec); Store.save();
    if (this.cfg.onPhraseDone) this.cfg.onPhraseDone(rec, s);
    if (!this.cfg.lesson) this.lineResult(s);
  },
  /* half a second after a line, its result takes the place of the last note's word, until the next note is judged */
  lineResult(s) {
    const n = s.n, right = s.g.perfect + s.g.good, at = this.judged, plan = this.plan;
    if (n) setTimeout(() => {
      const gl = $('#grade'); if (!gl || !this.active || this.plan !== plan || this.judged !== at) return;
      gl.textContent = right === n ? `All ${n}!` : `${right} of ${n}`; gl.className = 'grade ' + (right === n ? 'g-perfect' : 'g-sum') + ' pop-in';
    }, 500);
  },
  frame(now) {
    const beat = this.beat(now), m = this.meter, bar = Math.floor(beat / m);
    this.judge.grace = Mic.state === 'on' ? 190 : 0;
    this.judge.tick(now);
    this.runCues(beat);
    if (!this.active) return;
    Mic.setExpected(this.judge.expected(now));
    const sp = beat >= 0 ? this.plan.spec(Math.max(0, bar)) : null;
    // show phrases when their time comes
    if (this.view === 'page') {
      if (!this.plan.def.script) {
        const due = this.plan.phrases.filter(r => r.show <= beat + 0.12).pop();
        if (due && due !== this.shown) { this.cast(due); this.shown = due; this.showPage(due); }
      }
      const box = $('#staffBox');
      if (box && this.rendered) {
        const at = this.lastAt = beat - this.rendered.rec.start;
        Staff.head(box, this.rendered.r, at);
        if (this.rendered.script) this.rowLight(this.rendered.r, at);
      }
    } else {
      this.lastBeat = beat;
      const due = this.plan.phrases.filter(r => r.show <= beat + 0.05 && !r.seen);
      if (bar !== this.lastScrollBar || due.length) {
        due.forEach(r => { this.cast(r); r.seen = true; });
        this.lastScrollBar = bar; this.scrollRender(beat);
      }
      this.scrollMove(beat);
    }
    const spl = $('#spell'); if (spl) spl.classList.toggle('casting', !!(sp && sp.mode === 'listen'));
    this.beatbar(beat, sp);
    this.plan.phrases.forEach(rec => {
      if (!this.active || this.doneRecs.has(rec)) return;
      const last = rec.evs[rec.evs.length - 1];
      if (rec.evs.every(e => e.grade) || (last && now > last.t + this.judge.win.good + this.judge.grace + 50)) this.finish(rec);
    });
    if (!this.active) return;
    // new bars, one at a time so that none is skipped after a slow moment
    while (beat >= 0 && this.lastBar < bar && this.active) {
      const b = ++this.lastBar, s = this.plan.spec(b); if (!s) break;
      if (s.mode === 'band' && (s.answerStart || s.intro && b === 0) && this.cfg.onBandStart) this.cfg.onBandStart(s, b);
      if (b === this.plan.repriseBar) { Band.level(3); if (this.cfg.onReprise) this.cfg.onReprise(); }
      if (this.cfg.onBar) this.cfg.onBar(s, b);
    }
    // the fixed list is over
    if (this.active && this.plan.endBar && beat >= this.plan.endBar * m + 0.5) {
      const stats = this.judge.stats(), end = this.cfg.onEnd; this.stop(); if (end) end(stats);
    }
  },
  /* waiting practice: no clock and no band. The note to play is marked, and the music moves when it is played */
  waitFrame(now) {
    this.runCues(Infinity);
    if (!this.active || now < this.restUntil) return;
    const rec = this.plan.phrases[this.wi];
    if (!rec) {
      if (this.plan.def.script) { const stats = this.judge.stats(), end = this.cfg.onEnd; this.stop(); if (end) end(stats); }
      else this.plan.ensure(this.plan.next);
      return;
    }
    if (rec !== this.shown && !this.plan.def.script) { this.cast(rec); this.shown = rec; this.showPage(rec); if (!this.active) return; }
    this.shown = rec;
    const e = rec.evs.find(x => !x.grade), box = $('#staffBox');
    if (!e) { this.finish(rec); this.wi++; this.restUntil = now + 900; Mic.setExpected(null); return; }
    Mic.setExpected(e.midis);
    this.waitBeat = e.beat;
    const sp = this.plan.bars[Math.floor(e.beat / this.meter)];
    this.beatbar(e.beat, sp);
    if (box && this.rendered) {
      box.classList.add('waits');
      this.lastAt = e.beat - this.rendered.rec.start;
      Staff.head(box, this.rendered.r, e.beat - this.rendered.rec.start);
      if (this.rendered.script) this.rowLight(this.rendered.r, e.beat - this.rendered.rec.start);
      box.querySelectorAll('.note.ev' + e.id).forEach(el => el.classList.add('now'));
    }
    if (this.cfg.showKey && this.hinted !== e.id) {
      this.hinted = e.id;
      $$('#keysBox [data-m]').forEach(k => k.classList.toggle('hint', e.midis.indexOf(+k.dataset.m) >= 0));
    }
  },
  /* why nothing was heard, in plain words */
  problem(s) {
    if (s.hits > 0 || s.g.wrong > 0 || this.usedKeys) return '';
    if (typeof Midi !== 'undefined' && Midi.state === 'on') return '';
    if (Store.d.input === 'keys' && Mic.state !== 'on') return 'I heard no notes. When the PLAY lights start, tap the keys on the screen.';
    if (Store.d.input === 'midi' && Mic.state !== 'on') return 'No notes came from your piano. Check that it is on and connected, or tap the keys on the screen.';
    if (Mic.state !== 'on') return 'The mic is off, so I could not hear you. Tap the mic button at the top, or use the on-screen keys.';
    if (Mic.heard.loud < 3) return 'I could not hear the piano. Bring me a little closer to it, or open Practice, then Microphone and timing.';
    if (Mic.heard.pitched < 3) return 'I heard sounds, but no clear piano notes. Is there music or talking nearby? There is a test in Practice, under Microphone and timing.';
    return '';
  },
  stop() {
    if (this.active) {   // the line that was cut off counts as well, so that every page of the game says the same numbers
      this.mark(); if (!this.cfg.showKey && !this.cfg.lesson) this.plan.phrases.forEach(r => { if (r.evs && r.evs.some(e => e.grade)) Skill.phrase(r); });
      Store.save();
    }
    this.active = false; cancelAnimationFrame(this.raf); Mic.onNote = null; Mic.onChord = null; Mic.due = null; Mic.setExpected(null);
    if (typeof Midi !== 'undefined') { Midi.onNote = null; Midi.onChange = null; }
    Band.stop(); this.stripOld = this.strip || this.stripOld; this.strip = null; this._litBar = null;
  },
  abort(msg) { if (!this.active) return; const cb = this.cfg && this.cfg.onAbort; this.stop(); if (cb) cb(msg); }
};
/* a turned device: the browser may still be moving things around, so look twice */
if (typeof addEventListener === 'function') addEventListener('resize', () => { clearTimeout(Play.turnT); clearTimeout(Play.turnT2); Play.turnT = setTimeout(() => Play.turned(), 90); Play.turnT2 = setTimeout(() => Play.turned(), 450); });
/* the key of a battle: dials { level } from the reading ladder, or an old tier number */
function pickKey(dial, song) {
  const mode = song.mode === 'minor' ? 'minor' : 'major';
  const keys = typeof dial === 'object' ? Composer.keysFor(dial.level, mode) : Composer.TIER[Math.max(1, Math.min(6, dial))].keys.filter(k => (KEYS[k].mode === 'minor') === (mode === 'minor'));
  const pool = keys.length ? keys : [mode === 'minor' ? 'Am' : 'C'];
  return pool[Math.floor(Math.random() * pool.length)];
}
function spellHead() { return '<div class="spell-head"><span class="grade" id="grade"></span><span class="beatbar" id="beatbar"><span class="bb-label" id="bbLabel"></span><span class="pips"><i></i><i></i><i></i><i></i></span></span><span class="combo" id="combo"></span></div>'; }
