/* ==== GAME: screens, worlds, battles, practice ==== */
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DEV = /[?&]dev\b/.test(location.search);   // ?dev opens every world and stage (for testing)

/* ---- saved progress (never throws) ----
   Each bard has a save of their own (Jayden keeps the original key); mic and timing settings belong to the device. */
const HEROES = {
  jayden: { key: 'pianoQuest.v1', name: 'Jayden', hero: 'boy', tempo: 1, names: false },
  jasmine: { key: 'pianoQuest.v1.jasmine', name: 'Jasmine', hero: 'girl', tempo: 0.8, names: true }
};
const DEVICE_KEYS = ['keys', 'sens', 'lat', 'gateCal'];
const Store = {
  ok: true, key: 'pianoQuest.v1', who: 'jayden', d: {},
  fresh(who) {
    const h = HEROES[who];
    return { v: 2, level: 1, xp: 0, name: h.name, hero: h.hero, tempo: h.tempo, names: h.names, keys: 'auto', sens: 3, lat: 90, gateCal: null,
      seenIntro: false, at: { w: WORLDS[0].id, n: 0 }, worlds: {}, chapters: {}, arcade: { high: 0, best: {} } };
  },
  read(key) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { this.ok = false; return null; } },
  device() {
    let dev = this.read('pianoQuest.device');
    if (!dev) { const old = this.read(HEROES.jayden.key) || {}; dev = {}; DEVICE_KEYS.forEach(k => { if (old[k] !== undefined) dev[k] = old[k]; }); }
    return dev;
  },
  /* the first version kept one list of beaten enemies: they become the first world's */
  migrate(raw, who) {
    if (!raw) return null;
    if (raw.v >= 2) return raw;
    const d = this.fresh(who);
    ['level', 'xp', 'name', 'tempo', 'names', 'seenIntro', 'keys', 'sens', 'lat', 'gateCal'].forEach(k => { if (raw[k] !== undefined) d[k] = raw[k]; });
    const w = WORLDS[0], wd = { beaten: {}, stars: {} };
    w.nodes.forEach(n => { if (raw.beaten && raw.beaten[n.id]) { wd.beaten[n.id] = true; wd.stars[n.id] = 1; } });
    d.worlds[w.id] = wd;
    return d;
  },
  load(who) {
    who = HEROES[who] ? who : 'jayden';
    this.who = who; this.key = HEROES[who].key;
    this.d = Object.assign(this.fresh(who), this.migrate(this.read(this.key), who) || {}, this.device());
    this.d.hero = HEROES[who].hero;
    if (!this.d.at || !this.d.at.w) this.d.at = { w: WORLDS[0].id, n: 0 };
    try { localStorage.setItem('pianoQuest.who', who); } catch (e) {}
  },
  peek(who) { return Object.assign(this.fresh(who), this.migrate(this.read(HEROES[who].key), who) || {}); },
  wd(id, d) { d = d || this.d; if (!d.worlds[id]) d.worlds[id] = { beaten: {}, stars: {} }; return d.worlds[id]; },
  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.d));
      const dev = {}; DEVICE_KEYS.forEach(k => { dev[k] = this.d[k]; });
      localStorage.setItem('pianoQuest.device', JSON.stringify(dev));
    } catch (e) { if (this.ok) { this.ok = false; UI.toast('Progress cannot be saved in this browser (private mode?), but you can keep playing.'); } }
  },
  resetProgress() { const f = this.fresh(this.who); Object.assign(this.d, { level: 1, xp: 0, seenIntro: false, at: f.at, worlds: {}, chapters: {}, arcade: f.arcade }); this.save(); }
};
const heroBattleId = () => Store.d.hero === 'girl' ? 'hero2_battle' : 'hero_battle';
const heroMapId = () => Store.d.hero === 'girl' ? 'hero2_map' : 'hero_map';
const Hero = { maxHp: () => 40 + Store.d.level * 6, atk: () => 5 + Store.d.level * 1.5, xpNext: () => 20 + Store.d.level * 15 };

/* ---- progress rules ---- */
const Prog = {
  worldOpen(w) { const i = WORLDS.indexOf(w); return DEV || i === 0 || Prog.worldDone(WORLDS[i - 1]); },
  worldDone(w) { const n = w.nodes.find(x => x.boss); return !!(n && Store.wd(w.id).beaten[n.id]); },
  nodeOpen(w, i) { return DEV || (Prog.worldOpen(w) && (i === 0 || !!Store.wd(w.id).beaten[w.nodes[i - 1].id])); },
  stars(w) { const s = Store.wd(w.id).stars; return w.nodes.reduce((a, n) => a + (s[n.id] || 0), 0); },
  /* the highest stage and tier reached (for the Practice Room) */
  reached() {
    let st = 1, ti = 1;
    WORLDS.forEach(w => w.nodes.forEach((n, i) => { if (Prog.nodeOpen(w, i)) { st = Math.max(st, n.stage); ti = Math.max(ti, n.tier); } }));
    return { stage: DEV ? 5 : st, tier: DEV ? 6 : ti };
  }
};

/* ---- art slots: <div class="slot" data-spr="id" data-enemy="id"> get a pixel sprite, or the SVG drawing if there is none ---- */
function heroSlot(cls, id) { return `<div class="slot ${cls || ''}" data-spr="${id || heroBattleId()}"></div>`; }
function enemySpr(e) { return Assets.has(e.spr) ? e.spr : (e.fallback || e.spr); }
function monSlot(enemyId, cls) { return `<div class="slot ${cls || ''}" data-enemy="${enemyId}"></div>`; }
function fillSlots(root) {
  $$('.slot', root).forEach(el => {
    const e = el.dataset.enemy ? ENEMIES[el.dataset.enemy] : null;
    const id = e ? enemySpr(e) : el.dataset.spr;
    const fb = e ? Art.monster(e.kind, e.c1, e.c2) : Art.hero();
    const opts = { anim: el.dataset.anim };
    if (el.closest('.battle')) opts.scale = () => Battle.pxScale || 8;
    el._spr = mountSprite(el, id, fb, opts);
    // a new enemy whose pixel art is not drawn yet: an old sprite in new colours
    el.style.filter = e && !Assets.has(e.spr) && e.filter ? e.filter : '';
  });
}

/* ---- UI helpers ---- */
const Wake = { req() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} } };
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { Wake.req(); try { if (Snd.ctx && Snd.ctx.state !== 'running') Snd.ctx.resume(); } catch (e) {} }
  else if (Play.active) Play.abort('The game was paused because the app went to the background.');
});
const UI = {
  screen: '',
  toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('show'), ms || 4500); },
  show(html, name) { $('#app').innerHTML = html; UI.screen = name; fillSlots($('#app')); UI.micChanged(); },
  micChip() { return '<button class="micchip" type="button"><span class="dot"></span><span class="mt"></span><span class="meter"><i></i><i></i><i></i></span></button>'; },
  micChanged() {
    $$('.micchip').forEach(c => {
      c.classList.toggle('on', Mic.state === 'on'); c.classList.toggle('err', Mic.state === 'err');
      c.querySelector('.mt').textContent = Mic.label();
      c.onclick = () => { if (Mic.state === 'on') { if (UI.screen !== 'battle') Mic.stop(); } else Mic.start(); };
    });
    if (UI.screen === 'practice') Practice.micInfo();
    if (Play.active) Play.keysVisible();
  },
  overlay(html, cls) { const o = $('#ov'); o.className = 'ov show ' + (cls || ''); o.innerHTML = '<div class="win dlg">' + html + '</div>'; fillSlots(o); return o; },
  closeOverlay() { const o = $('#ov'); o.className = 'ov'; o.innerHTML = ''; },
  bar(cls, v, max) { return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, 100 * v / max))}%"></i></div>`; },
  starsHtml(n, of) { let s = ''; for (let i = 0; i < (of || 3); i++) s += `<i class="st${i < n ? ' on' : ''}">★</i>`; return `<span class="stars">${s}</span>`; }
};
setInterval(() => {
  const v = Math.min(1, Math.sqrt(Mic.level || 0) * 3.2);
  $$('.micchip .meter i').forEach((b, i) => { b.style.transform = 'scaleY(' + Math.max(0.15, Math.min(1, v * (0.6 + i * 0.15))).toFixed(2) + ')'; });
  if (UI.screen === 'practice') Practice.paintLive();
}, 60);

/* ---- on-screen keyboard (when the mic cannot be used) ---- */
const Keys = {
  html(lo, hi) {
    let w = '', b = '', n = 0; const black = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
    for (let m = lo; m <= hi; m++) if (!black[m % 12]) n++;
    let i = 0;
    for (let m = lo; m <= hi; m++) {
      if (black[m % 12]) b += `<button class="kb" data-m="${m}" style="left:${(i / n) * 100 - 3 * 14 / n}%;width:${6 * 14 / n}%"></button>`;
      else { w += `<button class="kw" data-m="${m}" style="left:${(i / n) * 100}%;width:${100 / n}%">${m % 12 === 0 ? 'C' + (Math.floor(m / 12) - 1) : ''}</button>`; i++; }
    }
    return `<div class="keys">${w}${b}</div>`;
  },
  bind(root, cb) {
    $$('.kw,.kb', root).forEach(k => k.addEventListener('pointerdown', e => {
      e.preventDefault(); k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 160);
      cb(+k.dataset.m, performance.now());
    }));
  },
  range(clef) {
    const narrow = innerWidth < 600;
    if (clef === 'bass') return [43, 64];
    if (clef === 'grand') return narrow ? [48, 76] : [43, 84];
    return narrow ? [59, 79] : [57, 84];
  }
};
function keysWanted() { return Store.d.keys === 'always' || (Store.d.keys === 'auto' && Mic.state !== 'on'); }

/* ---- Play: runs a gap-ladder plan on the band's clock, shows the staff, judges the notes ----
   cfg: { def: {stage, tier, bars, density, style, band, breakEvery}, song, key, bpm, names,
          onJudge(e, grade), onPhraseDone(rec, stats), onBandStart(spec), onFail(msg), onAbort(msg) } */
const Play = {
  active: false,
  start(cfg) {
    this.stop();
    const c = Snd.safe(x => x);
    if (!c) { cfg.onFail && cfg.onFail('Sound could not start, so the song cannot play. Tap the screen and try again.'); return false; }
    if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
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
    Mic.setExpected(this.judge.expected(now));
    const sp = beat >= 0 ? this.plan.spec(Math.max(0, bar)) : null;
    // show phrases when their time comes
    if (this.view === 'page') {
      const due = this.plan.phrases.filter(r => r.show <= beat + 0.12).pop();
      if (due && due !== this.shown) { this.shown = due; this.showPage(due); }
      if (this.rendered) Staff.head($('#staffBox'), this.rendered.r, beat - this.rendered.rec.start);
    } else {
      if (bar !== this.lastScrollBar || this.plan.phrases.some(r => r.show <= beat + 0.05 && !r.seen)) {
        this.plan.phrases.forEach(r => { if (r.show <= beat + 0.05) r.seen = true; });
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

/* ---- Character select ---- */
const Select = {
  open() {
    const card = who => {
      const p = Store.peek(who), started = p.level > 1 || Object.keys(p.worlds || {}).some(k => Object.keys(p.worlds[k].beaten || {}).length);
      const id = HEROES[who].hero === 'girl' ? 'hero2_battle' : 'hero_battle';
      const freed = WORLDS.filter(w => { const n = w.nodes.find(x => x.boss); return p.worlds[w.id] && p.worlds[w.id].beaten[n.id]; }).length;
      return `<button class="hero-card win" data-who="${who}">${heroSlot('hero-art', id)}<span class="hc-name">${esc(p.name)}</span>
        <span class="hc-info">${started ? `Level ${p.level} · ${freed} of ${WORLDS.length} Great Songs` : 'New quest'}</span></button>`;
    };
    UI.show(`<div class="screen select-screen"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="select-main"><div class="logo small"><span class="l1">Piano</span><span class="l2">Quest</span></div><h2>Who is playing?</h2>
      <div class="hero-cards">${card('jayden')}${card('jasmine')}</div><p class="hint">Each bard has their own quest and progress.</p></div></div>`, 'select');
    $$('.hero-card').forEach(b => b.onclick = () => {
      Snd.fx('tap'); const sp = $('.slot', b)._spr; if (sp) sp.play('cast'); b.classList.add('chosen');
      setTimeout(() => { Store.load(b.dataset.who); Title.open(); }, 450);
    });
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  }
};

/* ---- Title ---- */
const Title = {
  open() {
    const cont = Store.d.level > 1 || Object.keys(Store.d.worlds).length > 0;
    UI.show(`<div class="screen title-screen"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="title-main"><div class="logo"><span class="l1">Piano</span><span class="l2">Quest</span></div><div class="sub">The Stolen Songs</div>
        <div class="title-art">${heroSlot()}</div>
        <div class="menu">
          <button class="btn big gold" id="tStart">${cont ? 'Continue the quest' : 'Start the quest'}</button>
          <button class="btn${Arcade.unlocked() ? '' : ' locked'}" id="tArcade">Arcade${Arcade.unlocked() ? (Store.d.arcade && Store.d.arcade.high ? ` · best ${Store.d.arcade.high.toLocaleString()}` : '') : ' (free Melody Meadow to open)'}</button>
          <button class="btn" id="tPractice">Practice Room and mic check</button>
          <button class="btn ghost" id="tSettings">Settings</button>
          <button class="btn ghost small" id="tSwitch">Switch bard (playing as ${esc(Store.d.name)})</button>
        </div><p class="hint">Put the iPad or iPhone on the piano stand. No sound on iPhone? Turn off silent mode.</p></div></div>`, 'title');
    $('#tStart').onclick = () => { Snd.fx('tap'); if (!Store.d.seenIntro) Story.open(); else Worlds.open(); };
    $('#tPractice').onclick = () => { Snd.fx('tap'); Practice.open(); };
    $('#tArcade').onclick = () => { Snd.fx('tap'); Arcade.open(); };
    $('#tSettings').onclick = () => Settings.open();
    $('#tSwitch').onclick = () => { Snd.fx('tap'); Select.open(); };
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  }
};

/* ---- Story (the opening) ---- */
const Story = {
  pages: () => [
    { t: 'The land of Melodia', p: 'Long ago, every bird, river and village in Melodia sang all day long, held together by the Great Songs.' },
    { t: 'The Noise King', p: 'Then the Noise King came. He stole the Great Songs and turned each land\'s guardian into a creature of noise. Now there is only buzzing, clanking and static.' },
    { t: 'A young bard', p: `Only one bard can bring the music back: ${esc(Store.d.name)}! Read the notes on the staff and play them on your piano, in time with the band. Your music turns into magic.` },
    { t: 'How to fight', p: 'Watch the four lights above the staff. Blue means read, gold counts you in, green means play. Play each note right on its beat. Right notes on time hit hardest!' }
  ],
  open(i) {
    i = i || 0; const pg = Story.pages(), p = pg[i];
    UI.show(`<div class="screen story bg-meadow"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="story-box win"><h2>${p.t}</h2><p>${p.p}</p>
      <div class="row-end"><span class="dots">${pg.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span><button class="btn gold" id="sNext">${i < pg.length - 1 ? 'Next' : 'Begin!'}</button></div></div>
      <div class="story-art">${i === 1 ? monSlot('king') : heroSlot()}</div></div>`, 'story');
    $('#sNext').onclick = () => { Snd.fx('tap'); if (i < pg.length - 1) Story.open(i + 1); else { Store.d.seenIntro = true; Store.save(); Worlds.open(); } };
  }
};

/* ---- World select ---- */
const Worlds = {
  open() {
    if (WORLDS.filter(w => Prog.worldOpen(w)).length <= 1 && !DEV) { MapScreen.open(WORLDS[0].id); return; }
    const cards = WORLDS.map(w => {
      const open = Prog.worldOpen(w), done = Prog.worldDone(w), st = Prog.stars(w);
      return `<button class="world-card win${open ? '' : ' locked'}${done ? ' done' : ''}" data-w="${w.id}" style="--wc:${w.color}">
        <span class="wc-name">${w.name}</span><span class="wc-genre">${w.genre}</span><span class="wc-lesson">${w.lesson}</span>
        <span class="wc-prog">${open ? `${st} of ${w.nodes.length * 3} stars${done ? ' · song freed' : ''}` : 'Free the world before this one'}</span></button>`;
    }).join('');
    UI.show(`<div class="screen worlds-screen"><div class="topbar"><button class="btn small ghost" id="wBack">Title</button><span class="area-name">The lands of Melodia</span>${UI.micChip()}</div>
      <div class="world-list">${cards}</div></div>`, 'worlds');
    $('#wBack').onclick = () => Title.open();
    $$('.world-card').forEach(b => b.onclick = () => {
      const w = worldById(b.dataset.w);
      if (!Prog.worldOpen(w)) { UI.toast('Free the world before this one first.'); Snd.fx('miss'); return; }
      Snd.fx('tap'); MapScreen.open(w.id);
    });
  }
};

/* ---- Map of one world ---- */
const MapScreen = {
  open(wid) {
    const w = worldById(wid || Store.d.at.w); this.w = w;
    const sc = SCENES[w.id];
    if (sc && sc.arrive && !Scene.seen(w.id, 'arrive')) { Scene.mark(w.id, 'arrive'); Scene.play(sc.arrive, { w }, () => MapScreen.open(w.id)); return; }
    const d = Store.d, wd = Store.wd(w.id), path = w.nodes.map(n => `${n.x},${n.y}`).join(' ');
    const atN = d.at.w === w.id ? Math.min(d.at.n || 0, w.nodes.length - 1) : 0, at = w.nodes[atN];
    let nodes = '';
    w.nodes.forEach((n, i) => {
      const st = wd.beaten[n.id] ? 'done' : Prog.nodeOpen(w, i) ? 'open' : 'locked';
      const stars = wd.stars[n.id] || 0;
      nodes += `<g class="node ${st}${n.boss ? ' boss' : ''}" data-i="${i}" transform="translate(${n.x} ${n.y})"><circle class="hit" r="44"/><circle r="${n.boss ? 30 : 22}"/>${st === 'done' ? `<text y="7" text-anchor="middle" class="nstars">${'★'.repeat(stars)}</text>` : st === 'locked' ? '<rect x="-6" y="-3" width="12" height="9" rx="2" class="lock"/><path d="M-4 -3 v-3 a4 4 0 0 1 8 0 v3" class="lockarc"/>' : `<text y="6" text-anchor="middle">${n.boss ? '♛' : '!'}</text>`}</g>`;
    });
    const mapImg = Assets.img(w.map);
    const labels = w.areas.map((a, i) => { const ns = w.nodes.filter(n => n.area === i && !n.boss); const x = ns.reduce((s, n) => s + n.x, 0) / Math.max(1, ns.length); return `<text x="${x}" y="590" class="area-label" text-anchor="middle">${a.name}</text>`; }).join('');
    UI.show(`<div class="screen map-screen">
      <div class="topbar"><button class="btn small ghost" id="mBack">${WORLDS.length > 1 && (DEV || WORLDS.filter(x => Prog.worldOpen(x)).length > 1) ? 'Worlds' : 'Title'}</button>
        <div class="stats win"><b>${esc(d.name)}</b> Lv ${d.level} ${UI.bar('xp', d.xp, Hero.xpNext())}<span class="wstars">★ ${Prog.stars(w)}/${w.nodes.length * 3}</span></div>${UI.micChip()}</div>
      <div class="map-wrap" id="mapWrap"><div class="map-inner" id="mapInner"><svg class="map" viewBox="0 0 1000 600" preserveAspectRatio="none">
        <defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f77"/><stop offset="1" stop-color="${w.color}"/></linearGradient></defs>
        <rect width="1000" height="600" fill="url(#gSky)"/>
        ${mapImg ? `<image href="${mapImg}" x="0" y="0" width="1000" height="600" preserveAspectRatio="none" class="pximg"/>` : `<polyline points="${path}" class="road"/>`}
        ${nodes}${mapImg && w.id === 'meadow' ? '' : labels}
      </svg><div class="token" id="token" style="left:${at.x / 10}%;top:${at.y / 6}%"></div></div></div>
      <div class="map-foot"><span class="hint">${w.name} · ${w.genre}: ${w.lesson}. Tap the glowing circle to travel and fight.</span><button class="btn small" id="mPractice">Practice Room</button><button class="btn small ghost" id="mSettings">Settings</button></div>
    </div>`, 'map');
    $('#mBack').onclick = () => (WORLDS.filter(x => Prog.worldOpen(x)).length > 1 || DEV ? Worlds : Title).open();
    $('#mPractice').onclick = () => Practice.open();
    $('#mSettings').onclick = () => Settings.open();
    $$('.node').forEach(g => g.addEventListener('click', () => MapScreen.pick(+g.dataset.i)));
    this.tokS = mountSprite($('#token'), heroMapId(), '<svg viewBox="-20 -26 40 46" class="tok-svg"><circle r="15" fill="#f4c9a3" stroke="#fff" stroke-width="3"/><path d="M-15 -4 L0 -22 L16 -4 Z" fill="#c0392b"/></svg>', { maxScale: 4 });
    this.fit(true); window.onresize = () => { if (UI.screen === 'map') this.fit(false); };
    // the world's own song on the map, played gently by the band
    const song = BAND_SONGS[w.songs.battle];
    if (song && !(Band.playing && Band.mapOf === w.id)) { Band.start({ song, key: 'C', bpm: 96 }); Band.mapOf = w.id; }
  },
  fit(scroll) {
    const wr = $('#mapWrap'), inner = $('#mapInner'); if (!wr || !inner) return;
    const W = wr.clientWidth, H = wr.clientHeight, R = 1000 / 600;
    let h = H; if (W < h * R) h = W < 700 ? Math.min(H, 640) : W / R;
    inner.style.height = h + 'px'; inner.style.width = h * R + 'px';
    if (scroll) { const n = this.w.nodes[Store.d.at.w === this.w.id ? Math.min(Store.d.at.n || 0, this.w.nodes.length - 1) : 0]; wr.scrollLeft = Math.max(0, n.x / 1000 * h * R - W / 2); }
  },
  pick(i) {
    const w = this.w, n = w.nodes[i], e = ENEMIES[n.enemy];
    if (!Prog.nodeOpen(w, i)) { UI.toast(n.boss ? 'Beat every enemy in this land first.' : 'Beat the enemy before this one first.'); Snd.fx('miss'); return; }
    Snd.fx('tap');
    const wd = Store.wd(w.id), bpm = Math.round(n.bpm * (Store.d.tempo || 1));
    const o = UI.overlay(`<div class="pick">${monSlot(n.enemy, 'pick-art')}<div><h3>${e.name}</h3><p class="muted">${w.areas[n.area].name}${wd.beaten[n.id] ? ' · ' + UI.starsHtml(wd.stars[n.id] || 0) : ''}</p>
      <p>${STAGES[n.stage].name}: ${Composer.TIER[n.tier].name}, ${n.bars === 1 ? '1-bar' : n.bars + '-bar'} spells at ${bpm} beats per minute.</p>
      <div class="row-end"><button class="btn ghost" id="pNo">Not yet</button><button class="btn gold" id="pGo">Travel and fight</button></div></div></div>`);
    $('#pNo', o).onclick = () => UI.closeOverlay();
    $('#pGo', o).onclick = () => {
      UI.closeOverlay(); Snd.ensure();
      const tok = $('#token'), from = w.nodes[Store.d.at.w === w.id ? Store.d.at.n || 0 : 0]; Store.d.at = { w: w.id, n: i }; Store.save();
      if (tok) {
        tok.style.transition = 'left .9s ease-in-out, top .9s ease-in-out'; tok.style.left = n.x / 10 + '%'; tok.style.top = n.y / 6 + '%';
        if (this.tokS) { const dx = n.x - from.x, dy = n.y - from.y; this.tokS.play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'walk_right' : 'walk_left') : (dy > 0 ? 'walk_down' : 'walk_up')); setTimeout(() => this.tokS && this.tokS.play('idle'), 950); }
      }
      Snd.fx('step'); setTimeout(() => Snd.fx('step'), 300); setTimeout(() => Snd.fx('step'), 600);
      setTimeout(() => Battle.start(w.id, i), 1000);
    };
  }
};

/* ---- Battle ---- */
const Battle = {
  active: false,
  start(wid, i, keep, arc) {
    const w = worldById(wid), n = arc ? arc.node : w.nodes[i], e = ENEMIES[n.enemy];
    this.w = w; this.i = i; this.n = n; this.e = e; this.active = true; this.ending = false; this.arc = arc || null;
    const tok = this.tok = (this.tok || 0) + 1;
    this.later = (fn, ms) => setTimeout(() => { if (this.tok === tok && this.active) fn(); }, ms);
    clearTimeout(this.atkT);
    const song = BAND_SONGS[n.boss ? w.songs.boss : w.songs.battle];
    this.song = song; this.bpm = arc ? arc.bpm : Math.round(n.bpm * (Store.d.tempo || 1));
    if (!keep || !this.key) this.key = pickKey(n.tier, song);
    if (!keep) {
      // how many notes a phrase here really has: write a few and count
      let sum = 0; for (let k = 0; k < 6; k++) sum += Composer.compose({ tier: n.tier, key: this.key, bars: n.bars, chords: song.solo[n.bars][k % song.solo[n.bars].length], density: n.density, style: w.style, tries: 20 }).events.length;
      const notesPerPhrase = sum / 6;
      // how many phrases a battle lasts with good play (bosses longer; the non-stop stages need more)
      const P = n.stage >= 4 ? { 1: [10, 18], 2: [7, 14], 4: [4, 8] } : { 1: [5, 8], 2: [4, 7], 4: [3, 5] };
      const phrases = arc ? arc.phrases : P[n.bars][n.boss ? 1 : 0];
      this.maxHp = Math.round(notesPerPhrase * phrases * Hero.atk() * 1.05 * n.hp);
      this.hp = this.maxHp; this.pMax = Hero.maxHp(); this.php = this.pMax;
      this.atk = n.atk * (1 + worldIndex(w.id) * 0.25) + (Store.d.level - 1) * 1.1;
      this.all = [];
    }
    this.combo = 0; this.enraged = this.enraged && keep;
    Wake.req();
    UI.show(`<div class="screen battle bg-${w.areas[n.area].bg} bg-${w.areas[n.area].fb || ''}">
      <div class="topbar"><button class="btn small ghost" id="bRun">${arc ? 'End run' : 'Run away'}</button><span class="area-name">${arc ? `Arcade · Wave ${arc.wave} · ${w.name}` : w.areas[n.area].name}</span>${UI.micChip()}</div>
      <div class="arena">
        <div class="fighter hero-side"><div class="nameplate win"><b>${esc(Store.d.name)}</b> Lv ${Store.d.level}${arc ? `<div class="hearts" id="hearts">${Arcade.heartsHtml()}</div><small id="score">${Arcade.run.score.toLocaleString()} points</small>` : `<div id="pHp">${UI.bar('hp', this.php, this.pMax)}</div><small id="pHpTxt">${this.php} / ${this.pMax}</small>`}</div>${heroSlot('spr" id="heroSpr')}</div>
        <div class="fx-layer" id="fx"></div>
        <div class="fighter enemy-side"><div class="nameplate win"><b>${e.name}</b><div id="eHp">${UI.bar('hp enemy', this.hp, this.maxHp)}</div></div>${monSlot(n.enemy, 'spr" id="monSpr')}</div>
      </div>
      <div class="msg win" id="bMsg"></div>
      <div class="spell win" id="spell">${spellHead()}<div class="staff-box" id="staffBox"></div></div>
      <div class="keys-box" id="keysBox"></div>
    </div>`, 'battle');
    $('#bRun').onclick = () => { if (arc) { if (confirm('End this Arcade run? Your score so far still counts.')) Arcade.over(); } else if (confirm('Run away from this battle?')) Battle.leave(); };
    this.heroS = $('#heroSpr')._spr; this.monS = $('#monSpr')._spr;
    if (n.boss) $('.battle').classList.add('boss-fight');
    this.sizePx(); requestAnimationFrame(() => this.sizePx()); setTimeout(() => this.sizePx(), 300); window.onresize = () => { if (UI.screen === 'battle') this.sizePx(); };
    const ar = w.areas[n.area], bgOwn = Assets.img('bg_' + ar.bg), bg = bgOwn || (ar.fb && Assets.img('bg_' + ar.fb));
    if (bg) { const sc = $('.battle'); sc.classList.add('has-bg'); sc.style.setProperty('--bg', `url("${bg}")`); sc.style.setProperty('--bgf', bgOwn ? 'none' : (ar.filter || 'none')); }
    const intro = keep ? 'The song plays on. Get ready!' : arc ? `Wave ${arc.wave}: ${e.name}${n.boss ? ', a guardian!' : '!'} ${this.bpm} beats per minute.` : n.boss ? `${e.name} blocks the way, twisted by noise!` : `${e.name} blocks the path!`;
    this.say(intro + (Mic.state !== 'on' && Store.d.keys !== 'always' ? ' Tip: tap the mic button at the top so I can hear your piano.' : ''));
    const ok = Play.start({
      def: { stage: n.stage, tier: n.tier, bars: n.bars, density: n.density, style: w.style },
      song, key: this.key, bpm: this.bpm, names: Store.d.names,
      onJudge: (ev, g) => this.onNote(ev, g),
      onShow: rec => this.onShow(rec),
      onPhraseDone: (rec, s) => this.afterPhrase(rec, s),
      onBandStart: sp => this.enemyTurn(sp),
      onFail: msg => this.say(msg),
      onAbort: msg => this.pause(msg)
    });
    if (!ok) return;
    Play.keysVisible();
  },
  sizePx() {
    const a = $('.arena'); if (!a) return;
    const r = a.getBoundingClientRect();
    this.pxScale = Math.max(1, Math.round(Math.max(r.width / 256, r.height / 144)));
    // the shared scale follows the bard; a big guardian fits its own box (it may draw one step smaller)
    const box = $('#heroSpr') && $('#heroSpr').getBoundingClientRect(), tall = this.heroS ? this.heroS.sp.frame_h : 0;
    if (box && box.height && tall) this.pxScale = Math.max(1, Math.min(this.pxScale, Math.floor(Math.min(box.height, box.width * 1.35) / tall)));
    // a big guardian draws at the largest scale its own box allows; keep the bard a bit smaller than it
    const mb = $('#monSpr') && $('#monSpr').getBoundingClientRect(), ms = this.monS && this.monS.sp;
    if (mb && mb.height && ms && ms.frame_h > 64 && tall) {
      const sb = Math.max(1, Math.floor(Math.min(mb.height / ms.frame_h, mb.width * 1.35 / ms.frame_w)));
      this.pxScale = Math.max(1, Math.min(this.pxScale, Math.floor(0.8 * ms.frame_h * sb / tall)));
    }
    Sprite.live.forEach(sp => { sp.scale = 0; });
  },
  say(t) { const m = $('#bMsg'); if (m) m.textContent = t; },
  onShow(rec) {
    const ph = rec.ph;
    const hands = ph.clef === 'bass' ? ', left hand' : ph.clef === 'grand' ? ', both hands' : '';
    if (Play.view === 'page') this.say(`Your turn! A ${ph.events.length}-note spell in ${keyLabel(ph.key)}${hands}.`);
    else if (rec.idx === 0) this.say(`The staff keeps moving: play each note as it reaches the blue line. ${keyLabel(ph.key)}${hands}.`);
    // the bard plays along on the song's beat while the phrase runs
    if (this.heroS) this.heroS.play('cast', false, () => Play.beat(performance.now()));
  },
  onNote(ev, g) {
    this.all.push(ev);
    const mult = { perfect: 1.5, good: 1, half: 0.5 }[g];
    if (!mult) { this.combo = 0; const c = $('#combo'); if (c) c.textContent = ''; return; }
    this.combo++;
    if (this.arc) Arcade.scoreNote(g, this.combo);
    const dmg = Math.max(1, Math.round(Hero.atk() * mult * (1 + Math.min(this.combo - 1, 8) * 0.05)));
    this.hp = Math.max(0, this.hp - dmg);
    this.bolt(g, dmg);
    const c = $('#combo'); if (c) c.textContent = this.combo > 1 ? this.combo + ' combo!' + (this.arc && Arcade.mult(this.combo) > 1 ? ' x' + Arcade.mult(this.combo) : '') : '';
    if (this.hp <= 0 && !this.ending) { this.ending = true; this.later(() => this.victory(), 450); }
  },
  bolt(grade, dmg) {
    const fx = $('#fx'); if (!fx) return;
    const b = document.createElement('div'); b.className = 'bolt ' + grade;
    if (Assets.has('note_bolt')) { const sp = new Sprite('note_bolt', { anim: 'fly', maxScale: 4 }); b.classList.add('pxbolt'); b.appendChild(sp.el); } else b.textContent = '♪';
    fx.appendChild(b); setTimeout(() => b.remove(), 700);
    setTimeout(() => {
      const ms = $('#monSpr'); if (ms) { ms.classList.remove('hit'); void ms.offsetWidth; ms.classList.add('hit'); }
      if (this.monS) this.monS.play('hurt', true);
      fxBurst($('#fx'), 'fx_spell_hit', $('#monSpr'), 'burst');
      this.popup(dmg, grade, 'enemy');
      const eh = $('#eHp'); if (eh) eh.innerHTML = UI.bar('hp enemy', this.hp, this.maxHp);
    }, 380);
  },
  popup(txt, cls, side) {
    const fx = $('#fx'); if (!fx) return;
    const p = document.createElement('div'); p.className = 'pop ' + cls + ' ' + side; p.textContent = txt;
    p.style.top = (30 + Math.random() * 30) + '%'; fx.appendChild(p); setTimeout(() => p.remove(), 1200);
  },
  afterPhrase(rec, s) {
    if (!this.active) return;
    this.lastAcc = s.acc;
    const prob = Play.problem(s);
    if (prob) { this.say(prob); UI.toast(prob, 7000); return; }
    const full = s.n > 0 && s.g.perfect + s.g.good === s.n;
    if (this.arc) {
      if (full) Arcade.add(50 * s.n);
      if (s.n > 0 && s.acc < 0.5 && !this.ending) Arcade.loseHeart();
      if (this.ending) return;
    }
    if (full) {
      const bonus = Math.round(Hero.atk() * s.n * 0.3);
      this.hp = Math.max(0, this.hp - bonus); this.popup('Full combo!', 'perfect', 'enemy');
      const eh = $('#eHp'); if (eh) eh.innerHTML = UI.bar('hp enemy', this.hp, this.maxHp);
      if (this.hp <= 0 && !this.ending) { this.ending = true; this.later(() => this.victory(), 450); return; }
    }
    if (Play.view === 'page') this.say(full ? `Full combo! ${s.n} of ${s.n} notes.` : `${Math.round(s.hits)} of ${s.n} notes.`);
    if (this.heroS && Play.view === 'page') this.heroS.play('idle');
    if (this.n.boss && !this.enraged && this.hp < this.maxHp / 2) { this.enraged = true; this.say(`${this.e.name} gets LOUDER!`); }
  },
  /* the band takes the song: the enemy attacks */
  enemyTurn(sp) {
    if (!this.active || sp.intro || this.arc) return;
    clearTimeout(this.atkT);
    const acc = this.lastAcc === undefined ? 0.5 : this.lastAcc;
    this.atkT = this.later(() => {
      if (this.ending) return;
      const shield = Math.min(0.7, acc * 0.7);
      const dmg = Math.max(1, Math.round(this.atk * (this.enraged ? 1.25 : 1) * (1 - shield) * (0.85 + Math.random() * 0.3)));
      const ms = $('#monSpr'); if (ms) { ms.classList.remove('attack'); void ms.offsetWidth; ms.classList.add('attack'); }
      if (this.monS) this.monS.play('attack', true);
      if (Play.view === 'page') this.say(`${this.e.name} attacks!${shield >= 0.35 ? ' Your melody shield blocks some of it.' : ''}`);
      this.later(() => {
        if (this.ending) return;
        Snd.fx('hurt'); this.php = Math.max(0, this.php - dmg);
        const hs = $('#heroSpr'); if (hs) { hs.classList.remove('hit'); void hs.offsetWidth; hs.classList.add('hit'); }
        if (this.heroS) this.heroS.play('hurt', true);
        fxBurst($('#fx'), 'fx_noise_hit', $('#heroSpr'), 'slash');
        this.popup('-' + dmg, 'hurt', 'hero');
        const ph = $('#pHp'); if (ph) ph.innerHTML = UI.bar('hp', this.php, this.pMax);
        const pt = $('#pHpTxt'); if (pt) pt.textContent = this.php + ' / ' + this.pMax;
        if (this.php <= 0 && !this.ending) { this.ending = true; this.later(() => this.defeat(), 600); }
      }, 500);
    }, 60000 / this.bpm * 2);
  },
  halt() { this.active = false; clearTimeout(this.atkT); Play.stop(); },
  pause(msg) {
    if (!this.active) return;
    this.halt();
    const o = UI.overlay(`<h2>Paused</h2><p>${esc(msg || 'The battle is paused.')}</p><div class="row-end"><button class="btn ghost" id="paMap">Map</button><button class="btn gold" id="paGo">Keep fighting</button></div>`);
    $('#paMap', o).onclick = () => { UI.closeOverlay(); MapScreen.open(this.w.id); };
    if (this.arc) { $('#paMap', o).textContent = 'End run'; $('#paMap', o).onclick = () => { UI.closeOverlay(); Arcade.over(); }; }
    $('#paGo', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i, true, this.arc); };
  },
  victory() {
    if (!this.active) return;
    this.halt();
    const w = this.w, n = this.n, d = Store.d, wd = Store.wd(w.id), first = !wd.beaten[n.id];
    const ms = $('#monSpr');
    if (this.monS && (this.monS.sp.anims || this.monS.sp.animations || {}).defeat) this.monS.play('defeat', false, null, true); else if (ms) ms.classList.add('gone');
    if (this.arc) { Arcade.cleared(); return; }
    Music.play(SONGS.win);
    const st = new Judge(1).stats(this.all), stars = st.acc >= 0.9 ? 3 : st.acc >= 0.72 ? 2 : 1;
    const xp = Math.round((n.boss ? 120 : 20) * (worldIndex(w.id) + 1) * (1 + 0.25 * (n.tier - 1)) * (first ? 1 : 0.6));
    wd.beaten[n.id] = true; wd.stars[n.id] = Math.max(wd.stars[n.id] || 0, stars); d.xp += xp;
    let lv = '';
    while (d.xp >= Hero.xpNext()) { d.xp -= Hero.xpNext(); d.level++; lv = `<p class="lvup">Level up! ${esc(d.name)} is now level ${d.level}: more HP and stronger spells.</p>`; }
    Store.save();
    const tok = this.tok;
    if (lv) setTimeout(() => { if (this.tok === tok) Music.play(SONGS.levelup); }, 1600);
    setTimeout(() => {
      if (this.tok !== tok) return;
      if (n.boss) {
        const sc = SCENES[w.id] && SCENES[w.id].freed, go = () => Chapter.freed(w, stars, xp, lv);
        if (sc && first) { UI.closeOverlay(); Scene.mark(w.id, 'freed'); Scene.play(sc, { w, freed: true }, go); } else go();
        return;
      }
      const o = UI.overlay(`<h2>Victory!</h2><p>${this.e.name} stops making noise and wanders off humming.</p><p>${UI.starsHtml(stars)} ${Math.round(st.acc * 100)}% of notes right · +${xp} XP</p>${lv}<div class="row-end"><button class="btn ghost" id="vAgain">Fight again</button><button class="btn gold" id="vOk">Back to the map</button></div>`, 'victory');
      $('#vOk', o).onclick = () => { UI.closeOverlay(); MapScreen.open(w.id); };
      $('#vAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(w.id, this.i); };
    }, 1300);
  },
  defeat() {
    if (!this.active) return;
    this.halt();
    Music.play(SONGS.lose);
    const o = UI.overlay(`<h2>Too much noise!</h2><p>${esc(Store.d.name)} had to step back. No progress is lost, and HP is full again.</p><p class="muted">Tip: Settings have a slower tempo and note names to help.</p><div class="row-end"><button class="btn ghost" id="dMap">Map</button><button class="btn gold" id="dAgain">Try again</button></div>`);
    $('#dMap', o).onclick = () => { UI.closeOverlay(); MapScreen.open(this.w.id); };
    $('#dAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i); };
  },
  leave() { this.halt(); MapScreen.open(this.w.id); }
};

/* ---- Arcade: endless waves, 3 hearts, the tempo creeps up ---- */
const Arcade = {
  run: { score: 0, hearts: 3, wave: 0 },
  unlocked() { return DEV || Prog.worldDone(WORLDS[0]); },
  heartsHtml() { let h = ''; for (let i = 0; i < 3; i++) h += `<i class="${i < this.run.hearts ? 'on' : 'off'}">♥</i>`; return h; },
  mult(combo) { return Math.min(4, 1 + Math.floor(combo / 8)); },
  add(pts) { this.run.score += pts; const el = $('#score'); if (el) el.textContent = this.run.score.toLocaleString() + ' points'; },
  scoreNote(g, combo) { this.run.best = Math.max(this.run.best || 0, combo); this.add(({ perfect: 100, good: 60, half: 30 }[g] || 0) * this.mult(combo)); },
  open() {
    if (!this.unlocked()) { UI.toast('Free Melody Meadow first to open the Arcade.'); Snd.fx('miss'); return; }
    const a = Store.d.arcade || { high: 0, best: {} };
    const o = UI.overlay(`<h2>Arcade</h2><p>Enemies keep coming from every land you have freed. Each wave the band plays a little faster.</p>
      <p>You have <b>3 hearts</b>. A spell where you miss half the notes or more costs a heart. Long combos multiply your points.</p>
      <p class="muted">${a.high ? `Best: ${a.high.toLocaleString()} points, wave ${a.best.wave || 1}.` : 'No high score yet.'}</p>
      <div class="row-end"><button class="btn ghost" id="arBack">Back</button><button class="btn gold" id="arGo">Start</button></div>`);
    $('#arBack', o).onclick = () => UI.closeOverlay();
    $('#arGo', o).onclick = () => { UI.closeOverlay(); Snd.fx('tap'); this.start(); };
  },
  start() { this.run = { score: 0, hearts: 3, wave: 0, best: 0 }; this.next(); },
  /* wave n: two waves in each freed land in turn, a guardian every 5th wave, a little faster each time */
  plan(wave) {
    const open = WORLDS.filter(w => Prog.worldOpen(w));
    const w = open[Math.floor((wave - 1) / 2) % open.length], boss = wave % 5 === 0;
    const pool = w.nodes.filter(x => !x.boss), base = boss ? w.nodes.find(x => x.boss) : pool[Math.floor(Math.random() * pool.length)];
    const node = Object.assign({}, base, { id: 'arcade' + wave });
    const speed = Math.min(1.45, 1 + 0.03 * (wave - 1));
    return { w, wave, node, bpm: Math.round(node.bpm * (Store.d.tempo || 1) * speed), phrases: (boss ? 5 : 3) + Math.floor(wave / 8) };
  },
  next() {
    this.run.wave++;
    const p = this.plan(this.run.wave);
    const o = UI.overlay(`<h2>Wave ${p.wave}</h2><p>${p.node.boss ? 'A guardian appears!' : ENEMIES[p.node.enemy].name + ' from ' + p.w.name}</p><p class="muted">${p.bpm} beats per minute · ${this.run.score.toLocaleString()} points</p>`, 'wave');
    const run = this.run;
    setTimeout(() => { if (this.run !== run || run.hearts <= 0) return; UI.closeOverlay(); Battle.start(p.w.id, null, false, p); }, 1600);
  },
  loseHeart() {
    const run = this.run; run.hearts = Math.max(0, run.hearts - 1);
    const h = $('#hearts'); if (h) h.innerHTML = this.heartsHtml();
    Snd.fx('hurt');
    const hs = $('#heroSpr'); if (hs) { hs.classList.remove('hit'); void hs.offsetWidth; hs.classList.add('hit'); }
    if (Battle.heroS) Battle.heroS.play('hurt', true);
    fxBurst($('#fx'), 'fx_noise_hit', $('#heroSpr'), 'slash');
    Battle.popup(run.hearts ? 'Heart lost' : 'No hearts left', 'hurt', 'hero');
    Battle.say(run.hearts ? `Too many notes got away: ${run.hearts} ${run.hearts === 1 ? 'heart' : 'hearts'} left.` : 'That was the last heart!');
    if (!run.hearts) { Battle.ending = true; Battle.later(() => this.over(), 900); }
  },
  cleared() {
    const n = Battle.n; this.add((n.boss ? 750 : 250) * this.run.wave);
    Snd.fx('heal');
    const run = this.run;
    setTimeout(() => { if (this.run === run) this.next(); }, 1200);
  },
  over() {
    Battle.halt();
    const run = this.run, d = Store.d, a = d.arcade = d.arcade || { high: 0, best: {} };
    const isHigh = run.score > (a.high || 0);
    if (isHigh) { a.high = run.score; a.best = { wave: run.wave, combo: run.best || 0 }; }
    const xp = Math.round(run.score / 60); d.xp += xp;
    let lv = '';
    while (d.xp >= Hero.xpNext()) { d.xp -= Hero.xpNext(); d.level++; lv = `<p class="lvup">Level up! ${esc(d.name)} is now level ${d.level}.</p>`; }
    Store.save();
    run.hearts = 0; this.run = Object.assign({}, run);
    Music.play(isHigh ? SONGS.win : SONGS.lose);
    const o = UI.overlay(`<h2>${isHigh ? 'New high score!' : 'Run over'}</h2><p><b>${run.score.toLocaleString()}</b> points · reached wave ${run.wave} · best combo ${run.best || 0}</p>
      <p class="muted">${isHigh ? 'That is the best Arcade run yet.' : `High score: ${a.high.toLocaleString()} points.`} +${xp} XP</p>${lv}
      <div class="row-end"><button class="btn ghost" id="aoTitle">Title</button><button class="btn gold" id="aoAgain">Play again</button></div>`, 'victory');
    $('#aoTitle', o).onclick = () => { UI.closeOverlay(); Title.open(); };
    $('#aoAgain', o).onclick = () => { UI.closeOverlay(); this.start(); };
  }
};

/* ---- a world's guardian is freed ---- */
const Chapter = {
  freed(w, stars, xp, lv) {
    const last = WORLDS.indexOf(w) === WORLDS.length - 1, g = w.guardian || {};
    UI.overlay(`<h2>${w.name} is free!</h2><p>The noise falls away from ${g.name || 'the guardian'}. ${g.song ? `${esc(Store.d.name)} gets ${g.song} back` : 'A Great Song comes home'}${g.spell ? ` and learns a new spell: <b>${g.spell}</b>` : ''}.</p>
      <p>${UI.starsHtml(stars)} · +${xp} XP</p>${lv || ''}<div class="row-end"><button class="btn gold" id="cOk">${last ? 'The end?' : 'Onward'}</button></div>`, 'victory');
    $('#cOk').onclick = () => { UI.closeOverlay(); if (last) Ending.open(); else Worlds.open(); };
  }
};
const Ending = {
  open() {
    Store.d.won = true; Store.save();
    UI.show(`<div class="screen story bg-meadow"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="story-box win"><h2>The songs are free!</h2><p>Every Great Song flies home. Birds sing again, rivers hum, and the whole of Melodia dances.</p><p>Thank you, ${esc(Store.d.name)}, bard of Melodia!</p>
      <div class="row-end"><button class="btn gold" id="eMap">Back to the worlds</button></div></div><div class="story-art">${heroSlot()}</div></div>`, 'ending');
    Music.play(SONGS.ending);
    $('#eMap').onclick = () => Worlds.open();
  }
};

/* ---- Practice Room ---- */
const Practice = {
  sel: { stage: 1, tier: 1, bars: 1, style: 'classical' },
  open() {
    Music.stop(); Band.stop();
    const R = Prog.reached(), s = this.sel;
    s.stage = Math.min(s.stage, R.stage); s.tier = Math.min(s.tier, R.tier);
    const opt = (name, vals, cur, label) => `<div class="row wrap seg" data-k="${name}">${vals.map(v => `<button class="btn small${v[0] === cur ? ' gold' : ''}" data-v="${v[0]}">${v[1]}</button>`).join('')}</div>`;
    const stages = []; for (let i = 1; i <= R.stage; i++) stages.push([i, `${i}. ${STAGES[i].name}`]);
    const tiers = []; for (let i = 1; i <= R.tier; i++) tiers.push([i, `${i}. ${Composer.TIER[i].name}`]);
    UI.show(`<div class="screen practice">
      <div class="topbar"><button class="btn small ghost" id="prBack">Back</button><span class="area-name">Practice Room</span>${UI.micChip()}</div>
      <div class="pr-grid">
        <div class="win card"><h3>1. Mic check</h3><p id="prMicMsg"></p><button class="btn gold" id="prMic">Turn on the mic</button>
          <div class="live"><div class="live-note" id="prNote">--</div><div class="live-staff" id="prStaff"></div></div>
          <div class="lvl"><i id="prLvl"></i></div><p class="muted small" id="prFreq">Play one note on the piano.</p></div>
        <div class="win card"><h3>2. Sensitivity</h3>
          <label class="row">Soft piano <input type="range" id="prSens" min="1" max="10" step="1" value="${Store.d.sens}"> Loud room</label>
          <button class="btn small" id="prCal">Softest note check</button><p class="muted small" id="prCalMsg">If soft notes are missed, play your softest note 5 times here.</p>
          <h3>3. Timing check</h3><p class="small">Play any note right on each click. I count 4 clicks first, then listen to 8.</p>
          <button class="btn small" id="prTime">Start timing check</button><p class="muted small" id="prTimeMsg">Delay now: ${Store.d.lat} ms</p></div>
        <div class="win card wide"><h3>4. Practice spells</h3><p class="small">No enemy, no HP at risk. Pick the gap and the notes:</p>
          ${opt('stage', stages, s.stage)}${opt('tier', tiers, s.tier)}${opt('bars', [[1, '1 bar'], [2, '2 bars'], [4, '4 bars']], s.bars)}
          <div class="row-end"><button class="btn gold" id="prGo">Play 4 spells</button><button class="btn ghost" id="prStop">Stop</button></div>
          <div class="spell" id="spell">${spellHead()}<div class="staff-box" id="staffBox"></div></div><p id="prRes" class="small"></p></div>
      </div><div class="keys-box" id="keysBox"></div></div>`, 'practice');
    $('#prBack').onclick = () => { Play.stop(); Mic.calEnd(); (Store.d.seenIntro ? Worlds : Title).open(); };
    $('#prMic').onclick = () => { if (Mic.state === 'on') Mic.stop(); else Mic.start(); };
    $('#prSens').oninput = e => { Store.d.sens = +e.target.value; Store.d.gateCal = null; Store.save(); Mic.applySens(); };
    $('#prCal').onclick = () => Mic.calStart((m, k) => { const el = $('#prCalMsg'); if (el) { el.textContent = m; el.className = 'small ' + (k || 'muted'); } });
    $('#prTime').onclick = () => Practice.timing();
    $$('.seg').forEach(g => $$('button', g).forEach(b => b.onclick = () => { s[g.dataset.k] = +b.dataset.v; $$('button', g).forEach(x => x.classList.toggle('gold', x === b)); }));
    $('#prGo').onclick = () => Practice.run();
    $('#prStop').onclick = () => { Play.stop(); $('#prRes').textContent = 'Stopped.'; };
    this.micInfo();
  },
  micInfo() {
    const m = $('#prMicMsg'), b = $('#prMic'); if (!m) return;
    m.textContent = Mic.state === 'on' ? 'The mic is on. Play a note and watch the name below.' : Mic.state === 'err' ? Mic.msg : Mic.state === 'ask' ? 'Tap Allow when Safari asks for the microphone.' : 'The mic is off.';
    m.className = Mic.state === 'err' ? 'err-text' : '';
    b.textContent = Mic.state === 'on' ? 'Turn off the mic' : 'Turn on the mic';
  },
  paintLive() {
    const lv = $('#prLvl'); if (!lv) return;
    lv.style.width = Math.min(100, Math.sqrt(Mic.level || 0) * 320) + '%';
    const live = Mic.live, key = live ? live.midi : null;
    if (key !== this.lastKey) { this.lastKey = key; $('#prNote').textContent = live ? Det.midiName(live.midi) : '--'; $('#prStaff').innerHTML = live ? Staff.single(live.midi) : ''; }
    $('#prFreq').textContent = live ? live.freq.toFixed(1) + ' Hz' + (Math.abs(live.cents) > 8 ? ` (${live.cents > 0 ? '+' : ''}${Math.round(live.cents)} cents)` : ' (in tune)') : (Mic.state === 'on' ? 'Play one note on the piano.' : 'Turn on the mic to test it.');
  },
  timing() {
    const msg = $('#prTimeMsg');
    if (Mic.state !== 'on') { msg.textContent = 'Turn on the mic first.'; msg.className = 'small err-text'; return; }
    const c = Snd.safe(x => x); if (!c) { msg.textContent = 'Sound could not start. Tap again.'; return; }
    Music.stop(); Band.stop();
    const spb = 0.75, start = c.currentTime + 0.3, clicks = [];
    for (let b = 0; b < 12; b++) { const t = start + b * spb; if (b < 4) Snd.snap(t); else { Snd.hat(t, true); clicks.push(Snd.perfAt(t)); } }
    const offs = []; msg.textContent = 'Get ready: 4 clicks, then play on the next 8.'; msg.className = 'small';
    Mic.resetEar();
    Mic.onNote = (m, t) => {
      const raw = t + (Store.d.lat || 0); let best = null;
      clicks.forEach(ck => { if (best === null || Math.abs(raw - ck) < Math.abs(raw - best)) best = ck; });
      if (best !== null && Math.abs(raw - best) < 350) { offs.push(raw - best); msg.textContent = 'Heard ' + offs.length + ' of 8'; }
    };
    setTimeout(() => {
      Mic.onNote = null;
      if (offs.length < 4) { msg.textContent = `I only heard ${offs.length} notes. Play a little louder, right on the clicks, and try again.`; msg.className = 'small err-text'; return; }
      offs.sort((a, b) => a - b);
      const med = offs[offs.length >> 1], lat = Math.max(0, Math.min(300, Math.round(med)));
      Store.d.lat = lat; Store.save(); msg.textContent = `Saved. Delay is now ${lat} ms. Spells will judge your timing with this.`; msg.className = 'small ok';
    }, (0.3 + 12 * spb + 0.6) * 1000);
  },
  run() {
    Mic.calEnd();
    const s = this.sel, w = WORLDS.slice().reverse().find(x => Prog.worldOpen(x) && x.nodes.some(n => n.tier >= s.tier)) || WORLDS[0];
    const song = BAND_SONGS[w.songs.battle], key = pickKey(s.tier, song);
    const bpm = Math.round((60 + s.tier * 6 + s.stage * 2) * (Store.d.tempo || 1));
    let left = 4, recs = [];
    $('#prRes').textContent = '';
    Play.start({
      def: { stage: s.stage, tier: s.tier, bars: s.bars, density: 0.45, style: w.style },
      song, key, bpm, names: Store.d.names,
      onPhraseDone: (rec, st) => {
        recs.push(rec); left--;
        const el = $('#prRes'); if (!el) return;
        const all = Play.judge.stats(recs.flatMap(r => r.evs));
        const prob = Play.problem(st);
        el.textContent = prob || `Spell ${recs.length} of 4: ${Math.round(st.hits)} of ${st.n} notes. So far: ${all.g.perfect} perfect, ${all.g.good} good, ${all.g.wrong} wrong, ${all.g.miss} missed.`;
        el.className = 'small' + (prob ? ' err-text' : '');
        if (left <= 0) setTimeout(() => { Play.stop(); const e2 = $('#prRes'); if (e2) e2.textContent += ' Done! Press Play for 4 more.'; }, 600);
      },
      onFail: m => { $('#prRes').textContent = m; },
      onAbort: m => { $('#prRes').textContent = m; }
    });
    Play.keysVisible();
  }
};

/* ---- Settings ---- */
const Settings = {
  open() {
    const d = Store.d;
    const o = UI.overlay(`<h2>Settings</h2>
      <label class="row">Hero name <input type="text" id="seName" maxlength="14" value="${esc(d.name)}"></label>
      <label class="row">Tempo <select id="seTempo"><option value="0.8">Slower</option><option value="1">Normal</option><option value="1.15">Faster</option></select></label>
      <label class="row">Show note names under the notes <input type="checkbox" id="seNames" ${d.names ? 'checked' : ''}></label>
      <label class="row">On-screen keys <select id="seKeys"><option value="auto">When the mic is off</option><option value="always">Always</option><option value="never">Never</option></select></label>
      <label class="row">Timing delay <input type="range" id="seLat" min="0" max="300" step="5" value="${d.lat}"> <span id="seLatTxt">${d.lat} ms</span></label>
      <p class="muted small">The Practice Room has the mic check, sensitivity and an automatic timing check.</p>
      <div class="row-end"><button class="btn danger small" id="seReset">Reset progress</button><button class="btn gold" id="seOk">Done</button></div>`);
    $('#seTempo', o).value = String(d.tempo); $('#seKeys', o).value = d.keys;
    $('#seLat', o).oninput = e => { $('#seLatTxt', o).textContent = e.target.value + ' ms'; };
    $('#seReset', o).onclick = () => { if (confirm('Start the quest over from level 1? This cannot be undone.')) { Store.resetProgress(); UI.closeOverlay(); Title.open(); } };
    $('#seOk', o).onclick = () => {
      d.name = ($('#seName', o).value || '').trim().slice(0, 14) || HEROES[Store.who].name;
      d.tempo = +$('#seTempo', o).value; d.names = $('#seNames', o).checked; d.keys = $('#seKeys', o).value; d.lat = +$('#seLat', o).value;
      Store.save(); UI.closeOverlay();
      if (UI.screen === 'map') MapScreen.open(); else if (UI.screen === 'title') Title.open();
    };
  }
};

/* ---- boot ---- */
Store.load((() => { try { return localStorage.getItem('pianoQuest.who'); } catch (e) { return null; } })());
window.addEventListener('error', e => { try { UI.toast('Something went wrong: ' + (e.message || 'unknown error') + '. Reload the page if the game gets stuck.', 8000); } catch (x) {} });
(function boot() {
  UI.show(`<div class="screen title-screen gate"><div class="title-main"><div class="logo"><span class="l1">Piano</span><span class="l2">Quest</span></div><div class="sub">The Stolen Songs</div><button class="btn big gold" id="gate">Tap to start</button><p class="hint">Turn the sound up. On iPhone, turn off silent mode.</p></div></div>`, 'gate');
  $('#gate').onclick = () => {
    try { Snd.ensure(); } catch (e) { UI.toast('Sound is not available in this browser. You can still play with the on-screen keys.', 7000); }
    setTimeout(() => { if (Snd.ctx && Snd.ctx.state !== 'running') UI.toast('Sound is blocked right now. Tap the screen once more, and check the volume and silent mode.', 7000); }, 800);
    Select.open();
  };
  Assets.load().then(ok => { if (ok && ['gate', 'select', 'title'].indexOf(UI.screen) >= 0) fillSlots($('#app')); });
})();
document.addEventListener('pointerdown', () => { if (Snd.ctx && Snd.ctx.state !== 'running') { try { Snd.ctx.resume(); } catch (e) {} } }, true);
