'use strict';
/* ==== PRACTICE: three doors (today, read, tricky notes) and one quiet music desk they all use ==== */
const WAYS = [['band', 'With the band'], ['wait', 'Wait for me'], ['rhythm', 'Rhythm only'], ['cover', 'Look ahead']];
const SPEEDS = [50, 56, 60, 66, 72, 80, 88, 96, 104, 112, 120];
const STYLES = [['classical', 'Classical', 'meadow_battle', 'crystal_waltz'], ['pentatonic', 'Japanese', 'bamboo_battle'], ['jazz', 'Jazz', 'jazz_battle', 'rooftop_waltz'],
  ['latin', 'Latin', 'latin_battle'], ['rock', 'Rock', 'rock_battle'], ['baroque', 'Baroque', 'baroque_boss', 'baroque_battle'], ['chip', 'Arcade', 'chip_battle']];
const Practice = {
  sel: null,
  /* the newer battle engine adds waiting, rhythm only and hiding played bars; the newer composer adds 3 beats in a bar */
  modes: () => typeof Play.concert === 'function',
  triple: () => typeof Play.concert === 'function' && !!Composer.LEVELS,
  read() {
    const s = Object.assign({ level: Skill.level(), hand: 'R', meter: 4, bars: 1, style: 'classical', bpm: 66, way: 'band' }, Store.d.practice || {});
    if (!this.modes()) s.way = 'band';
    if (!this.triple()) s.meter = 4;
    return s;
  },
  /* the hub */
  open(from) {
    Music.stop(); Band.stop(); Play.stop();
    if (from) this.from = from; else if (UI.screen !== 'practice') this.from = UI.screen === 'map' ? 'map' : 'title';
    const tricky = Skill.tricky();
    UI.show(`<div class="screen pc pc-hubscreen safe">
      <div class="topbar"><button class="btn small ghost" id="prBack">${pxIcon('back')}Back</button><h1>Practice</h1>${UI.micChip()}</div>
      <div class="pc-doors">
        <button class="pc-door win" id="dToday">${pxIcon('star')}<span><b>Today</b><span>Five minutes. Five short pieces made for you.</span><em>${Daily.weekText()}</em></span></button>
        <button class="pc-door win" id="dRead">${pxIcon('book')}<span><b>Read</b><span>Choose the level, the hand and the speed.</span><em>${Road.title(this.read())}</em></span></button>
        <button class="pc-door win" id="dTricky">${pxIcon('bang')}<span><b>Tricky notes</b><span>Work on the notes that still slip away.</span><em>${tricky.length ? tricky.map(midiName).join(', ') : 'None right now'}</em></span></button>
      </div>
      <div class="pc-foot"><button class="btn small ghost pc-setup" id="dSetup">${pxIcon('mic')}Microphone and timing</button><button class="btn small ghost pc-setup" id="dLesson">${pxIcon('note')}First lesson</button></div></div>`, 'practice');
    // the bard and the kitten keep you company where the cards leave them room
    const guests = () => { const d = $('.pc-hubscreen .pc-doors'), a = Stage.actors.hero, k = Stage.actors.pet; if (!d || !a) return; const low = Math.max(...[...d.children].map(x => x.getBoundingClientRect().bottom)), on = 208 * Stage.px - 50 * Stage.px > low - $('.pc').getBoundingClientRect().top; a.alpha = on ? 1 : 0; if (k) k.alpha = on ? 1 : 0; };
    Road.backdrop($('.pc'), this.scene(), { dim: 0.25, onResize: guests });
    Road.bard(226); Stage.actor('pet', { spr: 'kitten', layer: 3, x: 268 }); guests(); setTimeout(guests, 60);
    $('#prBack').onclick = () => { Mic.calEnd(); (this.from === 'map' ? MapScreen : Title).open(); };
    $('#dToday').onclick = () => { Snd.fx('tap'); Daily.open(); };
    $('#dRead').onclick = () => { Snd.fx('tap'); this.readDesk(); };
    $('#dTricky').onclick = () => { Snd.fx('tap'); this.trickyDesk(); };
    $('#dLesson').onclick = () => { Snd.fx('tap'); Lesson.replay(); };
    $('#dSetup').onclick = () => this.setup();
  },
  scene() { const w = worldById(Store.d.at.w); return w.id + '1'; },
  /* the microphone and timing cards live in the setup screen; this is a small one until that screen is there */
  setup() {
    if (typeof Setup !== 'undefined' && Setup.open) { Setup.open(); return; }
    const o = UI.overlay(`<h2>Microphone and timing</h2>
      <p id="prMicMsg"></p><button class="btn gold small" id="prMic">Turn on the mic</button>
      <div class="pc-live"><b id="prNote">--</b><div id="prStaff"></div></div><div class="pc-lvl"><i id="prLvl"></i></div><p class="muted small" id="prFreq">Play one note on the piano.</p>
      <label class="row">Soft piano <input type="range" id="prSens" min="1" max="10" step="1" value="${Store.d.sens}"> Loud room</label>
      <button class="btn small" id="prCal">Softest note check</button><p class="muted small" id="prCalMsg">If soft notes are missed, play your softest note 5 times here.</p>
      <button class="btn small" id="prTime">Start timing check</button><p class="muted small" id="prTimeMsg">Delay now: ${Store.d.lat} ms</p>
      <div class="row-end"><button class="btn gold" id="prOk">Done</button></div>`, 'pc-mic');
    $('#prMic', o).onclick = () => { if (Mic.state === 'on') Mic.stop(); else Mic.start(); };
    $('#prSens', o).oninput = e => { Store.d.sens = +e.target.value; Store.d.gateCal = null; Store.save(); Mic.applySens(); };
    $('#prCal', o).onclick = () => Mic.calStart((m, k) => { const el = $('#prCalMsg'); if (el) { el.textContent = m; el.className = 'small ' + (k || 'muted'); } });
    $('#prTime', o).onclick = () => Practice.timing();
    $('#prOk', o).onclick = () => { Mic.calEnd(); UI.closeOverlay(); };
    this.lastKey = undefined; this.micInfo();
  },
  micInfo() {
    const m = $('#prMicMsg'), b = $('#prMic'); if (!m || !b) return;
    m.textContent = Mic.state === 'on' ? 'The mic is on. Play a note and watch the name below.' : Mic.state === 'err' ? Mic.msg : Mic.state === 'ask' ? 'Tap Allow when asked for the microphone.' : 'The mic is off.';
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
    const msg = $('#prTimeMsg'); if (!msg) return;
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
      Store.d.lat = lat; Store.save(); msg.textContent = `Saved. Delay is now ${lat} ms.`; msg.className = 'small ok';
    }, (0.3 + 12 * spb + 0.6) * 1000);
  },

  /* ---- Read: free practice ---- */
  readDesk() {
    const s = this.sel = this.read();
    const seg = (k, vals) => `<div class="pc-seg" data-k="${k}">${vals.map(v => `<button data-v="${v[0]}" class="${String(v[0]) === String(s[k]) ? 'on' : ''}">${v[1]}</button>`).join('')}</div>`;
    const row = (label, html, note) => `<div class="pc-row"><span class="pc-lab">${label}</span>${html}${note ? `<span class="pc-note" id="pcNote_${note}"></span>` : ''}</div>`;
    const hands = ['R', 'L', 'A', 'B'].filter(h => h !== 'A' || Composer.HANDS);
    const panel = `${row('Level', seg('level', [1, 2, 3, 4, 5, 6].map(i => [i, i])), 'level')}
      ${row('Hand', seg('hand', hands.map(h => [h, { R: 'Right', L: 'Left', A: 'Take turns', B: 'Together' }[h]])))}
      ${this.triple() ? row('Beats in a bar', seg('meter', [[4, 4], [3, 3]])) : ''}
      ${row('How long', seg('bars', [[1, '1 bar'], [2, '2 bars'], [4, '4 bars']]))}
      ${row('Band', `<select id="pcStyle" aria-label="Style of the band">${STYLES.map(x => `<option value="${x[0]}">${x[1]}</option>`).join('')}</select>`)}
      ${row('Speed', `<div class="pc-speed"><button id="pcSlow" aria-label="Slower">−</button><span id="pcBpm"></span><button id="pcFast" aria-label="Faster">+</button></div>`)}
      ${this.modes() ? row('Way to read', seg('way', WAYS)) : ''}`;
    this.desk({
      title: 'Read', back: () => this.open(), panel, runs: () => [this.readRun()], again: 'Play 4 more'
    });
    $('#pcStyle').value = s.style;
    const paint = () => {
      $('#pcNote_level').textContent = Road.levelName(+s.level);
      $('#pcBpm').textContent = `${Road.tempoWord(s.bpm)}, ${s.bpm}`;
      $('#pcSummary').textContent = `${Road.title(s)} · ${s.bars === 1 ? '1 bar' : s.bars + ' bars'} · ${s.bpm}`;
    };
    const keep = () => { Store.d.practice = s; Store.save(); paint(); this.stopped('Ready when you are.'); };
    $$('.pc-seg').forEach(g => $$('button', g).forEach(b => b.onclick = () => { const k = g.dataset.k, v = b.dataset.v; s[k] = k === 'hand' || k === 'way' ? v : +v; $$('button', g).forEach(x => x.classList.toggle('on', x === b)); keep(); }));
    $('#pcStyle').onchange = e => { s.style = e.target.value; keep(); };
    const speed = d => { let i = 0; SPEEDS.forEach((v, k) => { if (v <= s.bpm) i = k; }); s.bpm = SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, i + d))]; keep(); };
    $('#pcSlow').onclick = () => speed(-1); $('#pcFast').onclick = () => speed(1);
    paint();
  },
  /* one setting turned into something Play can run */
  run(d, o) {
    o = o || {};
    const st = STYLES.find(x => x[0] === (o.style || 'classical')) || STYLES[0], meter = d.meter || 4;
    const song = BAND_SONGS[meter === 3 ? st[3] || 'crystal_waltz' : st[2]];
    const tier = Road.tierOf(d.level, d.hand), bpm = Math.round(o.bpm || 56 + d.level * 6);
    return {
      cfg: { def: Road.def(d, o.style || 'classical', { favour: o.favour, stage: o.stage || (d.level <= 1 ? 1 : 2) }), song, key: d.key && KEYS[d.key] ? d.key : Road.keyFor(d.level, tier, song), bpm, names: Store.d.names, mode: o.way === 'wait' || o.way === 'rhythm' ? o.way : 'band', cover: o.way === 'cover', finger: d.level <= 1 },
      n: o.n || 4, label: o.label || ''
    };
  },
  readRun() { const s = this.sel; return this.run({ level: +s.level, hand: s.hand, meter: s.meter, bars: s.bars }, { style: s.style, bpm: s.bpm, way: s.way }); },

  /* ---- Tricky notes ---- */
  trickyNotes() { return Skill.list().filter(x => x.seen >= 3 && x.acc < 0.8).sort((a, b) => a.acc - b.acc).slice(0, 6).map(x => x.midi); },
  /* notes on a staff, for pictures that are not a phrase */
  noteRow(midis, clef, names) {
    const map = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
    const notes = midis.map((m, i) => { const [l, a] = map[m % 12]; return { d: (Math.floor(m / 12) - 1) * 7 + l, alter: a, midi: m, dur: 1, beat: i, bar: Math.floor(i / 4), sign: a ? '#' : '', ev: 'p' + clef + i, hand: clef === 'bass' ? 'L' : 'R' }; });
    const bars = Math.max(1, Math.ceil(notes.length / 4));
    return Staff.render({ key: 'C', clef, bars, rh: clef === 'bass' ? [] : notes, lh: clef === 'bass' ? notes : [] }, { perRow: bars, time: false, names: names, beat: 42, endBar: false }).svg;
  },
  /* a tick, a dot or a cross under every note, so colour is never the only sign */
  markRow(box, clef, marks) {
    const svg = $('svg', box); if (!svg) return;
    const v = svg.getAttribute('viewBox').split(' ').map(Number), y = v[3] + 4;
    svg.setAttribute('viewBox', `0 0 ${v[2]} ${v[3] + 22}`);
    const paths = { good: `<path d="M-8 0l5 5 11-11" fill="none" stroke="#146c30" stroke-width="4"/>`, half: `<circle r="6" fill="#c77a12"/>`, bad: `<path d="M-6-6l12 12M6-6l-12 12" fill="none" stroke="#b01c33" stroke-width="4"/>` };
    marks.forEach((m, k) => {
      const el = $('.evp' + clef + k, svg), halo = el && $('.halo', el); if (!halo) return;
      el.classList.add(m);
      svg.insertAdjacentHTML('beforeend', `<g transform="translate(${halo.getAttribute('cx')} ${y})">${paths[m]}</g>`);
    });
  },
  /* what to practise for these notes: the hand that reads them and a level that reaches them */
  setFor(midis) {
    const low = midis.filter(m => m < 60), high = midis.filter(m => m >= 60);
    const hand = !low.length ? 'R' : !high.length ? 'L' : 'B';
    const R = [[60, 67], [60, 74], [60, 77], [57, 79], [57, 83], [55, 84]], L = [[48, 55], [43, 55], [40, 60], [38, 64], [36, 64], [36, 65]];
    let level = 1;
    midis.forEach(m => { const t = m >= 60 ? R : L, k = t.findIndex(r => m >= r[0] && m <= r[1]); level = Math.max(level, k < 0 ? 6 : k + 1); });
    return { level, hand, meter: 4, bars: 1 };
  },
  trickyDesk(midis, from) {
    const t = midis && midis.length ? midis : this.trickyNotes();
    if (!t.length) {
      const o = UI.overlay(`<h2>No tricky notes</h2><p>${Skill.list().length ? 'Every note you have met is going well. Try Read at a higher level.' : 'Play a few battles or pieces first. The notes that slip away will wait for you here.'}</p><div class="row-end"><button class="btn gold" id="tnOk">Got it</button></div>`);
      $('#tnOk', o).onclick = () => UI.closeOverlay(); return;
    }
    const low = t.filter(m => m < 60).sort((a, b) => a - b), high = t.filter(m => m >= 60).sort((a, b) => a - b);
    const panel = `<p class="pc-tnames">${t.map(m => `<b>${midiName(m)}</b>`).join(' ')}</p>
      <div class="pc-tstaff">${high.length ? this.noteRow(high, 'treble', true) : ''}${low.length ? this.noteRow(low, 'bass', true) : ''}</div>
      <p class="muted small">Say each name, find it on the piano, then press Play.</p>`;
    this.desk({
      title: 'Tricky notes', back: from || (() => this.open()), panel, again: 'Play 4 more', intro: 'Say each note, find it, then press Play.',
      preview: `<div class="pc-phone"><div class="pc-tstaff">${high.length ? this.noteRow(high, 'treble', true) : ''}${low.length ? this.noteRow(low, 'bass', true) : ''}</div></div><p class="pc-empty pc-pad">Press Play and your music appears here.</p>`,
      runs: () => [this.run(this.setFor(t), { favour: t, bpm: 60, stage: 1 })]
    });
    $('#pcSummary').textContent = 'Tricky notes: ' + t.map(midiName).join(', ');
    $('.pc-desk').classList.add('fixed');
  },

  /* ---- after a lost battle, or from a battle card: the same kind of reading, with nothing to lose ---- */
  warmUp(w, n) {
    const d = Road.dials(n), back = () => MapScreen.open(w.id);
    this.from = 'map';
    this.desk({
      title: 'Warm up', back, again: 'Play 4 more', scene: w.id + (n.area + 1),
      panel: `<h3>Before ${ENEMIES[n.enemy].name}</h3><p>${Road.title(d)}</p><p class="pc-tags">${Road.chips(d).map(t => `<span>${t}</span>`).join('')}</p><p class="muted small">A little slower than the battle. Nothing to lose.</p><button class="btn small gold" id="pcFight">Back to the road</button>`,
      runs: () => [this.run(d, { style: w.style, bpm: Math.round(n.bpm * (Store.d.tempo || 1) * 0.85), stage: n.stage })]
    });
    $('#pcSummary').textContent = `${ENEMIES[n.enemy].name}: ${Road.title(d)}`;
    $('#pcFight').onclick = () => { Play.stop(); back(); };
    $('.pc-desk').classList.add('fixed');
  },

  /* ---- the desk: settings on one side, the sheet on the other ----
     o: { title, back, panel, runs() -> [{ cfg, n, label }], again, scene, onDone(results), auto } */
  desk(o) {
    Music.stop(); Band.stop(); Play.stop(); UI.closeOverlay();
    this.o = o; this.tok = (this.tok || 0) + 1;
    UI.show(`<div class="screen pc safe">
      <div class="topbar"><button class="btn small ghost" id="prBack">${pxIcon('back')}Back</button><h1>${o.title}</h1>${UI.micChip()}</div>
      <div class="pc-desk${o.panel ? '' : ' alone'}">
        ${o.panel ? `<div class="pc-side"><button class="pc-fold" id="pcFold"><span id="pcSummary"></span><em>Change</em></button><div class="pc-panel win">${o.panel}</div></div>` : ''}
        <div class="pc-main">
          <p class="pc-coach plate" id="pcCoach" aria-live="polite">${o.intro || 'Look before you play: the first note, the key, the shape.'}</p>
          <div class="pc-sheet win spell" id="spell">${spellHead()}<div class="staff-box" id="staffBox">${o.preview || '<p class="pc-empty">Press Play and your music appears here.</p>'}</div></div>
          <div class="pc-btns"><p class="pc-res" id="pcRes" aria-live="polite"></p><span class="dots" id="pcDots"></span><button class="btn ghost" id="prStop" hidden>Stop</button><button class="btn gold big" id="prGo">Play</button></div>
        </div></div>
      <div class="keys-box" id="keysBox"></div></div>`, 'practice');
    Road.backdrop($('.pc'), o.scene || this.scene(), { dim: 0.45 });
    $('#prBack').onclick = () => { this.tok++; Play.stop(); o.back(); };
    $('#prGo').onclick = () => this.start();
    $('#prStop').onclick = () => this.stopped('Stopped. Press Play to start again.');
    const f = $('#pcFold'); if (f) f.onclick = () => { const d = $('.pc-desk'); if (Play.active) this.stopped('Stopped. Press Play to start again.'); d.classList.toggle('show-panel'); };
    Play.clef = null; Play.keysVisible();
  },
  stopped(msg) {
    this.tok++; Play.stop();
    const d = $('.pc-desk'); if (d) d.classList.remove('playing');
    const go = $('#prGo'); if (go) { go.hidden = false; $('#prStop').hidden = true; $('#pcRes').textContent = msg || ''; $('#pcRes').className = 'pc-res'; }
  },
  start() {
    Mic.calEnd(); Snd.ensure(); Play.stop();
    const runs = this.o.runs(), tok = ++this.tok, results = [];
    const total = runs.reduce((a, r) => a + r.n, 0);
    const d = $('.pc-desk'); d.classList.add('playing'); d.classList.remove('show-panel');
    $('#staffBox').innerHTML = '<p class="pc-empty">Get ready. Listen to the band first.</p>';
    $('#prGo').hidden = true; $('#prStop').hidden = false; $('#pcRes').textContent = '';
    const dots = () => { const el = $('#pcDots'); if (el) el.innerHTML = total > 1 ? Array.from({ length: total }, (_, i) => `<i class="${i < results.length ? 'on' : ''}"></i>`).join('') : ''; };
    const say = (t, err) => { const el = $('#pcRes'); if (el) { el.textContent = t; el.className = 'pc-res' + (err ? ' err-text' : ''); } };
    const alive = () => this.tok === tok && UI.screen === 'practice';
    const finish = () => {
      if (!alive()) return;
      this.stopped(''); $('#prGo').textContent = this.o.again || 'Play again';
      const all = results.reduce((a, r) => ({ n: a.n + r.n, hits: a.hits + r.hits }), { n: 0, hits: 0 });
      say(`Done! ${Math.round(all.hits)} of ${all.n} notes right.`);
      if (this.o.onDone) this.o.onDone(results);
    };
    const go = k => {
      if (!alive()) return;
      const r = runs[k]; let left = r.n;
      if (r.label) $('#pcCoach').textContent = r.label;
      Play.start(Object.assign({}, r.cfg, {
        onShow: rec => { const c = $('#pcCoach'); if (c && alive()) c.textContent = (r.label ? r.label + ' ' : '') + this.look(rec.ph); },
        onJudge: () => {},
        onPhraseDone: (rec, st) => {
          if (!alive() || left <= 0) return;
          const prob = Play.problem(st);
          if (prob) { this.stopped(''); say(prob, true); return; }
          left--;
          const tip = this.after(rec, st);
          this.remember(rec); Store.save();
          results.push({ n: st.n, hits: st.hits, acc: st.acc, tip, key: rec.ph.key, hand: r.cfg.def.hand, level: r.cfg.def.level, label: r.label }); dots();
          say(`${Math.round(st.hits)} of ${st.n} notes. ${tip}`);
          if (left <= 0) setTimeout(() => {
            if (!alive()) return;
            Play.stop();
            if (k + 1 < runs.length) setTimeout(() => go(k + 1), 2200); else finish();
          }, 500);
        },
        onFail: m => { this.stopped(''); say(m, true); },
        onAbort: m => { this.stopped(''); say(m || 'Paused. Press Play to go on.'); }
      }));
      Play.keysVisible();
    };
    dots(); go(0);
  },
  /* before playing: what to look for */
  look(ph) {
    if (typeof Coach !== 'undefined' && Coach.look) { const c = Coach.look(ph); return [c.start, c.key, c.move].filter(Boolean).join('. ') + '.'; }
    const ev = ph.events[0]; if (!ev) return '';
    const notes = (ph.clef === 'bass' ? ph.lh : ph.rh).filter(n => !n.rest);
    let jump = 0; notes.forEach((n, i) => { if (i) jump = Math.max(jump, Math.abs(n.d - notes[i - 1].d)); });
    const k = KEYS[ph.key], sig = k.sig ? ` ${keyLabel(ph.key)}: watch the ${k.sig > 0 ? 'sharps' : 'flats'}.` : '';
    return `Start on ${ev.midis.map(m => midiName(m).replace(/\d/, '')).join(' and ')}.${sig} ${jump <= 1 ? 'Step by step.' : jump === 2 ? 'Steps and skips.' : 'There is a jump, look for it.'}`;
  },
  /* after playing: one short, true thing */
  after(rec, st) {
    if (typeof Coach !== 'undefined' && Coach.after) return Coach.after(rec, st);
    const bad = rec.evs.filter(e => e.grade === 'miss' || e.grade === 'wrong' || e.grade === 'half');
    if (bad.length) return `Look again at ${midiName(bad[0].midis[0]).replace(/\d/, '')} before you play it.`;
    const late = rec.evs.filter(e => e.dt > 90).length, early = rec.evs.filter(e => e.dt < -90).length, half = rec.evs.length / 2;
    return late > half ? 'All the right notes, a little late. Read one note ahead.' : early > half ? 'All the right notes, a little early. Let the beat come to you.' : 'Every note right, and in time.';
  },
  /* small counts for the progress page: timing, keys, rhythm words */
  remember(rec) {
    const m = Store.d.mine = Store.d.mine || { time: [0, 0, 0, 0], keys: {}, rhythm: {} };
    const add = (o, k, ok) => { const r = o[k] = o[k] || [0, 0]; r[0]++; if (ok) r[1]++; };
    rec.evs.forEach(e => {
      const ok = e.grade === 'perfect' || e.grade === 'good';
      add(m.keys, rec.ph.key, ok);
      const n = e.refs && (e.refs[0][0] === 'R' ? rec.ph.rh : rec.ph.lh)[+e.refs[0].slice(1)];
      if (n) add(m.rhythm, String(n.dur), ok);
      if (ok) { m.time[0]++; if (e.grade === 'perfect') m.time[1]++; else if (e.dt < 0) m.time[2]++; else m.time[3]++; }
    });
  }
};
