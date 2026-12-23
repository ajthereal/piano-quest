/* ==== COMPOSER STUDIO: the composer guides the game's music by judging, playing it in on the piano, and picking chords ====
   Everything is kept in Phrasebook's data on this device and is used by the game at once.
   "Send to Claude" copies it, so it can go into the game for everybody (js/data/studio-data.js). */
'use strict';
Phrasebook.load();
Store.load((() => { try { return localStorage.getItem('pianoQuest.now'); } catch (e) { return null; } })());
const MODES = { major: 'C', minor: 'Am' };
const Studio = {
  tab: 'judge', world: WORLDS[0], d: Phrasebook.local(), bpm: 84,
  save() { if (!Phrasebook.save(this.d)) UI.toast('This device would not save it (storage is full or private mode is on). Send it to Claude now so it is not lost.', 8000); },
  songOf(w, boss) { return w.songs[boss ? 'boss' : 'battle']; },
  /* the song a battle plays, and a song of this land in 4 or 3 beats */
  songFor(w, node) { return node.song || this.songOf(w, node.boss); },
  songIn(w, meter) { const n = w.nodes.find(x => x.meter === meter); return n ? this.songFor(w, n) : this.songOf(w); },
  keyFor(level, song) { const k = Composer.keysFor(level, song.mode === 'minor' ? 'minor' : 'major'); return k[Math.floor(Math.random() * k.length)]; },
  mode() { return BAND_SONGS[this.songOf(this.world)].mode === 'minor' ? 'minor' : 'major'; },
  render() {
    this.halt();
    const tabs = [['judge', 'Judge'], ['play', 'Play it in'], ['songs', 'Songs'], ['send', 'Send']];
    UI.show(`<div class="screen studio"><div class="topbar"><a class="btn small ghost link" href="index.html">Game</a><span class="area-name">Composer Studio</span>${UI.micChip()}</div>
      <div class="st-tabs">${tabs.map(t => `<button class="btn small${t[0] === this.tab ? ' gold' : ''}" data-t="${t[0]}">${t[1]}</button>`).join('')}</div><div class="st-body" id="st"></div></div>`, 'studio');
    $$('[data-t]').forEach(b => b.onclick = () => { this.tab = b.dataset.t; this.render(); });
    ({ judge: Judging, play: PlayIn, songs: SongDesk, send: Sending })[this.tab].render($('#st'));
  },
  lands() { return `<div class="chips scroll" id="lands">${WORLDS.map(w => `<button class="btn small${w === this.world ? ' gold' : ''}" data-w="${w.id}">${w.name}</button>`).join('')}</div>`; },
  bindLands(fn) { $$('#lands [data-w]').forEach(b => { b.onclick = () => { this.world = worldById(b.dataset.w); fn(); }; if (b.dataset.w === this.world.id) b.scrollIntoView({ inline: 'center', block: 'nearest' }); }); },

  /* ---- playing ---- */
  halt() { clearTimeout(this.stopT); cancelAnimationFrame(this.raf); if (Band.playing) Band.stop(); Mic.onNote = null; if (Recorder.on) Recorder.cancel(); },
  /* a phrase with the band behind it. staffBox: where its staff is, for the moving line */
  phrase(ph, song, rendered, box, done) {
    this.halt();
    const ok = Band.start({ song, key: ph.key, bpm: this.bpm, plan: bar => ({ mode: 'rest', chordSyms: ph.chords[Math.min(bar, ph.bars - 1)] }) });
    if (!ok) { UI.toast('Sound could not start. Tap the screen and try again.'); return; }
    const spb = Band.spb, sw = ph.swing ? Band.swing || 0.62 : 0;
    ph.rh.concat(ph.lh).forEach(n => { if (n.rest) return; let b = n.beat; if (sw && Math.abs(b % 1 - 0.5) < 1e-6) b += sw - 0.5; Voice.epiano(n.midi, Band.startA + b * spb, n.dur * spb, n.hand === 'L' ? 0.16 : 0.26, Snd.music); });
    const move = () => { if (!Band.playing) return; if (rendered) Staff.head(box, rendered, Band.nowBeat()); this.raf = requestAnimationFrame(move); }; move();
    this.stopT = setTimeout(() => { Band.stop(); if (rendered) Staff.head(box, rendered, 999); done && done(); }, (ph.beats * spb + 0.35) * 1000);
  },
  draw(ph) { const r = Staff.render({ key: ph.key, clef: ph.clef, bars: ph.bars, meter: ph.meter, rh: ph.rh, lh: ph.lh, swing: ph.swing }, { perRow: innerWidth < 620 ? Math.min(2, ph.bars) : Math.min(4, ph.bars) }); r.endBeat = ph.beats; return r; }
};

/* ==== 1. JUDGE: hear a phrase the computer wrote, say yes or no. The fastest way to steer it ==== */
const Judging = {
  WHY: [['Too jumpy', { smooth: 0.3 }], ['Boring', { lively: 0.3 }], ['Weird ending', { ending: 0.3 }], ['Too busy', { busy: -0.3 }], ['Too empty', { busy: 0.3 }], ['Just no', {}]],
  NAMES: { smooth: ['smoother', 'jumpier'], lively: ['livelier', 'calmer'], ending: ['clearer endings', 'freer endings'], busy: ['more notes', 'fewer notes'] },
  render(el) {
    el.innerHTML = `${Studio.lands()}<div class="paper" id="jP"></div><p class="hint" id="jInfo"></p>
      <div class="judge" id="jB"><button class="btn nope" id="jNo">Not this</button><button class="btn" id="jAgain">Hear again</button><button class="btn love" id="jYes">Love it</button></div>
      <div class="why" id="jW" hidden></div><p class="muted small" id="jT"></p>`;
    Studio.bindLands(() => Studio.render());
    $('#jYes').onclick = () => { Studio.d.phrases.push(Phrasebook.store(this.ph)); Studio.save(); UI.toast('Saved. The game will use this phrase in ' + Studio.world.name + '.', 1800); this.next(); };
    $('#jAgain').onclick = () => this.hear();
    $('#jNo').onclick = () => {
      const w = $('#jW'); w.hidden = false; $('#jB').hidden = true; $('#jB').style.display = 'none';
      w.innerHTML = '<b>Why?</b>' + this.WHY.map((x, i) => `<button class="btn" data-i="${i}">${x[0]}</button>`).join('');
      $$('[data-i]', w).forEach(b => b.onclick = () => {
        const t = Studio.d.taste[Studio.world.style] = Object.assign({ smooth: 0, lively: 0, ending: 0, busy: 0 }, Studio.d.taste[Studio.world.style]), v = this.WHY[b.dataset.i][1];
        Object.keys(v).forEach(k => { t[k] = Math.round(Math.max(-1.5, Math.min(1.5, t[k] + v[k])) * 10) / 10; });
        Studio.save(); w.hidden = true; $('#jB').style.display = ''; this.next();
      });
    };
    this.next(true);
  },
  tasteLine() {
    const t = Studio.d.taste[Studio.world.style] || {}, a = Object.keys(this.NAMES).filter(k => t[k]).map(k => this.NAMES[k][t[k] > 0 ? 0 : 1]);
    const n = Phrasebook.phrases.filter(p => p.style === Studio.world.style).length;
    return `${n === 1 ? '1 of your phrases is' : n + ' of your phrases are'} in ${Studio.world.genre} music.${a.length ? ` You asked for: ${a.join(', ')}.` : ''}`;
  },
  next(quiet) {
    const w = Studio.world, n = w.nodes[Math.floor(Math.random() * w.nodes.length)], song = BAND_SONGS[Studio.songFor(w, n)], key = Studio.keyFor(n.level, song);
    const solo = (song.solo || {})[n.bars] || [Array(n.bars).fill(song.mode === 'minor' ? 'i' : 'I')];
    this.song = song; Studio.bpm = n.bpm;
    this.ph = Composer.compose({ level: n.level, hand: n.hand, meter: n.meter, key, bars: n.bars, chords: solo[Math.floor(Math.random() * solo.length)].slice(), density: n.density, style: w.style });
    this.r = Studio.draw(this.ph); $('#jP').innerHTML = this.r.svg;
    $('#jInfo').textContent = `${Reading.title(n)}, ${n.meter} beats in a bar, in ${keyLabel(key)}, ${n.boss ? 'guardian battle' : 'normal battle'}`;
    $('#jT').innerHTML = esc(this.tasteLine()) + (Studio.d.taste[w.style] ? ' <button class="btn small ghost" id="jR">Forget my taste here</button>' : '');
    const r = $('#jR'); if (r) r.onclick = () => { delete Studio.d.taste[w.style]; Studio.save(); this.next(); };
    if (!quiet || (Snd.ctx && Snd.running())) this.hear();
  },
  hear() { Studio.phrase(this.ph, this.song, this.r, $('#jP')); }
};

/* ==== the recorder: count-in, then listen to the piano (or the on-screen keys) over mic-safe drums ==== */
const Recorder = {
  on: false,
  start(o) {   // o: { song, key, bpm, bars, chords (or null), onBeat, onDone(raw), onFail }
    Studio.halt();
    const quiet = !o.chords, meter = o.song.meter || 4;
    if (!Band.start({ song: o.song, key: o.key, bpm: o.bpm, plan: bar => bar === 0 ? { mode: 'count', chordSyms: o.chords ? o.chords[0] : 'I', quiet } : { mode: 'listen', chordSyms: o.chords ? o.chords[Math.min(bar - 1, o.bars - 1)] : 'I', quiet } })) { o.onFail('Sound could not start. Tap the screen and try again.'); return; }
    this.on = true; this.o = o; this.raw = []; Mic.resetEar(); Mic.setExpected(null);
    Mic.onNote = (m, t) => this.hear(m, t);
    const loop = () => {
      if (!this.on) return;
      const b = Band.nowBeat() - Snd.outLat() / 1000 / Band.spb - meter; o.onBeat(b);
      if (b > o.bars * meter + 0.3) { this.on = false; Mic.onNote = null; Band.stop(); o.onDone(this.raw); return; }
      this.raf = requestAnimationFrame(loop);
    }; loop();
  },
  hear(m, t) {
    if (!this.on) return;
    const meter = this.o.song.meter || 4, b = (t - Band.beatPerf(0)) / (Band.spb * 1000) - meter;
    if (b > -0.45 && b < this.o.bars * meter + 0.2) this.raw.push({ midi: m, beat: Math.max(0, b) });
  },
  cancel() { this.on = false; cancelAnimationFrame(this.raf); Mic.onNote = null; }
};

/* ==== 2. PLAY IT IN: record a phrase or some bars of a song, fix it by tapping, keep it ==== */
const PlayIn = {
  bars: 2, target: null, notes: null, chords: null, sel: -1, tempo: 80,
  /* target: null (a phrase for the kids to read) or { id, sec, bar, bars } (bars of a band song) */
  open(target) { this.target = target; this.notes = null; this.sel = -1; this.chords = null; this.bars = target ? target.bars : 2; Studio.tab = 'play'; Studio.render(); },
  key() { return MODES[this.target ? (BAND_SONGS[this.target.id].mode === 'minor' ? 'minor' : 'major') : Studio.mode()]; },
  /* the kinds of reading this land asks for: level, hand and meter */
  kinds() { const out = []; Studio.world.nodes.forEach(n => { if (!out.some(d => d.level === n.level && d.hand === n.hand && d.meter === n.meter)) out.push({ level: n.level, hand: n.hand, meter: n.meter }); }); return out; },
  kind() { const k = this.kinds(); return k[this.lv] || k[0]; },
  meter() { return this.target ? BAND_SONGS[this.target.id].meter || 4 : this.kind().meter; },
  song() { return BAND_SONGS[this.target ? this.target.id : Studio.songIn(Studio.world, this.meter())]; },
  home() { const k = this.key(), at = this.target && BAND_SONGS[this.target.id].home || 24; if (this.target) return homeFor(k, at, at + 6); const d = this.kind(), r = Composer.rangeOf(d.level, d.hand === 'L' ? 'L' : 'R', k); return homeFor(k, r[0], r[1]); },
  backing() { if (this.chords) return this.chords; if (!this.target) return null; const sec = BAND_SONGS[this.target.id].form[this.target.sec]; return sec.chords.slice(this.target.bar, this.target.bar + this.target.bars); },
  render(el) {
    const T = this.target, song = T ? BAND_SONGS[T.id] : null, kinds = this.kinds(), kind = T ? null : this.kind();
    el.innerHTML = `${T ? `<h2>${esc(song.title)}: part ${song.form[T.sec].name}, ${T.bars > 1 ? `bars ${T.bar + 1} to ${T.bar + T.bars}` : `bar ${T.bar + 1}`}</h2><button class="btn small ghost" id="pNew">Write a reading phrase instead</button>`
      : `${Studio.lands()}<div class="chips" id="pBars">${[1, 2, 4].map(b => `<button class="btn small${b === this.bars ? ' gold' : ''}" data-b="${b}">${b} bar${b > 1 ? 's' : ''}</button>`).join('')}${kinds.length > 1 ? kinds.map((d, i) => `<button class="btn small${d === kinds[this.lv || 0] || d.level === kind.level && d.hand === kind.hand && d.meter === kind.meter ? ' gold' : ''}" data-l="${i}">${Reading.title(d)}${d.meter === 3 ? ', in 3' : ''}</button>`).join('') : ''}</div>`}
      <p class="small">Play in <b>${keyLabel(this.key())}</b>, one note at a time${!T && kind.hand === 'B' ? ' (right hand; I write the left hand)' : !T && kind.hand === 'A' ? ' (I give the second half to the left hand)' : ''}. ${T ? 'Any octave is fine.' : 'The game moves it to other keys by itself.'}</p>
      <div class="paper" id="pP"></div>
      <div class="chips"><button class="btn recbtn" id="pRec">${this.notes ? 'Record again' : 'Record'}</button><label class="row small" style="flex:1;min-width:210px">Speed <input type="range" id="pBpm" min="50" max="130" step="2" value="${this.tempo}"><span id="pBpmT">${this.tempo}</span></label></div>
      <div id="pE"></div><div class="keys-box" id="keysBox"></div>`;
    if (!T) { Studio.bindLands(() => { this.notes = null; this.chords = null; this.lv = 0; Studio.render(); }); $$('#pBars [data-b]').forEach(b => b.onclick = () => { this.bars = +b.dataset.b; this.notes = null; this.chords = null; Studio.render(); }); $$('#pBars [data-l]').forEach(b => b.onclick = () => { this.lv = +b.dataset.l; this.notes = null; this.chords = null; Studio.render(); }); }
    else $('#pNew').onclick = () => this.open(null);
    $('#pBpm').oninput = e => { this.tempo = +e.target.value; $('#pBpmT').textContent = this.tempo; };
    $('#pRec').onclick = () => { if (Recorder.on) { Studio.halt(); this.paint(); } else this.rec(); };
    this.keys(); this.paint();
  },
  keys() {
    const kb = $('#keysBox'), lo = !this.target && this.kind().hand === 'L' ? 36 : 57;
    kb.innerHTML = Keys.html(lo, lo + (innerWidth < 600 ? 19 : 27));
    Keys.bind(kb, (m, t) => { Snd.safe(c => Voice.epiano(m, c.currentTime + 0.005, 0.5, 0.25, Snd.sfx)); Recorder.hear(m, t); if (!Recorder.on && this.sel >= 0) this.setPitch(m); });
  },
  rec() {
    const paper = $('#pP'), btn = $('#pRec'); btn.classList.add('on'); btn.textContent = 'Stop'; $('#pE').innerHTML = ''; let shown = '';
    if (Mic.state !== 'on') UI.toast('The mic is off. Tap the mic button to record your piano, or use the keys below.', 3500);
    Recorder.start({
      song: this.song(), key: this.key(), bpm: this.tempo, bars: this.bars, chords: this.backing(),
      onBeat: b => { const x = b < 0 ? 'c' + Math.max(1, Math.floor(b + 5)) : 'b' + Math.floor(b) + '|' + Recorder.raw.length; if (x === shown) return; shown = x; paper.innerHTML = b < 0 ? `<span class="big-count">${x.slice(1)}</span>` : `<p><b>Playing: bar ${Math.min(this.bars, Math.floor(b / this.meter()) + 1)} of ${this.bars}, beat ${Math.floor(b % this.meter()) + 1}</b><br>${Recorder.raw.length} notes heard</p>`; },
      onFail: m => { UI.toast(m); this.paint(); },
      onDone: raw => this.take(raw)
    });
  },
  take(raw) {
    if (!raw.length) { this.paint(); UI.toast(Mic.state === 'on' ? 'I heard no notes. Play a little louder or closer, or check the mic in the Practice Room.' : 'The mic is off, and no keys were tapped.', 6000); return; }
    const d = this.target ? null : this.kind(), grid = d && d.level < 2 ? 1 : 0.5, key = this.key(), home = this.home(), meter = this.meter();
    let ns = SNotes.quantise(raw, this.bars * meter, grid).map(n => Object.assign({ beat: n.beat }, SNotes.toStep(n.midi, key, home)));
    // a song melody or a phrase played in another octave: move the whole tune, never single notes
    const range = d ? Composer.rangeOf(d.level, d.hand === 'L' ? 'L' : 'R', key) : null, lo = d ? range[0] - home : 0, hi = d ? range[1] - home : 15, mean = a => a.reduce((x, n) => x + n.s, 0) / a.length, was = d ? [] : this.before();
    const cost = k => ns.filter(n => n.s + k < lo || n.s + k > hi).length + (was.length ? Math.abs(mean(ns) + k - mean(was)) / 7 : 0), k = [0, 7, -7, 14, -14, 21, -21].reduce((a, b) => cost(b) < cost(a) - 1e-6 ? b : a, 0); ns.forEach(n => { n.s += k; });
    this.notes = ns; this.sel = -1;
    if (!this.target) this.chords = SNotes.suggest(SNotes.fill(ns, this.bars * meter, meter), this.bars, key, meter); else this.chords = this.backing();
    this.paint(); this.hear();
  },
  /* the tune that stands in these bars of the song now (or in the whole part): new bars go into the same octave */
  before() { const T = this.target, m = this.meter(), all = SNotes.read(BAND_SONGS[T.id].form[T.sec].lead), here = all.filter(n => n.beat >= T.bar * m && n.beat < (T.bar + T.bars) * m); return here.length ? here : all; },
  filled() { const m = this.meter(); return SNotes.fill(this.notes, this.bars * m, m); },
  phrase() {
    const key = this.key(), ctx = keyCtx(key, this.home()), T = this.target, meter = this.meter(), d = T ? { level: 4, hand: 'R' } : this.kind(), beats = this.bars * meter;
    const turns = d.hand === 'A', rh = [], lh = [];
    this.filled().forEach(n => {
      const bar = Math.floor(n.beat / meter + 1e-6), left = d.hand === 'L' || turns && n.beat >= beats / 2 - 1e-6, to = left ? lh : rh;
      if (n.rest) { to.push({ rest: true, beat: n.beat, dur: n.dur, bar }); return; }
      const sp = ctx.spell(n.s, n.shift), drop = turns && left ? 7 : 0;
      to.push({ d: sp.d - drop, alter: sp.alter, midi: T ? sp.midi : sp.midi - (turns && left ? 12 : 0), beat: n.beat, dur: n.dur, bar, hand: left ? 'L' : 'R', ev: 'n' + this.notes.indexOf(n.src) });
    });
    let R = rh, L = lh;
    if (turns) { R = Composer.withRests(rh.filter(n => !n.rest), this.bars, meter); L = Composer.withRests(lh.filter(n => !n.rest), this.bars, meter); }
    Composer.signs(R, key);
    if (d.hand === 'B') L = Composer.accompany(this.chords, this.bars, key, d.level, meter);
    Composer.signs(L, key);
    const style = this.style();
    return { key, bars: this.bars, meter, beats, clef: Composer.HANDS[d.hand].clef, hand: d.hand, level: d.level, style, swing: !!(Composer.STYLE[style] || {}).swing, rh: R, lh: L, chords: this.chords };
  },
  style() { return this.target ? BAND_SONGS[this.target.id].style : Studio.world.style; },
  paint() {
    const p = $('#pP'), e = $('#pE'), btn = $('#pRec'); if (!p) return;
    btn.classList.remove('on'); btn.textContent = this.notes ? 'Record again' : 'Record';
    if (!this.notes) { p.innerHTML = '<p>Tap Record. I count 4, then you play.</p>'; e.innerHTML = ''; return; }
    const ph = this.phrase(), key = this.key(); this.r = Studio.draw(ph); p.innerHTML = this.r.svg;
    this.notes.forEach((n, i) => $$('.evn' + i, p).forEach(g => { g.classList.toggle('sel', i === this.sel); g.addEventListener('click', () => { this.sel = this.sel === i ? -1 : i; this.paint(); }); }));
    const bad = this.target ? [] : SNotes.problems(this.filled(), this.kind(), key);
    e.innerHTML = `${this.sel >= 0 ? `<div class="edit">${[['up', 'Higher'], ['down', 'Lower'], ['acc', 'Sharp / flat'], ['del', 'Delete'], ['early', 'Earlier'], ['late', 'Later'], ['short', 'Shorter'], ['long', 'Longer']].map(x => `<button class="btn small" data-e="${x[0]}">${x[1]}</button>`).join('')}</div>` : '<p class="hint">Tap a note to fix it.</p>'}
      <p class="small">Chords (tap to change):</p><div class="chips">${this.chords.map((c, i) => `<button class="btn small" data-c="${i}">${c.split(' ').map(x => SNotes.chordName(x, key)).join(' ')}</button>`).join('')}${this.target ? '' : '<button class="btn small ghost" data-s="1">Suggest again</button>'}</div>
      ${bad.length ? `<p class="warn">${bad.join(' ')} Fix it, or pick a later land.</p>` : ''}
      <div class="row-end"><button class="btn" id="pHear">Hear it</button><button class="btn gold" id="pKeep"${bad.length ? ' disabled' : ''}>${this.target ? 'Put it in the song' : 'Put it in the game'}</button></div>`;
    $$('[data-e]', e).forEach(b => b.onclick = () => this.edit(b.dataset.e));
    $$('[data-c]', e).forEach(b => b.onclick = () => chordPicker(this.chords[+b.dataset.c], key, c => { this.chords = this.chords.slice(); this.chords[+b.dataset.c] = c; this.paint(); this.hear(); }));
    const s = $('[data-s]', e); if (s) s.onclick = () => { this.chords = SNotes.suggest(this.filled(), this.bars, key, this.meter()); this.paint(); this.hear(); };
    $('#pHear').onclick = () => this.hear(); $('#pKeep').onclick = () => this.keep();
  },
  edit(k) {
    const n = this.notes[this.sel], f = this.filled().find(x => x.src === n), L = [0.5, 1, 1.5, 2, 3, 4], busy = b => b < 0 || b >= this.bars * this.meter() || this.notes.some(x => x !== n && Math.abs(x.beat - b) < 0.01);
    if (k === 'up') { n.s++; n.shift = 0; } else if (k === 'down') { n.s--; n.shift = 0; } else if (k === 'acc') n.shift = n.shift === 0 ? 1 : n.shift === 1 ? -1 : 0;
    else if (k === 'del') { this.notes.splice(this.sel, 1); this.sel = -1; if (!this.notes.length) this.notes = null; }
    else if (k === 'early' || k === 'late') { const b = n.beat + (k === 'late' ? 0.5 : -0.5); if (busy(b)) { UI.toast('There is already a note there.', 1500); return; } n.beat = b; }
    else { const i = L.indexOf(f.dur) + (k === 'long' ? 1 : -1); if (L[i]) n.len = L[i]; const g = this.filled().find(x => x.src === n); if (k === 'long' && g.dur === f.dur) { n.len = f.dur; UI.toast('The next note or the bar line is in the way.', 1800); return; } }
    this.paint(); if (n && 'up down acc'.indexOf(k) >= 0) this.ping(n);
  },
  ping(n) { const m = keyCtx(this.key(), this.home()).spell(n.s, n.shift).midi; Snd.safe(c => Voice.epiano(m, c.currentTime + 0.005, 0.5, 0.25, Snd.sfx)); },
  setPitch(m) { const st = SNotes.toStep(m, this.key(), this.home()); if (st) { Object.assign(this.notes[this.sel], st); this.paint(); } },
  hear() { if (this.notes) { Studio.bpm = this.tempo; Studio.phrase(this.phrase(), this.song(), this.r, $('#pP')); } },
  keep() {
    Studio.halt();
    if (this.target) { const T = this.target; SongDesk.put(T, this.notes, this.chords); this.target = null; this.notes = null; UI.toast('The song has your melody now.', 2500); Studio.tab = 'songs'; SongDesk.id = T.id; Studio.render(); return; }
    const p = Phrasebook.store(this.phrase()); p.by = 'me';
    if (!Phrasebook.build(p, this.key())) { UI.toast('This phrase does not fit the staff at this level yet. Move the highest or lowest note.', 5000); return; }
    Studio.d.phrases.push(p); Studio.save(); this.notes = null; this.sel = -1; this.chords = null; UI.toast(`Saved. It can now show up in ${Studio.world.name} battles.`, 2500); Studio.render();
  }
};

function chordPicker(cur, key, cb) {
  const parts = cur.split(' '); let half = parts.length > 1 ? 0 : -1;   // -1: one chord for the whole bar
  const draw = () => {
    const o = UI.overlay(`<h2>Chord</h2><div class="chips"><button class="btn small${half < 0 ? ' gold' : ''}" data-h="-1">Whole bar</button><button class="btn small${half === 0 ? ' gold' : ''}" data-h="0">First half</button><button class="btn small${half === 1 ? ' gold' : ''}" data-h="1">Second half</button></div>
      <p>${parts.map(x => SNotes.chordName(x, key)).join(' then ')}</p><div class="chips">${SNotes.PICK[KEYS[key].mode].map(c => `<button class="btn" data-c="${c}">${SNotes.chordName(c, key)}</button>`).join('')}</div><div class="row-end"><button class="btn gold" id="cpOk">Done</button></div>`);
    $$('[data-h]', o).forEach(b => b.onclick = () => { half = +b.dataset.h; if (half < 0) parts.length = 1; else if (parts.length < 2) parts.push(parts[0]); draw(); });
    $$('[data-c]', o).forEach(b => b.onclick = () => {
      const c = parseChord(b.dataset.c, key); Snd.safe(x => c.pcs.forEach(pc => Voice.epiano(60 + mod(pc, 12), x.currentTime + 0.01, 0.9, 0.12, Snd.sfx)));
      if (half < 0) parts[0] = b.dataset.c; else { parts[half] = b.dataset.c; if (half === 0) half = 1; } draw();
    });
    $('#cpOk', o).onclick = () => { UI.closeOverlay(); cb(parts[1] === parts[0] ? parts[0] : parts.join(' ')); };
  }; draw();
}

/* ==== 3. SONGS: the band's own tunes, bar by bar ==== */
const SongDesk = {
  id: 'meadow_battle', sel: null,
  /* the music styles a phrase can have (bands have their own names in KITS) */
  STYLE_NAMES: { classical: 'Classical', pentatonic: 'Japanese fusion', jazz: 'Jazz', rock: 'Rock', latin: 'Latin', baroque: 'Baroque', chip: 'Chiptune' },
  own() { return Studio.d.songs[this.id]; },
  edit() { const s = BAND_SONGS[this.id], o = Studio.d.songs[this.id] = Studio.d.songs[this.id] || {}; if (!o.form) o.form = JSON.parse(JSON.stringify(s.form)); if (!o.kit) o.kit = s.kit; return o; },
  put(T, notes, chords) {
    this.id = T.id; const sec = this.edit().form[T.sec];
    sec.lead = SNotes.splice(sec.lead, sec.chords.length, T.bar, T.bars, notes, BAND_SONGS[T.id].meter || 4); chords.forEach((c, i) => { sec.chords[T.bar + i] = c; }); this.hush(sec, T.bar, T.bars); Studio.save();
  },
  /* the written second voice was made for the old tune and the old chord, so it rests in bars that were changed */
  hush(sec, bar, bars) { if (sec.counter) sec.counter = SNotes.splice(sec.counter, sec.chords.length, bar, bars, [], BAND_SONGS[this.id].meter || 4); },
  render(el) {
    const s = BAND_SONGS[this.id], key = MODES[s.mode === 'minor' ? 'minor' : 'major'];
    const opts = WORLDS.map(w => [...new Set([w.songs.battle, ...w.nodes.map(n => n.song).filter(Boolean), w.songs.boss])].map(id => `<option value="${id}">${w.name}: ${BAND_SONGS[id].title}${id === w.songs.boss ? ' (guardian)' : ''}</option>`).join('')).join('');
    el.innerHTML = `<select id="sId">${opts}</select>
      <div class="chips"><button class="btn gold" id="sPlay">Play the song</button>${this.own() ? '<button class="btn ghost" id="sReset">Back to the original</button>' : ''}</div>
      <p class="small">Band:</p><div class="chips scroll" id="sKit">${Object.keys(KITS).map(k => `<button class="btn small${k === s.kit ? ' gold' : ''}" data-k="${k}">${KITS[k].name}</button>`).join('')}</div>
      ${s.form.map((sec, i) => `<h3>Part ${sec.name}</h3><div class="bars">${sec.chords.map((c, b) => `<button class="barcard${this.sel && this.sel.sec === i && b >= this.sel.bar && b < this.sel.bar + this.sel.bars ? ' sel' : ''}" data-s="${i}" data-b="${b}"><small>bar ${b + 1}</small>${c.split(' ').map(x => SNotes.chordName(x, key)).join(' ')}</button>`).join('')}</div>`).join('')}
      <div id="sAct"></div>`;
    $('#sId').value = this.id; $('#sId').onchange = e => { this.id = e.target.value; this.sel = null; Studio.render(); };
    $('#sPlay').onclick = () => this.play();
    const r = $('#sReset'); if (r) r.onclick = () => { if (confirm('Throw away your changes to this song?')) { delete Studio.d.songs[this.id]; Studio.save(); Studio.render(); } };
    $$('#sKit [data-k]').forEach(b => b.onclick = () => { const was = Band.playing; this.edit().kit = b.dataset.k; Studio.save(); Studio.render(); if (was) this.play(); });
    $$('.barcard').forEach(b => b.onclick = () => {
      const i = +b.dataset.s, k = +b.dataset.b, q = this.sel;
      if (q && q.sec === i && k > q.bar && q.bars === 1) q.bars = k - q.bar + 1;   // a second tap picks everything in between
      else this.sel = { id: this.id, sec: i, bar: k, bars: 1 };
      const y = $('#st').scrollTop; Studio.render(); $('#st').scrollTop = y;
    });
    const a = $('#sAct'), q = this.sel;
    if (!q) { a.innerHTML = '<p class="hint">Tap a bar to change it. Tap a later bar as well to pick several.</p>'; return; }
    a.innerHTML = `<div class="chips"><button class="btn recbtn" id="sRec">Play ${q.bars > 1 ? 'these ' + q.bars + ' bars' : 'this bar'} in</button><button class="btn" id="sHear">Hear ${q.bars > 1 ? 'them' : 'it'}</button>${q.bars === 1 ? '<button class="btn" id="sCh">Change the chord</button>' : ''}<button class="btn ghost" id="sNo">Clear</button></div>`;
    $('#sRec').onclick = () => PlayIn.open(Object.assign({}, q)); $('#sHear').onclick = () => this.play(q); $('#sNo').onclick = () => { this.sel = null; Studio.render(); };
    const c = $('#sCh'); if (c) c.onclick = () => chordPicker(s.form[q.sec].chords[q.bar], key, x => { const sec = this.edit().form[q.sec]; if (sec.chords[q.bar] !== x) this.hush(sec, q.bar, 1); sec.chords[q.bar] = x; Studio.save(); Studio.render(); this.play(q); });
    a.scrollIntoView({ block: 'nearest' });
  },
  play(q) {
    if (Band.playing) { const again = this.playing !== q; Studio.halt(); this.mark(-1, -1); if (!again) { $('#sPlay').textContent = 'Play the song'; return; } }
    const s = BAND_SONGS[this.id], flat = []; s.form.forEach((sec, i) => sec.chords.forEach((c, b) => flat.push({ sec: i, bar: b })));
    const list = q ? flat.filter(x => x.sec === q.sec && x.bar >= q.bar && x.bar < q.bar + q.bars) : flat;
    this.playing = q;
    if (!Band.start({ song: s, key: MODES[s.mode === 'minor' ? 'minor' : 'major'], bpm: 96, plan: bar => bar < list.length ? { mode: 'band', form: list[bar] } : { mode: 'read', chordSyms: 'I', quiet: true } })) { UI.toast('Sound could not start. Tap the screen and try again.'); return; }
    if (!q) $('#sPlay').textContent = 'Stop';
    const go = () => { if (!Band.playing || Studio.tab !== 'songs') return; const b = Math.floor(Band.nowBeat() / (s.meter || 4)); if (b >= list.length) { Studio.halt(); this.mark(-1, -1); const p = $('#sPlay'); if (p) p.textContent = 'Play the song'; return; } if (b >= 0) this.mark(list[b].sec, list[b].bar); Studio.raf = requestAnimationFrame(go); }; go();
  },
  mark(s, b) { $$('.barcard').forEach(x => x.classList.toggle('now', +x.dataset.s === s && +x.dataset.b === b)); }
};

/* ==== 4. SEND: what I made, and one button to hand it to Claude ==== */
const Sending = {
  text() { const d = Studio.d; return 'Piano Quest Studio export. Please put this into the game for everyone (tools/import-studio.cjs).\n' + (d.notes.length ? 'My notes: ' + d.notes.join(' / ') + '\n' : '') + '```json\n' + JSON.stringify({ v: 1, phrases: d.phrases, taste: d.taste, songs: d.songs, notes: d.notes }) + '\n```'; },
  render(el) {
    const d = Studio.d, songs = Object.keys(d.songs), tastes = Object.keys(d.taste);
    el.innerHTML = `<h2>${d.phrases.length} phrase${d.phrases.length === 1 ? '' : 's'}, ${songs.length} changed song${songs.length === 1 ? '' : 's'}</h2>
      <p>The game on this device already uses them. To give them to every device, copy and paste them to Claude.</p>
      <label class="row">Use my music in the game on this device <input type="checkbox" id="xUse"${d.use ? ' checked' : ''}></label>
      <label>Anything to tell Claude about the music?<textarea id="xNote" placeholder="For example: the volcano boss should feel heavier in part B">${esc(d.notes.join('\n'))}</textarea></label>
      <div class="chips"><button class="btn gold big" id="xCopy">Copy for Claude</button></div><p class="ok" id="xMsg"></p>
      ${songs.length ? `<h3>Changed songs</h3>${songs.map(id => `<div class="mine"><span>${esc(BAND_SONGS[id].title)}</span></div>`).join('')}` : ''}${tastes.length ? `<h3>Taste</h3>${tastes.map(s => `<div class="mine"><span>${SongDesk.STYLE_NAMES[s] || s}: ${Object.keys(Judging.NAMES).filter(k => d.taste[s][k]).map(k => Judging.NAMES[k][d.taste[s][k] > 0 ? 0 : 1]).join(', ') || 'no change'}</span></div>`).join('')}` : ''}
      <h3>My phrases</h3>${d.phrases.length ? d.phrases.map((p, i) => `<div class="mine"><span>${SongDesk.STYLE_NAMES[p.style] || p.style}, ${Reading.title(Phrasebook.dials(p))}, ${p.bars} bar${p.bars > 1 ? 's' : ''}${p.by ? ', played by me' : ''}</span><button class="btn small" data-h="${i}">Hear</button><button class="btn small danger" data-x="${i}">Delete</button></div>`).join('') : '<p class="muted">Nothing yet. Start with Judge: it takes a few seconds per phrase.</p>'}`;
    const keepNote = () => { d.notes = $('#xNote').value.split('\n').map(x => x.trim()).filter(Boolean); Studio.save(); };
    $('#xNote').onchange = keepNote; $('#xUse').onchange = e => { d.use = e.target.checked; Studio.save(); };
    $('#xCopy').onclick = () => {
      keepNote(); const t = this.text(), msg = m => { $('#xMsg').textContent = m; };
      const byHand = () => { const n = $('#xNote'); n.value = t; n.focus(); n.select(); msg('This browser blocked copying. The text is selected in the box: tap Copy.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => msg('Copied. Open Claude and paste it.'), byHand); else byHand();
    };
    $$('[data-x]').forEach(b => b.onclick = () => { d.phrases.splice(+b.dataset.x, 1); Studio.save(); Studio.render(); });
    $$('[data-h]').forEach(b => b.onclick = () => { const p = d.phrases[+b.dataset.h], dl = Phrasebook.dials(p), keys = Composer.keysFor(dl.level, p.mode).concat(Object.keys(KEYS)); for (const k of keys) { const ph = Phrasebook.build(p, k); if (ph) { Studio.bpm = 84; const w = WORLDS.find(x => x.style === p.style) || WORLDS[0]; Studio.phrase(ph, BAND_SONGS[Studio.songIn(w, dl.meter)]); return; } } UI.toast('This phrase does not fit any key at its level.'); });
  }
};
UI.closeOverlay(); Studio.render();
document.addEventListener('pointerdown', () => { try { Snd.ensure(); } catch (e) {} }, true);
