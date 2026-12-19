/* ==== GAME: screens, map, battles, practice ==== */
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---- saved progress (never throws) ----
   Each hero has a save of their own (Jayden keeps the original key), and the mic and timing settings belong to the
   device, so one calibration serves both kids. */
const HEROES = {
  jayden: { key: 'pianoQuest.v1', name: 'Jayden', hero: 'boy', tempo: 1, names: false },
  jasmine: { key: 'pianoQuest.v1.jasmine', name: 'Jasmine', hero: 'girl', tempo: 0.8, names: true }
};
const DEVICE_KEYS = ['keys', 'sens', 'lat', 'gateCal'];
const Store = {
  ok: true, key: 'pianoQuest.v1', who: 'jayden',
  d: {},
  fresh(who) {
    const h = HEROES[who];
    return { level: 1, xp: 0, beaten: {}, stones: [], name: h.name, hero: h.hero, tempo: h.tempo, names: h.names, keys: 'auto', sens: 3, lat: 90, gateCal: null, seenIntro: false, won: false, at: 0 };
  },
  read(key) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { this.ok = false; return null; } },
  device() {
    let dev = this.read('pianoQuest.device');
    if (!dev) { const old = this.read(HEROES.jayden.key) || {}; dev = {}; DEVICE_KEYS.forEach(k => { if (old[k] !== undefined) dev[k] = old[k]; }); }
    return dev;
  },
  load(who) {
    who = HEROES[who] ? who : 'jayden';
    this.who = who; this.key = HEROES[who].key;
    this.d = Object.assign(this.fresh(who), this.read(this.key) || {}, this.device());
    this.d.hero = HEROES[who].hero;
    try { localStorage.setItem('pianoQuest.who', who); } catch (e) {}
  },
  peek(who) { return Object.assign(this.fresh(who), this.read(HEROES[who].key) || {}); },
  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.d));
      const dev = {}; DEVICE_KEYS.forEach(k => { dev[k] = this.d[k]; });
      localStorage.setItem('pianoQuest.device', JSON.stringify(dev));
    } catch (e) { if (this.ok) { this.ok = false; UI.toast('Progress cannot be saved in this browser (private mode?), but you can keep playing.'); } }
  },
  resetProgress() { Object.assign(this.d, { level: 1, xp: 0, beaten: {}, stones: [], seenIntro: false, won: false, at: 0 }); this.save(); }
};
const heroBattleId = () => Store.d.hero === 'girl' ? 'hero2_battle' : 'hero_battle';
const heroMapId = () => Store.d.hero === 'girl' ? 'hero2_map' : 'hero_map';

/* ---- the world ---- */
const AREAS = [
  { name: 'Whispering Meadow', bg: 'meadow' },
  { name: 'Echo Woods', bg: 'woods' },
  { name: 'Crystal Caverns', bg: 'caves' },
  { name: 'Noise Castle', bg: 'castle' }
];
const NODES = [
  { id: 'm1', spr: 'slime', area: 0, name: 'Static Slime', kind: 'blob', c1: '#7bd389', c2: '#2d6a4f', hp: 0.8, atk: 6, x: 90, y: 520 },
  { id: 'm2', spr: 'beetle', area: 0, name: 'Buzz Beetle', kind: 'bug', c1: '#d4a373', c2: '#6b4226', hp: 1, atk: 7, x: 230, y: 470 },
  { id: 'm3', spr: 'toad', area: 0, name: 'Grumble Toad', kind: 'toad', c1: '#90be6d', c2: '#f9c74f', hp: 1.3, atk: 8, x: 330, y: 380, stone: 'Melody', color: '#ff6b9a' },
  { id: 'w1', spr: 'bat', area: 1, name: 'Clatter Bat', kind: 'bat', c1: '#6c5ce7', c2: '#2d2a55', hp: 1, atk: 10, x: 450, y: 450 },
  { id: 'w2', spr: 'moth', area: 1, name: 'Mute Moth', kind: 'bug', c1: '#c8b6ff', c2: '#f1e6ff', hp: 1.05, atk: 11, x: 560, y: 380 },
  { id: 'w3', spr: 'wolf', area: 1, name: 'Rattle Wolf', kind: 'beast', c1: '#8d99ae', c2: '#2b2d42', hp: 1.3, atk: 13, x: 520, y: 260, stone: 'Rhythm', color: '#ffd166' },
  { id: 'c1', spr: 'crab', area: 2, name: 'Crackle Crab', kind: 'crab', c1: '#e76f51', c2: '#f4a261', hp: 1, atk: 14, x: 660, y: 200 },
  { id: 'c2', spr: 'golem', area: 2, name: 'Echo Golem', kind: 'golem', c1: '#6c757d', c2: '#adb5bd', hp: 1.1, atk: 16, x: 790, y: 270 },
  { id: 'c3', spr: 'wyrm', area: 2, name: 'Feedback Wyrm', kind: 'wyrm', c1: '#2a9d8f', c2: '#e9c46a', hp: 1.3, atk: 18, x: 890, y: 190, stone: 'Harmony', color: '#4cc9f0' },
  { id: 'boss', spr: 'king', area: 3, name: 'The Noise King', kind: 'king', c1: '#4a1942', c2: '#ff006e', hp: 1.5, atk: 20, x: 800, y: 80, boss: true }
];
const Hero = {
  maxHp: () => 40 + Store.d.level * 6,
  atk: () => 5 + Store.d.level * 1.5,
  xpNext: () => 20 + Store.d.level * 15
};
/* art slots: <div class="slot" data-spr="id" data-node="i"> get a pixel sprite, or the SVG drawing if there is none */
function heroSlot(cls, id) { return `<div class="slot ${cls || ''}" data-spr="${id || heroBattleId()}"></div>`; }
function monSlot(i, cls) { return `<div class="slot ${cls || ''}" data-spr="${NODES[i].spr}" data-node="${i}"></div>`; }
function stoneSlot(name, got, color) { return `<div class="slot stone-slot" data-spr="${got ? 'songstone_' + name.toLowerCase() : 'songstone_empty'}" data-anim="${got ? 'shine' : 'idle'}" data-color="${got ? color : '#556'}"></div>`; }
function fillSlots(root) {
  $$('.slot', root).forEach(el => {
    const id = el.dataset.spr, ni = el.dataset.node;
    const fb = el.dataset.color ? Art.songstone(el.dataset.color) : ni !== undefined ? Art.monster(NODES[ni].kind, NODES[ni].c1, NODES[ni].c2) : Art.hero();
    const opts = { anim: el.dataset.anim };
    if (el.closest('.battle')) opts.scale = () => Battle.pxScale || 8;
    el._spr = mountSprite(el, id, fb, opts);
  });
}
function unlocked(i) { return i === 0 || !!Store.d.beaten[NODES[i - 1].id]; }

/* ---- UI helpers ---- */
const Wake = { req() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} } };
document.addEventListener('visibilitychange', () => { if (!document.hidden) { Wake.req(); try { if (Snd.ctx && Snd.ctx.state !== 'running') Snd.ctx.resume(); } catch (e) {} } else if (Runner.active) Runner.abort('The game was paused because the app went to the background.'); });

const UI = {
  screen: '',
  toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('show'), ms || 4500);
  },
  show(html, name) { $('#app').innerHTML = html; UI.screen = name; fillSlots($('#app')); UI.micChanged(); },
  micChip() { return '<button class="micchip" type="button"><span class="dot"></span><span class="mt"></span><span class="meter"><i></i><i></i><i></i></span></button>'; },
  micChanged() {
    $$('.micchip').forEach(c => {
      c.classList.toggle('on', Mic.state === 'on'); c.classList.toggle('err', Mic.state === 'err');
      c.querySelector('.mt').textContent = Mic.label();
      c.onclick = () => { if (Mic.state === 'on') { if (UI.screen !== 'battle') Mic.stop(); } else Mic.start(); };
    });
    if (UI.screen === 'practice') Practice.micInfo();
    if (window.Battle && Battle.active) Battle.keysVisible();
  },
  overlay(html, cls) { const o = $('#ov'); o.className = 'ov show ' + (cls || ''); o.innerHTML = '<div class="win dlg">' + html + '</div>'; fillSlots(o); return o; },
  closeOverlay() { const o = $('#ov'); o.className = 'ov'; o.innerHTML = ''; },
  bar(cls, v, max) { return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, 100 * v / max))}%"></i></div>`; }
};
// live mic meter on every screen
setInterval(() => {
  const v = Math.min(1, Math.sqrt(Mic.level || 0) * 3.2);
  $$('.micchip .meter i').forEach((b, i) => { b.style.transform = 'scaleY(' + Math.max(0.15, Math.min(1, v * (0.6 + i * 0.15))).toFixed(2) + ')'; });
  if (UI.screen === 'practice') Practice.paintLive();
}, 60);

/* ---- on-screen keyboard (fallback when the mic cannot be used) ---- */
const Keys = {
  html(lo, hi) {
    let w = '', b = '', n = 0;
    const black = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
    for (let m = lo; m <= hi; m++) if (!black[m % 12]) n++;
    let i = 0;
    for (let m = lo; m <= hi; m++) {
      if (black[m % 12]) b += `<button class="kb" data-m="${m}" style="left:${(i / n) * 100 - 3}%;width:6%"></button>`;
      else { w += `<button class="kw" data-m="${m}" style="left:${(i / n) * 100}%;width:${100 / n}%">${m % 12 === 0 ? 'C' + (Math.floor(m / 12) - 1) : ''}</button>`; i++; }
    }
    return `<div class="keys">${w}${b}</div>`;
  },
  bind(root, cb) {
    $$('.kw,.kb', root).forEach(k => k.addEventListener('pointerdown', e => {
      e.preventDefault(); k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 160);
      cb(+k.dataset.m, performance.now());
    }));
  }
};
function keysWanted() { return Store.d.keys === 'always' || (Store.d.keys === 'auto' && Mic.state !== 'on'); }

/* narrow screens get tighter note spacing so the notes stay big */
function staffBeat() { return innerWidth < 520 ? 46 : innerWidth < 800 ? 54 : 62; }

/* ---- Runner: plays one sight-reading phrase against the beat and judges every note ---- */
const WIN = { perfect: 100, great: 200, ok: 340 };   // ms around each note's beat
const Runner = {
  active: false,
  /* opts.startA: the battle song gives the clock (reading bar starts then, the song plays the drums);
     without it (Practice Room) the runner plays its own mic-safe drums */
  run(ph, tier, cb, opts) {
    opts = opts || {};
    const c = Snd.safe(x => x);
    if (!c) { cb.onFail && cb.onFail('Sound could not start, so the beat cannot play. Tap the screen and try again.'); return; }
    if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
    this.active = true; this.ph = ph; this.cb = cb; this.tapUntil = 0;
    const bpm = opts.bpm || tier.bpm * (Store.d.tempo || 1), spb = 60 / bpm;
    this.msb = spb * 1000;
    let P = tier.preview, startA;
    const CI = 4;
    if (opts.startA) { P = 4; startA = opts.startA; }
    else {
      Music.stop();
      startA = c.currentTime + 0.35;
      // the drums: soft ticks while reading, a count-in, then the beat under the spell (all mic-safe)
      const total = P + CI + ph.beats + 1;
      for (let b = 0; b < total; b++) {
        const t = startA + b * spb;
        if (b < P) Snd.hat(t, false, 0.6);
        else if (b < P + CI) Snd.snap(t, 1);
        else Snd.hat(t, (b - P - CI) % 4 === 0, 1);
      }
    }
    const lead = P + CI;
    this.t0 = Snd.perfAt(startA);              // when beat 0 (start of the reading time) is heard
    this.tPhrase = this.t0 + lead * this.msb;  // first beat of the phrase
    this.P = P; this.CI = CI;
    this.res = ph.notes.map(n => ({ t: this.tPhrase + n.beat * this.msb, midi: n.midi, grade: null, dt: 0 }));
    this.phraseEnd = this.tPhrase + ph.beats * this.msb;
    this.endAt = this.phraseEnd + Math.max(WIN.ok, this.msb * 0.5);
    this.earReset = false;
    Mic.onNote = (m, t, src) => this.input(m, t, src);
    this.nextExpected();
    cancelAnimationFrame(this.raf); this.loop();
  },
  nextExpected() { const r = this.res.find(x => !x.grade); Mic.setExpected(r ? r.midi : null); },
  input(midi, t, src) {
    if (!this.active) return;
    if (src === 'mic' && performance.now() < this.tapUntil) return;
    if (src === 'tap') this.tapUntil = performance.now() + 450;
    if (t < this.tPhrase - WIN.ok) return;   // still reading / counting in
    // after the spell the band comes back in: a song note is not the player's late note
    if (src === 'mic' && t > this.phraseEnd - 20 && Snd.songNotes.some(n => n.pc === midi % 12 && Math.abs(t - n.t) < 150)) return;
    // nearest note not judged yet inside the window
    let best = -1, bd = 1e9, bestMatch = -1, bmd = 1e9;
    this.res.forEach((r, i) => {
      if (r.grade) return;
      const d = Math.abs(t - r.t);
      if (d <= WIN.ok && d < bd) { bd = d; best = i; }
      if (d <= WIN.ok && r.midi % 12 === midi % 12 && d < bmd) { bmd = d; bestMatch = i; }
    });
    if (bestMatch >= 0) {
      // notes before the matched one that were skipped count as missed
      for (let i = 0; i < bestMatch; i++) if (!this.res[i].grade && this.res[i].t < t) this.judge(i, 'miss', 0);
      const d = t - this.res[bestMatch].t, a = Math.abs(d);
      this.res[bestMatch].hitAt = t;
      this.judge(bestMatch, a <= WIN.perfect ? 'perfect' : a <= WIN.great ? 'great' : 'ok', d);
    } else if (best >= 0) {
      // a drum hit can make a note that is still ringing sound "struck" again: that is not a wrong note
      const ringing = this.res.some(r => r.hitAt && r.midi % 12 === midi % 12 && t - r.hitAt < 2500);
      if (!ringing) this.judge(best, 'wrong', t - this.res[best].t, midi);
    }
  },
  judge(i, grade, dt, midi) {
    const r = this.res[i]; if (r.grade) return;
    r.grade = grade; r.dt = dt; if (midi !== undefined) r.heard = midi;
    const el = $('#nt' + i);
    if (el) {
      el.classList.add(grade === 'miss' || grade === 'wrong' ? 'bad' : 'good', 'g-' + grade);
      const word = { perfect: 'Perfect!', great: 'Great', ok: dt < 0 ? 'Early' : 'Late', miss: 'Miss', wrong: 'Wrong note' }[grade];
      const mk = $('.mark', el);
      if (mk && (grade === 'miss' || grade === 'wrong')) mk.textContent = '✕';
      const gl = $('#grade');
      if (gl) { gl.textContent = word; gl.className = 'grade g-' + grade; void gl.offsetWidth; gl.classList.add('pop-in'); }
    }
    this.nextExpected();
    if (this.cb.onJudge) this.cb.onJudge(i, grade, r);
  },
  /* the beat lights above the staff: blue while reading, gold 1-2-3-4 for the count-in, green on each beat while playing */
  beatbar(beat) {
    const bb = $('#beatbar'); if (!bb) return;
    let phase = 'off', lit = -1, label = '';
    if (beat >= 0 && beat < this.P) { phase = 'read'; lit = Math.floor(beat) % 4; label = 'Read'; }
    else if (beat >= this.P && beat < this.P + this.CI) { phase = 'count'; lit = Math.floor(beat - this.P); label = String(lit + 1); }
    else if (this.ph && beat >= this.P + this.CI && beat < this.P + this.CI + this.ph.beats) { phase = 'play'; lit = Math.floor(beat - this.P - this.CI) % 4; label = 'Play'; }
    const key = phase + lit;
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
    const now = performance.now(), beat = (now - this.t0) / this.msb;
    const ph = $('#playhead'), sp = $('#spell');
    if (sp) sp.classList.toggle('waiting', beat < 0);
    if (!this.earReset && beat >= this.P) { this.earReset = true; Mic.resetEar(); }   // fresh ears for the count-in
    this.beatbar(beat);
    if (this.cb.head) this.cb.head((now - this.tPhrase) / this.msb);
    else if (ph && this.cb.xOf) {
      const pb = (now - this.tPhrase) / this.msb;
      if (pb >= -0.3) { ph.style.opacity = 1; ph.setAttribute('x1', this.cb.xOf(pb)); ph.setAttribute('x2', this.cb.xOf(pb)); }
      else ph.style.opacity = 0;
    }
    this.res.forEach((r, i) => { if (!r.grade && now > r.t + WIN.ok) this.judge(i, 'miss', 0); });
    if (now > this.endAt) return this.finish();
    this.raf = requestAnimationFrame(() => this.loop());
  },
  summary() {
    const g = { perfect: 0, great: 0, ok: 0, miss: 0, wrong: 0 };
    this.res.forEach(r => { g[r.grade || 'miss']++; });
    const n = this.res.length, hits = g.perfect + g.great + g.ok;
    const acc = n ? (g.perfect + g.great * 0.85 + g.ok * 0.5) / n : 0;
    let problem = '';
    if (Mic.state === 'on' && hits === 0 && g.wrong === 0 && !this.usedTap) {
      if (Mic.heard.loud < 3) problem = 'I could not hear the piano. Play a little louder or closer to the iPad, or turn the mic sensitivity up in the Practice Room.';
      else if (Mic.heard.pitched < 3) problem = 'I heard sounds, but no clear piano notes. Is there music or talking nearby? The Practice Room has a mic test.';
    }
    if (Mic.state !== 'on' && !this.usedTap && hits === 0 && g.wrong === 0) problem = 'The mic is off, so I could not hear you. Tap the mic button at the top, or use the on-screen keys.';
    return { g, n, hits, acc, full: hits === n && n > 0, problem };
  },
  finish() {
    this.active = false; cancelAnimationFrame(this.raf); Mic.onNote = null; Mic.setExpected(null);
    this.beatbar(-1);
    if (this.cb.onDone) this.cb.onDone(this.summary());
  },
  stop() { this.active = false; cancelAnimationFrame(this.raf); Mic.onNote = null; Mic.setExpected(null); Music.stop(); },
  abort(msg) { if (!this.active) return; this.stop(); if (this.cb.onAbort) this.cb.onAbort(msg); }
};

/* ---- Character select: who is playing? ---- */
const Select = {
  open() {
    const card = who => {
      const p = Store.peek(who), started = p.level > 1 || Object.keys(p.beaten || {}).length > 0;
      const id = HEROES[who].hero === 'girl' ? 'hero2_battle' : 'hero_battle';
      return `<button class="hero-card win" data-who="${who}">
        ${heroSlot('hero-art', id)}
        <span class="hc-name">${esc(p.name)}</span>
        <span class="hc-info">${started ? `Level ${p.level} · ${(p.stones || []).length} of 3 Songstones${p.won ? ' · quest done' : ''}` : 'New quest'}</span>
      </button>`;
    };
    UI.show(`<div class="screen select-screen">
      <div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="select-main">
        <div class="logo small"><span class="l1">Piano</span><span class="l2">Quest</span></div>
        <h2>Who is playing?</h2>
        <div class="hero-cards">${card('jayden')}${card('jasmine')}</div>
        <p class="hint">Each bard has their own quest and progress.</p>
      </div></div>`, 'select');
    // the chosen card plays its bard's cast animation for a moment
    $$('.hero-card').forEach(b => b.onclick = () => {
      Snd.fx('tap');
      const sp = $('.slot', b)._spr; if (sp) sp.play('cast');
      b.classList.add('chosen');
      setTimeout(() => { Store.load(b.dataset.who); Title.open(); }, 450);
    });
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  }
};

/* ---- Title ---- */
const Title = {
  open() {
    const cont = Store.d.level > 1 || Object.keys(Store.d.beaten).length > 0;
    UI.show(`<div class="screen title-screen">
      <div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="title-main">
        <div class="logo"><span class="l1">Piano</span><span class="l2">Quest</span></div>
        <div class="sub">The Stolen Songs</div>
        <div class="title-art">${heroSlot()}</div>
        <div class="menu">
          <button class="btn big gold" id="tStart">${cont ? 'Continue the quest' : 'Start the quest'}</button>
          <button class="btn" id="tPractice">Practice Room and mic check</button>
          <button class="btn ghost" id="tSettings">Settings</button>
          <button class="btn ghost small" id="tSwitch">Switch bard (playing as ${esc(Store.d.name)})</button>
        </div>
        <p class="hint">Put the iPad or iPhone on the piano stand. No sound on iPhone? Turn off silent mode.</p>
      </div></div>`, 'title');
    $('#tStart').onclick = () => { Snd.fx('tap'); if (!Store.d.seenIntro) Story.open(); else MapScreen.open(); };
    $('#tPractice').onclick = () => { Snd.fx('tap'); Practice.open(); };
    $('#tSettings').onclick = () => Settings.open();
    $('#tSwitch').onclick = () => { Snd.fx('tap'); Select.open(); };
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  }
};

/* ---- Story ---- */
const Story = {
  pages: () => [
    { t: 'The land of Melodia', p: 'Long ago, every bird, river and village in Melodia sang all day long.' },
    { t: 'The Noise King', p: 'Then the Noise King came. He stole every song and locked the three Songstones away. Now there is only buzzing, clanking and static.' },
    { t: 'A young bard', p: `Only one bard can bring the music back: ${esc(Store.d.name)}! Read the notes on the staff and play them on your piano. In time with the beat, your music turns into magic.` },
    { t: 'How to fight', p: 'When a spell appears, read it while the soft ticks play. Then four loud clicks count you in. Play each note right on its beat. Right notes on time hit hardest!' }
  ],
  open(i) {
    i = i || 0; const pg = Story.pages(), p = pg[i];
    UI.show(`<div class="screen story bg-meadow"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="story-box win"><h2>${p.t}</h2><p>${p.p}</p>
      <div class="row-end"><span class="dots">${pg.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span><button class="btn gold" id="sNext">${i < pg.length - 1 ? 'Next' : 'Begin!'}</button></div></div>
      <div class="story-art">${i === 1 ? monSlot(NODES.length - 1) : heroSlot()}</div></div>`, 'story');
    $('#sNext').onclick = () => { Snd.fx('tap'); if (i < pg.length - 1) Story.open(i + 1); else { Store.d.seenIntro = true; Store.save(); MapScreen.open(); } };
  }
};

/* ---- Map ---- */
const MapScreen = {
  open() {
    const d = Store.d, path = NODES.map(n => `${n.x},${n.y}`).join(' ');
    const at = NODES[Math.min(d.at || 0, NODES.length - 1)];
    let nodes = '';
    NODES.forEach((n, i) => {
      const st = d.beaten[n.id] ? 'done' : unlocked(i) ? 'open' : 'locked';
      nodes += `<g class="node ${st}${n.boss ? ' boss' : ''}" data-i="${i}" transform="translate(${n.x} ${n.y})"><circle class="hit" r="44"/><circle r="${n.boss ? 30 : 22}"/>${st === 'done' ? '<path class="star" d="M0 -11 L3 -3 L11 -3 L5 2 L7 10 L0 5 L-7 10 L-5 2 L-11 -3 L-3 -3 Z"/>' : st === 'locked' ? '<rect x="-6" y="-3" width="12" height="9" rx="2" class="lock"/><path d="M-4 -3 v-3 a4 4 0 0 1 8 0 v3" class="lockarc"/>' : `<text y="6" text-anchor="middle">${n.boss ? '♛' : '!'}</text>`}</g>`;
    });
    const stones = ['Melody', 'Rhythm', 'Harmony'].map(s => { const n = NODES.find(x => x.stone === s), got = d.stones.indexOf(s) >= 0; return `<span class="st ${got ? 'got' : ''}" title="Songstone of ${s}">${stoneSlot(s, got, n.color)}</span>`; }).join('');
    UI.show(`<div class="screen map-screen">
      <div class="topbar"><button class="btn small ghost" id="mBack">Title</button>
        <div class="stats win"><b>${esc(d.name)}</b> Lv ${d.level} ${UI.bar('xp', d.xp, Hero.xpNext())}<span class="stones">${stones}</span></div>${UI.micChip()}</div>
      <div class="map-wrap" id="mapWrap"><div class="map-inner" id="mapInner"><svg class="map" viewBox="0 0 1000 600" preserveAspectRatio="none">
        <defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f77"/><stop offset="1" stop-color="#4b6cb7"/></linearGradient></defs>
        <rect width="1000" height="600" fill="url(#gSky)"/>
        ${Assets.img('map') ? `<image href="${Assets.img('map')}" x="0" y="0" width="1000" height="600" preserveAspectRatio="none" class="pximg"/>` : `
        <path d="M0 600 L0 380 C120 340 260 360 400 420 L420 600 Z" fill="#6ab04c"/>
        <path d="M380 600 L360 330 C420 230 560 210 640 300 L620 600 Z" fill="#2f6f44"/>
        <g fill="#245a37">${[[400, 330], [450, 300], [600, 300], [640, 340], [420, 420], [610, 420], [470, 520], [580, 520]].map(p => `<path d="M${p[0]} ${p[1]} l-18 40 h36 Z"/>`).join('')}</g>
        <path d="M600 600 L620 260 C700 150 900 120 1000 180 L1000 600 Z" fill="#5b4b8a"/>
        <g fill="#8fd3fe" opacity=".8">${[[700, 330], [760, 380], [900, 300], [850, 420], [950, 380]].map(p => `<path d="M${p[0]} ${p[1]} l10 -26 l10 26 Z"/>`).join('')}</g>
        <path d="M700 120 L720 40 L740 120 Z M860 120 L880 40 L900 120 Z M720 120 H880 V140 H720 Z M770 120 V60 H830 V120 Z" fill="#2b1b3d"/>
        <path d="M785 60 l15 -24 l15 24 Z" fill="#ff006e"/>`}
        ${Assets.img('map') ? '' : `<polyline points="${path}" class="road"/>`}
        ${nodes}
        <text x="110" y="590" class="area-label">Whispering Meadow</text><text x="420" y="590" class="area-label">Echo Woods</text><text x="760" y="590" class="area-label">Crystal Caverns</text><text x="800" y="24" class="area-label" text-anchor="middle">Noise Castle</text>
      </svg><div class="token" id="token" style="left:${at.x / 10}%;top:${at.y / 6}%"></div></div></div>
      <div class="map-foot"><span class="hint">Tap the glowing circle to travel and fight. Beaten enemies can be fought again for extra XP.</span><button class="btn small" id="mPractice">Practice Room</button><button class="btn small ghost" id="mSettings">Settings</button></div>
    </div>`, 'map');
    $('#mBack').onclick = () => Title.open();
    $('#mPractice').onclick = () => Practice.open();
    $('#mSettings').onclick = () => Settings.open();
    $$('.node').forEach(g => g.addEventListener('click', () => MapScreen.pick(+g.dataset.i)));
    const tk = $('#token');
    this.tokS = mountSprite(tk, heroMapId(), '<svg viewBox="-20 -26 40 46" class="tok-svg"><circle r="15" fill="#f4c9a3" stroke="#fff" stroke-width="3"/><path d="M-15 -4 L0 -22 L16 -4 Z" fill="#c0392b"/></svg>', { maxScale: 4 });
    this.fit(true); window.onresize = () => { if (UI.screen === 'map') this.fit(false); };
    if (!Music.playing || Music.song !== SONGS.map) Music.play(SONGS.map);
  },
  /* the map keeps its shape: it fills the height, and scrolls sideways on a narrow (portrait) screen */
  fit(scroll) {
    const w = $('#mapWrap'), inner = $('#mapInner'); if (!w || !inner) return;
    const W = w.clientWidth, H = w.clientHeight, R = 1000 / 600;
    let h = H;
    if (W < h * R) h = W < 700 ? Math.min(H, 640) : W / R;
    inner.style.height = h + 'px'; inner.style.width = h * R + 'px';
    if (scroll) { const at = NODES[Math.min(Store.d.at || 0, NODES.length - 1)]; w.scrollLeft = Math.max(0, at.x / 1000 * h * R - W / 2); }
  },
  pick(i) {
    const n = NODES[i];
    if (!unlocked(i)) { UI.toast(n.boss ? 'The castle gate is sealed. Bring back all three Songstones first.' : 'Beat the enemy before this one first.'); Snd.fx('miss'); return; }
    Snd.fx('tap');
    const tier = tierFor(n.area, Store.d.level, 0);
    const o = UI.overlay(`<div class="pick">${monSlot(i, 'pick-art')}<div><h3>${n.name}</h3><p class="muted">${AREAS[n.area].name}${Store.d.beaten[n.id] ? ' · beaten (fight again for XP)' : ''}</p>
      <p>Spells here: ${tier.min}–${tier.max} notes, ${tier.bpm} beats per minute${tier.acc > 0 ? ', with sharps and flats' : ''}.</p>
      <div class="row-end"><button class="btn ghost" id="pNo">Not yet</button><button class="btn gold" id="pGo">Travel and fight</button></div></div></div>`);
    $('#pNo', o).onclick = () => UI.closeOverlay();
    $('#pGo', o).onclick = () => {
      UI.closeOverlay(); Snd.ensure();
      const tok = $('#token'), from = NODES[Store.d.at || 0]; Store.d.at = i; Store.save();
      if (tok) {
        tok.style.transition = 'left .9s ease-in-out, top .9s ease-in-out'; tok.style.left = n.x / 10 + '%'; tok.style.top = n.y / 6 + '%';
        if (this.tokS) { const dx = n.x - from.x, dy = n.y - from.y; this.tokS.play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'walk_right' : 'walk_left') : (dy > 0 ? 'walk_down' : 'walk_up')); setTimeout(() => this.tokS && this.tokS.play('idle'), 950); }
      }
      Snd.fx('step'); setTimeout(() => Snd.fx('step'), 300); setTimeout(() => Snd.fx('step'), 600);
      setTimeout(() => Battle.start(i), 1000);
    };
  }
};

/* ---- Battle ---- */
const Battle = {
  active: false,
  start(i, keep) {
    const n = NODES[i]; this.i = i; this.n = n; this.active = true;
    clearTimeout(this.timer); clearTimeout(this.armT); clearTimeout(this.atkT);
    this.tier = tierFor(n.area, Store.d.level, 0);
    this.bpm = this.tier.bpm * (Store.d.tempo || 1);
    if (!keep) {
      this.turn = 0; this.enraged = false;
      const avg = (this.tier.min + this.tier.max) / 2, turns = n.boss ? 5 : n.stone ? 3.4 : 2.7;
      this.maxHp = Math.round(avg * Hero.atk() * 1.15 * turns * n.hp);
      this.hp = this.maxHp; this.pMax = Hero.maxHp(); this.php = this.pMax;
      this.atk = n.atk + (Store.d.level - 1) * 1.2;
    }
    Wake.req();
    UI.show(`<div class="screen battle bg-${AREAS[n.area].bg}">
      <div class="topbar"><button class="btn small ghost" id="bRun">Run away</button><span class="area-name">${AREAS[n.area].name}</span>${UI.micChip()}</div>
      <div class="arena">
        <div class="fighter hero-side"><div class="nameplate win"><b>${esc(Store.d.name)}</b> Lv ${Store.d.level}<div id="pHp">${UI.bar('hp', this.php, this.pMax)}</div><small id="pHpTxt">${this.php} / ${this.pMax}</small></div>${heroSlot('spr" id="heroSpr')}</div>
        <div class="fx-layer" id="fx"></div>
        <div class="fighter enemy-side"><div class="nameplate win"><b>${n.name}</b><div id="eHp">${UI.bar('hp enemy', this.hp, this.maxHp)}</div></div>${monSlot(i, 'spr" id="monSpr')}</div>
      </div>
      <div class="msg win" id="bMsg"></div>
      <div class="spell win waiting" id="spell"><div class="spell-head"><span class="grade" id="grade"></span><span class="beatbar" id="beatbar"><span class="bb-label" id="bbLabel"></span><span class="pips"><i></i><i></i><i></i><i></i></span></span><span class="combo" id="combo"></span></div><div class="staff-box" id="staffBox"></div></div>
      <div class="keys-box" id="keysBox"></div>
    </div>`, 'battle');
    $('#bRun').onclick = () => { if (confirm('Run away from this battle?')) Battle.leave(); };
    this.heroS = $('#heroSpr')._spr; this.monS = $('#monSpr')._spr;
    if (n.boss) $('.battle').classList.add('boss-fight');
    this.sizePx(); requestAnimationFrame(() => this.sizePx()); setTimeout(() => this.sizePx(), 300); window.onresize = () => { if (UI.screen === 'battle') this.sizePx(); };
    const bg = Assets.img('bg_' + AREAS[n.area].bg);
    if (bg) { const sc = $('.battle'); sc.classList.add('has-bg'); sc.style.setProperty('--bg', `url("${bg}")`); }
    this.keysVisible();
    // the song's plan: 2 bars of intro, then read / count-in / spell, then 2 battle bars, and so on
    const ph = this.makeSpell();
    this.plan = [{ type: 'intro', start: 0, bars: 2, minor: ph.minor }];
    this.nextBar = 2; this.queue(ph);
    if (!BattleSong.start(n.boss ? THEMES.boss : THEMES.battle, this.bpm, this.plan)) { this.say('Sound could not start, so the battle song cannot play. Tap the screen and try again.'); return; }
    const intro = keep ? 'The song plays on. Get ready!' : n.boss ? 'The Noise King laughs: "No one plays music in MY kingdom!"' : `${n.name} blocks the path!`;
    this.say(intro + (Mic.state !== 'on' && Store.d.keys !== 'always' ? ' Tip: tap the mic button at the top so I can hear your piano.' : ''));
    this.arm(ph);
  },
  /* sprites use the same pixel size as the backdrop (256x144 drawn to cover the arena), rounded to whole pixels */
  sizePx() {
    const a = $('.arena'); if (!a) return;
    const r = a.getBoundingClientRect();
    this.pxScale = Math.max(1, Math.round(Math.max(r.width / 256, r.height / 144)));
    // one pixel size for both fighters, small enough that the taller one (the Noise King is 128 px) still fits
    const box = $('#monSpr') && $('#monSpr').getBoundingClientRect(), tall = Math.max(...[this.heroS, this.monS].filter(Boolean).map(x => x.sp.frame_h), 0);
    if (box && box.height && tall) this.pxScale = Math.max(1, Math.min(this.pxScale, Math.floor(Math.min(box.height, box.width * 1.35) / tall)));
    Sprite.live.forEach(sp => { sp.scale = 0; });
  },
  makeSpell() {
    const t = tierFor(this.n.area, Store.d.level, this.enraged ? 2 : 0);
    const ph = makePhrase(t); ph.tier = t; ph.minor = (keyTonicPc(ph.key) + 9) % 12;
    return ph;
  },
  /* put a spell on the song: 1 bar to read, 1 bar of count-in, then the spell's bars */
  queue(ph) {
    const s = this.nextBar;
    const I = lowRoot(keyTonicPc(ph.key)), V = lowRoot(keyTonicPc(ph.key) + 7);
    this.plan.push({ type: 'read', start: s, bars: 1, minor: ph.minor, bass: [[I, I]] },
      { type: 'count', start: s + 1, bars: 1, minor: ph.minor, bass: [[I, V]] },
      { type: 'spell', start: s + 2, bars: ph.bars, minor: ph.minor, bass: harmonize(ph) });
    ph.readBar = s; ph.endBar = s + 2 + ph.bars; this.nextBar = ph.endBar;
  },
  /* show the spell just before its reading bar and start judging it against the song */
  arm(ph) {
    const startA = BattleSong.barA(ph.readBar);
    const wait = Math.max(0, Snd.perfAt(startA) - performance.now() - 250);
    clearTimeout(this.armT);
    this.armT = setTimeout(() => {
      if (!this.active) return;
      this.turn++;
      const r = Staff.fit(ph, { names: Store.d.names, beat: staffBeat() });
      $('#staffBox').innerHTML = r.svg; $('#combo').textContent = ''; $('#grade').textContent = '';
      $('#spell').classList.add('casting');
      // the bard plays along: the cast loop steps on the song's half-beat while the spell runs
      const castAt = Snd.perfAt(BattleSong.barA(ph.readBar + 2)) - performance.now();
      clearTimeout(this.castT);
      this.castT = setTimeout(() => { if (this.active && this.heroS) this.heroS.play('cast', false, () => (performance.now() - Runner.tPhrase) / Runner.msb); }, Math.max(0, castAt));
      this.say(`Your turn! A ${ph.notes.length}-note spell in ${ph.key === 'C' ? 'C major' : ph.key.replace('b', '♭') + ' major'}.`);
      this.combo = 0; this.dealt = 0; Runner.usedTap = false;
      Runner.run(ph, ph.tier, {
        xOf: r.xOf, head: r.head,
        onJudge: (i, grade) => this.onNote(grade),
        onDone: s => this.afterSpell(s),
        onAbort: msg => this.pause(msg)
      }, { startA, bpm: this.bpm });
    }, wait);
  },
  keysVisible() {
    const kb = $('#keysBox'); if (!kb) return;
    if (keysWanted()) { if (!kb.innerHTML) { kb.innerHTML = Keys.html(59, innerWidth < 600 ? 79 : 84); Keys.bind(kb, (m, t) => { Runner.usedTap = true; Runner.input(m, t, 'tap'); }); } }
    else kb.innerHTML = '';
  },
  say(t) { const m = $('#bMsg'); if (m) m.textContent = t; },
  onNote(grade) {
    const mult = { perfect: 1.5, great: 1, ok: 0.6 }[grade];
    if (!mult) { this.combo = 0; $('#combo').textContent = ''; return; }
    this.combo++;
    const dmg = Math.max(1, Math.round(Hero.atk() * mult * (1 + Math.min(this.combo - 1, 6) * 0.05)));
    this.dealt += dmg;
    this.hp = Math.max(0, this.hp - dmg);
    this.bolt(grade, dmg);
    $('#combo').textContent = this.combo > 1 ? this.combo + ' combo!' : '';
    if (this.hp <= 0) { Runner.stop(); setTimeout(() => this.victory(), 500); }
  },
  bolt(grade, dmg) {
    const fx = $('#fx'); if (!fx) return;
    const b = document.createElement('div'); b.className = 'bolt ' + grade;
    if (Assets.has('note_bolt')) { const sp = new Sprite('note_bolt', { anim: 'fly', maxScale: 4 }); b.classList.add('pxbolt'); b.appendChild(sp.el); }
    else b.textContent = '♪';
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
    p.style.top = (30 + Math.random() * 30) + '%';
    fx.appendChild(p); setTimeout(() => p.remove(), 1200);
  },
  afterSpell(s) {
    if (!this.active) return;
    $('#spell').classList.remove('casting');
    if (this.heroS) this.heroS.play('idle');
    if (s.problem) { this.say(s.problem); UI.toast(s.problem, 7000); }
    let line = `${s.hits} of ${s.n} notes`;
    if (s.full && s.n > 0) {
      const bonus = Math.round(this.dealt * 0.25);
      this.hp = Math.max(0, this.hp - bonus); this.dealt += bonus;
      line = `Full combo! +${bonus} bonus damage`;
      this.popup('Full combo!', 'perfect', 'enemy');
      const eh = $('#eHp'); if (eh) eh.innerHTML = UI.bar('hp enemy', this.hp, this.maxHp);
    }
    if (!s.problem) this.say(`${line}. ${this.dealt} damage!`);
    if (this.hp <= 0) { setTimeout(() => this.victory(), 700); return; }
    let rage = false;
    if (this.n.boss && !this.enraged && this.hp < this.maxHp / 2) { this.enraged = true; rage = true; }
    // the band comes back in for 2 bars (in the key of the spell just played) while the enemy attacks; then the next spell
    const last = this.plan[this.plan.length - 1];
    this.plan.push({ type: 'battle', start: this.nextBar, bars: 2, minor: last.minor });
    this.nextBar += 2;
    const next = this.makeSpell(); this.queue(next);
    const msb = 60000 / this.bpm;
    clearTimeout(this.atkT);
    this.atkT = setTimeout(() => this.enemyAttack(s, rage), Math.max(900, msb * 2.5));
    this.arm(next);
  },
  enemyAttack(s, rage) {
    if (!this.active) return;
    const shield = Math.min(0.7, s.acc * 0.7);
    const dmg = Math.max(1, Math.round(this.atk * (this.enraged ? 1.25 : 1) * (1 - shield) * (0.85 + Math.random() * 0.3)));
    const ms = $('#monSpr'); if (ms) { ms.classList.remove('attack'); void ms.offsetWidth; ms.classList.add('attack'); }
    if (this.monS) this.monS.play('attack', true);
    this.say(rage ? 'The Noise King gets LOUDER! His spells will be longer.' : `${this.n.name} attacks!${shield >= 0.35 ? ' Your melody shield blocks some of it.' : ''}`);
    this.atkT = setTimeout(() => {
      if (!this.active) return;
      Snd.fx('hurt');
      this.php = Math.max(0, this.php - dmg);
      const hs = $('#heroSpr'); if (hs) { hs.classList.remove('hit'); void hs.offsetWidth; hs.classList.add('hit'); }
      if (this.heroS) this.heroS.play('hurt', true);
      fxBurst($('#fx'), 'fx_noise_hit', $('#heroSpr'), 'slash');
      this.popup('-' + dmg, 'hurt', 'hero');
      const ph = $('#pHp'); if (ph) ph.innerHTML = UI.bar('hp', this.php, this.pMax);
      const pt = $('#pHpTxt'); if (pt) pt.textContent = this.php + ' / ' + this.pMax;
      if (this.php <= 0) setTimeout(() => this.defeat(), 700);
    }, 500);
  },
  halt() { this.active = false; clearTimeout(this.timer); clearTimeout(this.armT); clearTimeout(this.atkT); clearTimeout(this.castT); Runner.stop(); BattleSong.stop(); },
  pause(msg) {
    if (!this.active) return;
    this.halt();
    const o = UI.overlay(`<h2>Paused</h2><p>${esc(msg || 'The battle is paused.')}</p><div class="row-end"><button class="btn ghost" id="paMap">Map</button><button class="btn gold" id="paGo">Keep fighting</button></div>`);
    $('#paMap', o).onclick = () => { UI.closeOverlay(); MapScreen.open(); };
    $('#paGo', o).onclick = () => { UI.closeOverlay(); Battle.start(this.i, true); };
  },
  victory() {
    if (!this.active) return;
    this.halt();
    const n = this.n, d = Store.d, first = !d.beaten[n.id];
    const ms = $('#monSpr');
    if (this.monS && Assets.anim(this.monS.sp, 'defeat') && (this.monS.sp.anims || this.monS.sp.animations).defeat) this.monS.play('defeat', false, null, true);
    else if (ms) ms.classList.add('gone');
    Music.play(SONGS.win);
    let xp = Math.round((n.boss ? 120 : n.stone ? 30 : 18) * (n.area + 1) * (first ? 1 : 0.6));
    d.beaten[n.id] = true; d.xp += xp;
    let lv = '';
    while (d.xp >= Hero.xpNext()) { d.xp -= Hero.xpNext(); d.level++; lv = `<p class="lvup">Level up! ${esc(d.name)} is now level ${d.level}. More HP, stronger spells, and the spells get a little longer.</p>`; }
    let stone = '';
    if (n.stone && d.stones.indexOf(n.stone) < 0) { d.stones.push(n.stone); stone = `<div class="stone-get">${stoneSlot(n.stone, true, n.color)}<p>You found the <b>Songstone of ${n.stone}</b>!${d.stones.length === 3 ? ' All three are back. The castle gate opens!' : ''}</p></div>`; }
    Store.save();
    if (lv) setTimeout(() => Music.play(SONGS.levelup), 1600);
    setTimeout(() => {
      if (n.boss) { Ending.open(); return; }
      const o = UI.overlay(`<h2>Victory!</h2><p>${n.name} stops making noise and wanders off humming.</p><p>+${xp} XP</p>${lv}${stone}<div class="row-end"><button class="btn gold" id="vOk">Back to the map</button></div>`, 'victory');
      $('#vOk', o).onclick = () => { UI.closeOverlay(); MapScreen.open(); };
    }, 1300);
  },
  defeat() {
    if (!this.active) return;
    this.halt();
    Music.play(SONGS.lose);
    const o = UI.overlay(`<h2>Too much noise!</h2><p>${esc(Store.d.name)} had to step back. No progress is lost, and HP is full again.</p><p class="muted">Tip: the Settings have a slower tempo, and note names to help.</p><div class="row-end"><button class="btn ghost" id="dMap">Map</button><button class="btn gold" id="dAgain">Try again</button></div>`);
    $('#dMap', o).onclick = () => { UI.closeOverlay(); MapScreen.open(); };
    $('#dAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(this.i); };
  },
  leave() { this.halt(); MapScreen.open(); }
};

/* ---- Ending ---- */
const Ending = {
  open() {
    Store.d.won = true; Store.save();
    UI.show(`<div class="screen story bg-meadow"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="story-box win"><h2>The songs are free!</h2><p>The Noise King's crown cracks, and every stolen song flies home. Birds sing again, rivers hum, and the whole of Melodia dances.</p><p>Thank you, ${esc(Store.d.name)}, bard of Melodia!</p>
      <p class="muted">You can keep playing any battle on the map to grow stronger. Higher levels bring longer spells with more sharps and flats.</p>
      <div class="row-end"><button class="btn gold" id="eMap">Back to the map</button></div></div><div class="story-art">${heroSlot()}</div></div>`, 'ending');
    Music.play(SONGS.ending);
    $('#eMap').onclick = () => MapScreen.open();
  }
};

/* ---- Practice Room ---- */
const Practice = {
  open() {
    Music.stop();
    const opts = AREAS.map((a, i) => `<button class="btn small" data-a="${i}" ${i > 0 && !Store.d.beaten[NODES.find(n => n.area === i - 1 && n.stone).id] ? 'disabled' : ''}>${a.name}</button>`).join('');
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
        <div class="win card wide"><h3>4. Practice spells</h3><p class="small">A spell with no enemy. Pick a level:</p><div class="row wrap" id="prAreas">${opts}</div>
          <div class="spell" id="spell"><div class="spell-head"><span class="grade" id="grade"></span><span class="beatbar" id="beatbar"><span class="bb-label" id="bbLabel"></span><span class="pips"><i></i><i></i><i></i><i></i></span></span><span class="combo" id="combo"></span></div><div class="staff-box" id="staffBox"></div></div><p id="prRes" class="small"></p></div>
      </div><div class="keys-box" id="keysBox"></div></div>`, 'practice');
    $('#prBack').onclick = () => { Runner.stop(); Mic.calEnd(); (Store.d.seenIntro ? MapScreen : Title).open(); };
    $('#prMic').onclick = () => { if (Mic.state === 'on') Mic.stop(); else Mic.start(); };
    $('#prSens').oninput = e => { Store.d.sens = +e.target.value; Store.d.gateCal = null; Store.save(); Mic.applySens(); };
    $('#prCal').onclick = () => Mic.calStart((m, k) => { const el = $('#prCalMsg'); if (el) { el.textContent = m; el.className = 'small ' + (k || 'muted'); } });
    $('#prTime').onclick = () => Practice.timing();
    $$('#prAreas button').forEach(b => b.onclick = () => Practice.spell(+b.dataset.a));
    this.micInfo();
    const kb = $('#keysBox'); if (keysWanted()) { kb.innerHTML = Keys.html(59, innerWidth < 600 ? 79 : 84); Keys.bind(kb, (m, t) => { Runner.usedTap = true; Runner.input(m, t, 'tap'); }); }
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
    if (key !== this.lastKey) {
      this.lastKey = key;
      $('#prNote').textContent = live ? Det.midiName(live.midi) : '--';
      $('#prStaff').innerHTML = live ? Staff.single(live.midi) : '';
    }
    $('#prFreq').textContent = live ? live.freq.toFixed(1) + ' Hz' + (Math.abs(live.cents) > 8 ? ` (${live.cents > 0 ? '+' : ''}${Math.round(live.cents)} cents)` : ' (in tune)') : (Mic.state === 'on' ? 'Play one note on the piano.' : 'Turn on the mic to test it.');
  },
  timing() {
    const msg = $('#prTimeMsg');
    if (Mic.state !== 'on') { msg.textContent = 'Turn on the mic first.'; msg.className = 'small err-text'; return; }
    const c = Snd.safe(x => x); if (!c) { msg.textContent = 'Sound could not start. Tap again.'; return; }
    Music.stop();
    const spb = 0.75, start = c.currentTime + 0.3, clicks = [];
    for (let b = 0; b < 12; b++) { const t = start + b * spb; if (b < 4) Snd.snap(t); else { Snd.hat(t, true); clicks.push(Snd.perfAt(t)); } }
    const offs = [];
    msg.textContent = 'Get ready: 4 clicks, then play on the next 8.'; msg.className = 'small';
    Mic.resetEar();
    Mic.onNote = (m, t) => {
      const raw = t + (Store.d.lat || 0);
      let best = null; clicks.forEach(ck => { if (best === null || Math.abs(raw - ck) < Math.abs(raw - best)) best = ck; });
      if (best !== null && Math.abs(raw - best) < 350) { offs.push(raw - best); msg.textContent = 'Heard ' + offs.length + ' of 8'; }
    };
    setTimeout(() => {
      Mic.onNote = null;
      if (offs.length < 4) { msg.textContent = `I only heard ${offs.length} notes. Play a little louder, right on the clicks, and try again.`; msg.className = 'small err-text'; return; }
      offs.sort((a, b) => a - b);
      const med = offs[offs.length >> 1], lat = Math.max(0, Math.min(300, Math.round(med)));
      Store.d.lat = lat; Store.save();
      msg.textContent = `Saved. Delay is now ${lat} ms. Spells will judge your timing with this.`; msg.className = 'small ok';
    }, (0.3 + 12 * spb + 0.6) * 1000);
  },
  spell(area) {
    Mic.calEnd();
    const tier = tierFor(area, Store.d.level, 0), ph = makePhrase(tier), r = Staff.fit(ph, { names: Store.d.names, beat: staffBeat() });
    $('#staffBox').innerHTML = r.svg; $('#prRes').textContent = '';
    Runner.usedTap = false;
    Runner.run(ph, tier, {
      xOf: r.xOf, head: r.head,
      onDone: s => {
        const el = $('#prRes'); if (!el) return;
        el.textContent = s.problem || `${s.hits} of ${s.n} notes: ${s.g.perfect} perfect, ${s.g.great} great, ${s.g.ok} early or late, ${s.g.wrong} wrong, ${s.g.miss} missed.${s.full ? ' Full combo!' : ''} Tap a level for another spell.`;
        el.className = 'small' + (s.problem ? ' err-text' : '');
      },
      onFail: m => { $('#prRes').textContent = m; },
      onAbort: m => { $('#prRes').textContent = m; }
    });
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
// some browsers suspend sound until a touch: wake it on any tap
document.addEventListener('pointerdown', () => { if (Snd.ctx && Snd.ctx.state !== 'running') { try { Snd.ctx.resume(); } catch (e) {} } }, true);
