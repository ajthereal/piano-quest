/* ==== SETUP: "How will you play?" Real piano (mic), digital piano (MIDI) or keys on the screen. Every step can be skipped. ==== */
'use strict';
const PIANO_ART = {
  mic: '<rect x="6" y="6" width="34" height="34" fill="#5b3a29"/><rect x="9" y="9" width="28" height="9" fill="#8a5a3c"/><rect x="9" y="22" width="28" height="9" fill="#fbf5e4"/><path d="M13 22h3v5h-3zM19 22h3v5h-3zM28 22h3v5h-3z" fill="#17122b"/><path d="M8 40h4v4H8zM34 40h4v4h-4z" fill="#3a2417"/><path d="M46 12h4v4h-4zM50 16h4v12h-4zM46 28h4v4h-4zM55 8h4v4h-4zM59 12h4v20h-4zM55 32h4v4h-4z" fill="#ffcf5c"/>',
  midi: '<rect x="4" y="22" width="44" height="18" fill="#2c2456"/><rect x="7" y="28" width="38" height="10" fill="#fbf5e4"/><path d="M11 28h3v6h-3zM17 28h3v6h-3zM26 28h3v6h-3zM32 28h3v6h-3zM38 28h3v6h-3z" fill="#17122b"/><path d="M34 14h4v8h-4zM34 10h18v4H34zM52 10h4v14h-4z" fill="#5cc8ff"/><rect x="48" y="24" width="12" height="12" fill="#b9aee0"/><path d="M51 36h2v4h-2zM55 36h2v4h-2z" fill="#ffcf5c"/>',
  keys: '<rect x="8" y="4" width="48" height="40" fill="#17122b"/><rect x="11" y="7" width="42" height="34" fill="#3a2d6b"/><rect x="14" y="22" width="36" height="16" fill="#fbf5e4"/><path d="M19 22h4v9h-4zM28 22h4v9h-4zM41 22h4v9h-4z" fill="#17122b"/><path d="M22 38v-7M31 38v-7M37 38V22M44 38v-7" stroke="#b9aee0" stroke-width="1"/><path d="M24 12h3v5h-3zM27 12h6v2h-6zM22 15h3v4h-3z" fill="#ffcf5c"/>'
};
const Setup = {
  o: {},
  canMidi() { return typeof Midi !== 'undefined' && Midi.state !== 'none'; },
  /* the iPad app can open Apple's list of Bluetooth pianos */
  app() { return !!(window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.PQMidi); },
  btButton() { return this.app() ? '<button class="btn small" data-bt>Connect a Bluetooth piano</button>' : ''; },
  bindBt(root) {
    const b = $('[data-bt]', root); if (!b) return;
    const sorry = () => UI.toast('The list of Bluetooth pianos could not open. Please try again.', 6000);
    b.onclick = () => { Snd.fx('tap'); try { Capacitor.Plugins.PQMidi.pair().catch(sorry); } catch (e) { sorry(); } };
  },
  /* o: { next(), back(), first } */
  open(o) { this.o = o || this.o; this.how(); },
  /* the common frame: the bard above, one window below */
  frame(title, body, step) {
    this.stop();
    UI.show(`<div class="screen pq setup"><div class="topbar"><button class="btn small ghost" id="suBack">${step ? 'Back' : this.o.first ? 'Skip' : 'Done'}</button><h2 class="bar-title">Your piano</h2>${UI.micChip()}</div>
      <div class="p-arena"></div><div class="win panel">${title ? `<h2>${title}</h2>` : ''}${body}</div></div>`, 'setup');
    $('#suBack').onclick = () => { Snd.fx('tap'); if (step) this.how(); else this.leave(); };
    const st = $('#suStaff'); if (st) this.staff(st, null);
    Paint.mount({
      scene: 'meadow2', span: 200, cover: true, place: () => {
        const b = $('.p-arena').getBoundingClientRect(), r = Paint.root.getBoundingClientRect();
        if (b.height < 40 * Stage.px) return;   // no room on a short screen
        this.hero = Paint.at('hero', b.left - r.left + b.width / 2, b.bottom - r.top - 10, { spr: heroBattleId() });
      }
    });
  },
  stop() { clearInterval(this.poll); clearTimeout(this.timer); Mic.onNote = null; if (typeof Midi !== 'undefined') Midi.onNote = null; },
  leave() { this.stop(); Mic.calEnd(); (this.o.next || (() => Title.open()))(); },
  input(v) { Store.d.input = v; Store.d.keys = v === 'keys' ? 'always' : 'auto'; Store.save(); },

  how() {
    const card = (id, name, about) => `<button class="way${Store.d.input === id && !this.o.first ? ' on' : ''}" data-way="${id}"><svg viewBox="0 0 64 48" shape-rendering="crispEdges" aria-hidden="true">${PIANO_ART[id]}</svg><b>${name}</b><small>${about}</small></button>`;
    this.frame('How will you play?', `<div class="ways">
        ${card('mic', 'Real piano', 'The game listens with the microphone')}
        ${this.canMidi() ? card('midi', 'Digital piano', 'With a cable or Bluetooth') : ''}
        ${card('keys', 'Keys on the screen', 'No piano needed')}</div>
      <label class="row phones"><span><b>Headphones on?</b><small>Then the band can play while you do.</small></span><input type="checkbox" id="suPhones" ${Store.d.phones ? 'checked' : ''}></label>`);
    $('#suPhones').onchange = e => { Store.d.phones = e.target.checked; Store.save(); Snd.fx('tap'); };
    $$('[data-way]').forEach(b => b.onclick = () => {
      Snd.fx('tap'); const w = b.dataset.way; this.input(w);
      if (w === 'mic') this.askMic(); else if (w === 'midi') this.midi(); else { Mic.stop(); this.keys(); }
    });
  },
  useKeys() { this.input('keys'); Mic.stop(); this.keys(); },

  /* ---- real piano ---- */
  askMic() {
    if (Mic.state === 'on') { this.hear(); return; }
    this.frame('Can I listen?', `<p>I need the microphone to hear your piano. The sound never leaves this device and is never saved.</p>
      <p class="err-text" id="suErr" role="alert"></p>
      <div class="row-end"><button class="btn ghost" id="suKeys">Use keys on the screen</button><button class="btn gold" id="suMic">Turn on the mic</button></div>`, 1);
    const paint = () => {
      const e = $('#suErr'), b = $('#suMic'); if (!e) return;
      if (Mic.state === 'on') { this.hear(); return; }
      e.textContent = Mic.state === 'err' ? Mic.msg : '';
      b.textContent = Mic.state === 'ask' ? 'Tap Allow' : Mic.state === 'err' ? 'Try again' : 'Turn on the mic';
    };
    $('#suMic').onclick = () => { Snd.fx('tap'); Mic.start(); paint(); };
    $('#suKeys').onclick = () => this.useKeys();
    this.poll = setInterval(paint, 150); paint();
  },
  noteBox() { return '<div class="note-test"><div class="nt-staff" id="suStaff"></div><div class="nt-name"><b id="suNote">?</b><span class="nt-tick" id="suTick">' + pxIcon('check') + '</span></div></div>'; },
  /* one note, cut close around the staff so that it reads large */
  staff(el, m) {
    el.innerHTML = Staff.single(m);
    const svg = $('svg', el); if (!svg) return;
    const b = svg.getBBox(); if (b.width) svg.setAttribute('viewBox', `${b.x - 8} ${b.y - 12} ${b.width + 16} ${b.height + 24}`);
  },
  showNote(m) {
    const s = $('#suStaff'); if (!s) return;
    this.staff(s, m); $('#suNote').textContent = midiName(m); $('#suTick').classList.add('on');
    const b = $('#suNext'); if (b) { b.textContent = 'Next'; b.classList.add('gold'); }
    if (this.hero) { this.hero.hop(8); FX.notes(this.hero, 1); }
  },
  hear() {
    this.frame('Play any note', `${this.noteBox()}<p class="muted" id="suHint">I will show you the note I hear.</p>
      <div class="row-end"><button class="btn ghost" id="suKeys">Use keys instead</button><button class="btn" id="suNext">Skip</button></div>`, 1);
    $('#suKeys').onclick = () => this.useKeys();
    $('#suNext').onclick = () => { Snd.fx('tap'); this.clicks(); };
    Mic.resetEar(); Mic.onNote = m => { this.showNote(m); const h = $('#suHint'); if (h) h.textContent = 'I heard you! Try another, or go on.'; };
    const t0 = performance.now();
    this.poll = setInterval(() => {
      const h = $('#suHint'); if (!h) return;
      if (Mic.state === 'err') { h.textContent = Mic.msg; h.className = 'err-text'; }
      else if (performance.now() - t0 > 9000 && !$('#suTick').classList.contains('on')) h.textContent = 'I cannot hear a note yet. Play louder, or move closer to the piano.';
    }, 500);
  },
  clicks() {
    this.frame('Play along with 8 clicks', `<p id="suMsg">You will hear 4 clicks to get ready. Then play any note on each of the next 8.</p>
      <div class="beat-dots" id="suDots">${'<i></i>'.repeat(8)}</div>
      <div class="row-end"><button class="btn ghost" id="suSkip">Skip</button><button class="btn gold" id="suGo">Start</button></div>`, 1);
    $('#suSkip').onclick = () => { Snd.fx('tap'); this.done(); };
    $('#suGo').onclick = () => this.timing();
  },
  /* the same measuring as the Practice Room: how late does this device hear a note played on a click? */
  timing() {
    const msg = $('#suMsg'), go = $('#suGo');
    const say = (t, cls) => { msg.textContent = t; msg.className = cls || ''; };
    if (Mic.state !== 'on') return say('The mic is off. Tap the mic button at the top, then try again.', 'err-text');
    const c = Snd.safe(x => x); if (!c) return say('Sound could not start. Tap Start again.', 'err-text');
    Music.stop(); Band.stop();
    const spb = 0.75, start = c.currentTime + 0.3, clicks = [], offs = [];
    for (let b = 0; b < 12; b++) { const t = start + b * spb; if (b < 4) Snd.snap(t); else { Snd.hat(t, true); clicks.push(Snd.perfAt(t)); } }
    go.disabled = true; say('Get ready: 4 clicks, then play.'); $$('#suDots i').forEach(d => d.className = '');
    Mic.resetEar();
    Mic.onNote = (m, t) => {
      const raw = t + (Store.d.lat || 0); let best = 0;
      clicks.forEach((ck, i) => { if (Math.abs(raw - ck) < Math.abs(raw - clicks[best])) best = i; });
      if (Math.abs(raw - clicks[best]) < 350) { offs.push(raw - clicks[best]); const d = $$('#suDots i')[best]; if (d) d.className = 'on'; say('I hear you.'); }
    };
    this.timer = setTimeout(() => {
      Mic.onNote = null; go.disabled = false;
      if (offs.length < 4) { go.textContent = 'Try again'; return say(`I only heard ${offs.length} notes. Play a little louder, right on the clicks.`, 'err-text'); }
      offs.sort((a, b) => a - b);
      Store.d.lat = Math.max(0, Math.min(300, Math.round(offs[offs.length >> 1]))); Store.save();
      say('Perfect. I can hear you well.', 'ok'); Snd.fx('heal'); go.textContent = 'Next'; go.onclick = () => this.done(); $('#suSkip').hidden = true;
    }, (0.3 + 12 * spb + 0.6) * 1000);
  },

  /* ---- digital piano ---- */
  midi() {
    Mic.stop();
    this.frame('Play any note', `<p id="suLab" role="status"></p>${this.noteBox()}
      <div class="row-end">${this.btButton()}<button class="btn ghost" id="suKeys">Use keys instead</button><button class="btn" id="suNext">Skip</button></div>`, 1);
    this.bindBt($('#app'));
    try { if (Midi.start) Midi.start(); } catch (e) { $('#suLab').textContent = 'The keyboard could not start. Try the microphone instead.'; }
    Midi.onNote = m => this.showNote(m);
    const paint = () => { const l = $('#suLab'); if (l && Midi.label) l.textContent = Midi.label(); };
    this.poll = setInterval(paint, 300); paint();
    $('#suKeys').onclick = () => this.useKeys();
    $('#suNext').onclick = () => { Snd.fx('tap'); this.done(); };
  },

  /* ---- keys on the screen ---- */
  keys() {
    this.frame('Try a key', `${this.noteBox()}<div id="suKb">${Keys.html(60, 76)}</div><div class="row-end"><button class="btn" id="suNext">Skip</button></div>`, 1);
    Keys.bind($('#suKb'), m => { Snd.safe(c => Voice.epiano(m, c.currentTime + 0.005, 0.6, 0.25, Snd.sfx)); this.showNote(m); });
    $('#suNext').onclick = () => { Snd.fx('tap'); this.done(); };
  },

  done() {
    const mic = Store.d.input === 'mic';
    this.frame('All set!', `<p>${mic ? 'Put the iPad or phone on the piano, close to the keys.' : 'Your piano is ready.'} You can change this in Settings.</p>
      ${mic ? '<p class="muted" id="suCal">Do you play very softly? Do the soft note check.</p>' : ''}
      <div class="row-end">${mic ? '<button class="btn ghost" id="suSoft">Soft note check</button>' : ''}<button class="btn gold" id="suOk">Ready</button></div>`, 1);
    $('#suOk').onclick = () => { Snd.fx('tap'); this.leave(); };
    const s = $('#suSoft'); if (s) s.onclick = () => Mic.calStart((t, k) => { const el = $('#suCal'); if (el) { el.textContent = t; el.className = k === 'err' ? 'err-text' : k || 'muted'; } });
    if (this.hero) this.hero.play('cast', { once: true });
  }
};
