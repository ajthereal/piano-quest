'use strict';
/* ---- Practice Room ---- */
const Practice = {
  sel: { stage: 1, tier: 1, bars: 1, style: 'classical' },
  /* after a lost battle: the same kind of spells, with nothing to lose */
  warmUp(w, n) { this.sel = { stage: n.stage, tier: n.tier, bars: n.bars, style: w.style, density: n.density, bpm: n.bpm, world: w.id }; this.open(true); },
  open(warm) {
    Music.stop(); Band.stop(); this.favour = null;
    if (!warm) ['density', 'bpm', 'world'].forEach(k => delete this.sel[k]);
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
        <div class="win card wide"><h3>${warm ? 'Warm up for the battle' : 'Practice spells'}</h3><p class="small">No enemy and nothing to lose.${Skill.tricky().length ? '' : ' Your tricky notes will show up here once you have played a few battles.'}</p>
          ${opt('stage', stages, s.stage)}${opt('tier', tiers, s.tier)}${opt('bars', [[1, '1 bar'], [2, '2 bars'], [4, '4 bars']], s.bars)}
          <div class="row-end">${Skill.tricky().length ? `<button class="btn" id="prTricky">My tricky notes: ${Skill.tricky().map(midiName).join(', ')}</button>` : ''}<button class="btn gold" id="prGo">Play 4 spells</button><button class="btn ghost" id="prStop">Stop</button></div>
          <div class="spell" id="spell">${spellHead()}<div class="staff-box" id="staffBox"></div></div><p id="prRes" class="small"></p></div>
      </div><div class="keys-box" id="keysBox"></div></div>`, 'practice');
    $('#prBack').onclick = () => { Play.stop(); Mic.calEnd(); (warm ? MapScreen : Title).open(); };
    $('#prMic').onclick = () => { if (Mic.state === 'on') Mic.stop(); else Mic.start(); };
    $('#prSens').oninput = e => { Store.d.sens = +e.target.value; Store.d.gateCal = null; Store.save(); Mic.applySens(); };
    $('#prCal').onclick = () => Mic.calStart((m, k) => { const el = $('#prCalMsg'); if (el) { el.textContent = m; el.className = 'small ' + (k || 'muted'); } });
    $('#prTime').onclick = () => Practice.timing();
    $$('.seg').forEach(g => $$('button', g).forEach(b => b.onclick = () => { s[g.dataset.k] = +b.dataset.v; ['density', 'bpm', 'world'].forEach(k => delete s[k]); $$('button', g).forEach(x => x.classList.toggle('gold', x === b)); }));
    $('#prGo').onclick = () => { this.favour = null; Practice.run(); };
    const tr = $('#prTricky'); if (tr) tr.onclick = () => { this.favour = Skill.tricky(); Practice.run(); };
    if (warm) { const c = $('.card.wide'), g = $('.pr-grid'); g.insertBefore(c, g.firstChild); }
    $('#prStop').onclick = () => { Play.stop(); $('#prRes').textContent = 'Stopped.'; };
    this.micInfo();
  },
  micInfo() {
    const m = $('#prMicMsg'), b = $('#prMic'); if (!m) return;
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
    const w2 = s.world ? worldById(s.world) : w, song = BAND_SONGS[w2.songs.battle], key = pickKey(s.tier, song);
    const bpm = Math.round((s.bpm ? s.bpm * 0.9 : 60 + s.tier * 6 + s.stage * 2) * (Store.d.tempo || 1));
    let left = 4, recs = [];
    $('#prRes').textContent = '';
    Play.start({
      def: { stage: s.stage, tier: s.tier, bars: s.bars, density: s.density || 0.45, style: w2.style, favour: this.favour },
      song, key, bpm, names: Store.d.names,
      onPhraseDone: (rec, st) => {
        recs.push(rec); left--;
        rec.evs.forEach(e => Skill.note(e.midis, e.grade === 'perfect' || e.grade === 'good')); Skill.played(rec.ph.beats * 60 / bpm, st.n, st.hits); Store.save();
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
