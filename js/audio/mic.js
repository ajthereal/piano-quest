/* ==== MICROPHONE: two ears on the same sound. Ear (ear.js) knows the score and checks the notes that are due.
   Det.Listener (detector.js, from Cat-Piano) hears any note: wrong keys, free playing and the set up ==== */
'use strict';
function sensFactor(v) { v = v || Store.d.sens || 3; return 1.8 * Math.pow(1.25, v - 1); }
function sensLoud(v) { v = v || Store.d.sens || 3; return (v - 1) / 9; }

const Mic = {
  state: 'off', msg: '', stream: null, an: null, buf: null, L: null, timer: null, ear: [],
  level: 0, live: null, expected: null, onNote: null, cal: null, heard: { loud: 0, pitched: 0 },
  due: null, E: null, run: {}, last: {}, sure: [], held: [],   // due(now): the notes of the score that may be played now, for the ear that knows the score (ear.js)
  setState(st, msg) { this.state = st; this.msg = msg || ''; if (typeof UI !== 'undefined') UI.micChanged(); },
  label() {
    return { off: 'Mic is off. Tap to turn on', ask: 'Tap Allow when asked', on: 'Listening to your piano', err: this.msg }[this.state];
  },
  fail(m) { this.stop(true); this.setState('err', m); if (typeof Stats !== 'undefined') Stats.add('mic-fail'); },
  /* ---- waking up by itself. An iPad pauses the sound, or takes the mic away, when the player looks at something else.
     want: the player turned the mic on and never turned it off. Then coming back, or the next tap anywhere, brings it back ---- */
  want: false, turn: 0, slept: 0, zero: 0, tries: 0, lastTry: -1e9,
  TAP: 'The iPad paused the mic. Tap the screen once to wake it up.',
  sick() { const t = this.stream && this.stream.getAudioTracks()[0]; return !t || t.readyState !== 'live' || t.muted; },
  /* tap: the player touched the screen, so the iPad allows more */
  wake(tap) {
    if (!this.want || document.hidden || this.state === 'ask') return;
    const c = Snd.ctx, now = performance.now();
    if (c && c.state !== 'running') { try { const q = c.resume(); if (q && q.catch) q.catch(() => {}); } catch (e) {} }
    if (!this.sick() || !tap && (this.tries >= 3 || now - this.lastTry < 2500)) return;
    this.lastTry = now; if (!tap) this.tries++;
    this.release(); this.start(true);
  },
  /* the page is in front again: a moment for the iPad to give the mic back, then a look */
  back() { if (document.hidden || !this.want) return; this.tries = 0; this.lastTry = -1e9; clearTimeout(this.backT); this.backT = setTimeout(() => this.wake(), 700); },
  release() {
    clearInterval(this.timer); this.timer = null;
    try { if (this.stream) this.stream.getTracks().forEach(t => { t.onended = null; t.stop(); }); } catch (e) {}
    (this.nodes || []).forEach(n => { try { n.disconnect(); } catch (e) {} }); this.nodes = null;
    this.stream = null; this.an = null; this.L = null; this.E = null; this.cal = null; this.slept = 0; this.zero = 0; this.level = 0; this.live = null;
  },
  /* again: by itself, after it had been working */
  start(again) {
    again = again === true;
    if (this.state === 'on' && !again || this.state === 'ask') return;
    this.release(); const turn = ++this.turn;
    let c;
    try { c = Snd.ensure(); } catch (e) { return this.fail('Sound is not available in this browser, so the mic cannot listen. Use the on-screen keys instead.'); }
    if (!window.isSecureContext && location.protocol !== 'file:') return this.fail('The microphone needs a secure page (https). Use the on-screen keys instead.');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return this.fail('This browser cannot use the microphone. Use the on-screen keys instead.');
    this.setState('ask');
    let p;
    try { p = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { return this.fail('The microphone could not start. Use the on-screen keys instead.'); }
    p.then(stream => {
      if (turn !== this.turn) { stream.getTracks().forEach(t => t.stop()); return; }   // turned off while the iPad was asking
      try {
        this.stream = stream;
        const src = c.createMediaStreamSource(stream);
        this.an = c.createAnalyser(); this.an.fftSize = 8192; this.an.smoothingTimeConstant = 0;
        // mic chain (same as Cat-Piano): low-cut -> gain x4 (soft notes) -> limiter (loud notes) -> analyser
        const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70; hp.Q.value = 0.707;
        const gn = c.createGain(); gn.gain.value = 4;
        const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
        src.connect(hp); hp.connect(gn); gn.connect(lim); lim.connect(this.an);
        this.nodes = [src, hp, gn, lim];
        this.buf = new Float32Array(this.an.fftSize);
        this.L = new Det.Listener(c.sampleRate, { adaptive: true, factor: sensFactor(), loud: sensLoud(), gateCal: Store.d.gateCal, log: this.ear });
        this.E = new Ear(c.sampleRate); this.forget();
        this.setExpected(this.expected);
        stream.getTracks().forEach(t => { t.onended = () => { this.setState('err', this.TAP); this.wake(); }; });
        try { c.resume(); } catch (e) {}
        clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 25);
        this.want = true; this.setState('on');
      } catch (e) { this.fail('The microphone could not start (' + (e && e.name || 'error') + '). Use the on-screen keys instead.'); }
    }, err => {
      if (turn !== this.turn) return;
      const n = err && err.name;
      if (again) return this.setState('err', this.TAP);   // it worked before: the next tap tries again
      let inFrame = false; try { inFrame = window.self !== window.top; } catch (e) { inFrame = true; }
      if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError')
        this.fail(inFrame ? 'The microphone is blocked on this page. Open Piano Quest in Safari directly.' : CONFIG.native ? 'The microphone is off for Piano Quest. Open the Settings app, find Piano Quest and turn on Microphone.' : 'Microphone permission was denied. In Safari tap aA, then Website Settings, and allow the Microphone.');
      else if (n === 'NotFoundError' || n === 'OverconstrainedError' || n === 'DevicesNotFoundError') this.fail('No microphone found. Use the on-screen keys instead.');
      else if (n === 'NotReadableError' || n === 'AbortError') this.fail('The microphone is busy. Close other apps that use it, then tap the mic button again.');
      else this.fail('Microphone problem' + (n ? ' (' + n + ')' : '') + '. Use the on-screen keys instead.');
    });
  },
  stop(keepErr) {
    this.turn++; this.want = false; this.release();
    if (!keepErr) this.setState('off');
  },
  /* null, one note or two notes (both hands): two notes use Cat-Piano's two-note listener */
  setExpected(midis) {
    const arr = midis === null || midis === undefined ? null : Array.isArray(midis) ? midis.slice(0, 2) : [midis];
    this.expected = arr;
    if (this.L && !this.cal) {
      if (arr && arr.length === 2) { this.L.setExpected(null); this.L.setTargets(arr); }
      else { this.L.setTargets(null); this.L.setExpected(arr); }
    }
  },
  applySens() { if (this.L) { this.L.setSens(sensFactor(), sensLoud()); this.L.setCal(Store.d.gateCal); } },
  resetEar() { if (this.L) this.L.reset(); if (this.E) this.E.reset(); this.forget(); this.heard = { loud: 0, pitched: 0 }; },
  forget() { this.run = {}; this.last = {}; this.sure = []; this.held = []; },
  /* was one of the notes that are due struck just now? Two looks in a row have to agree; the second hand is believed a little sooner */
  check(due, now, lat) {
    const run = {};
    for (const e of due) for (const m of e.midis) {
      if (e.got.indexOf(m) >= 0) continue;
      const others = e.midis.filter(x => x !== m), key = e.id + ':' + m, p = this.E.prob(m, others);
      run[key] = p >= (e.got.length ? 0.4 : 0.5) ? (this.run[key] || 0) + 1 : 0;
      if (run[key] < 2) continue;
      const at = this.E.struck(m, others);
      if (at < (this.last[m] || -1e9) + 110) continue;   // this strike has been counted
      const t = Math.max(now - 140, Math.min(now - 30, at));   // a strike is always noticed within this time
      this.last[m] = at; this.sure.push({ midi: m, t }); if (this.sure.length > 12) this.sure.shift();
      this.onNote(m, t - lat, 'ear');
    }
    this.run = run;
  },
  /* "Softest note check" (from Cat-Piano): hear 5 soft notes, set the gate just below the quietest one */
  calStart(cb) {
    if (this.state !== 'on' || !this.L) { cb('The mic is off. Turn it on first, then try again.', 'err'); return; }
    this.cal = { cb, peaks: [], cur: null, until: performance.now() + 45000 };
    this.L.setCalMode(true); this.L.setExpected(null); this.L.setTargets(null); cb('Play your softest note 5 times. Heard 0 of 5', '');
  },
  calEnd() { this.cal = null; if (this.L) { this.L.setCalMode(false); this.setExpected(this.expected); } },
  calTick(out, now) {
    const c = this.cal; if (!c) return;
    if (c.cur) { if (out.rms > c.cur.max) c.cur.max = out.rms; if (now - c.cur.t > 260) { c.peaks.push(c.cur.max); c.cur = null; c.cb('Play your softest note 5 times. Heard ' + c.peaks.length + ' of 5', ''); } }
    for (const ev of out.events) if (ev.type === 'attack' && !c.cur && c.peaks.length < 5) c.cur = { t: now, max: out.rms };
    if (c.peaks.length >= 5) {
      const floor = this.L.floor, mn = Math.min.apply(null, c.peaks), g = Math.max(mn * 0.75, floor * 1.5), cb = c.cb;
      this.calEnd(); Store.d.gateCal = g; Store.save(); this.L.setCal(g);
      if (mn < floor * 1.6) cb('Saved, but those notes were close to the room noise. Play a little closer to the iPad, or turn off fans and TV.', 'warn');
      else cb('Done. Soft notes like these will be heard now.', 'ok');
    } else if (now > c.until) { const cb2 = c.cb; this.calEnd(); cb2('I did not hear 5 notes. Check the mic is on, play closer to the iPad, and try again.', 'err'); }
  },
  tick() {
    if (!this.an) return;
    const now = performance.now();
    try { this.an.getFloatTimeDomainData(this.buf); } catch (e) { return; }
    if (Snd.ctx && Snd.ctx.state !== 'running') {
      if (!this.slept) this.slept = now;
      if (now - (this.nudge || 0) > 300) { this.nudge = now; this.wake(); }
      if (now - this.slept > 1500 && this.state === 'on' && !document.hidden) this.setState('err', this.TAP);
      return;
    }
    if (this.slept) { this.slept = 0; this.resetEar(); if (this.state === 'err' && !this.sick()) this.setState('on'); }
    // a real room is never perfectly silent: only zeros means that the iPad took the mic away without a word
    if (this.buf[0] || this.buf[4000] || this.buf[8191]) { this.zero = 0; if (this.state === 'err' && !this.sick()) this.setState('on'); if (now - this.lastTry > 8000) this.tries = 0; }
    else if (!this.zero) this.zero = now;
    else if (now - this.zero > 2000 && this.tries < 3 && !document.hidden && now - this.lastTry > 2500) { this.lastTry = now; this.tries++; this.release(); this.start(true); return; }
    const lat = Store.d.lat || 0, sp = Det.spectrum(this.buf, Snd.ctx.sampleRate, 8192, 16384); this.E.push(sp.mag, now, Det.rms(this.buf, 1024));
    const due = this.due && this.onNote && !this.cal ? this.due(now - lat) : null;
    if (due && due.length) this.check(due, now, lat);
    // our own melody/bass is playing out of the speaker: do not listen to it
    if (now < Snd.pitchedUntil + 250) { this.L.reset(); this.level = 0; this.live = null; return; }
    // tell the listener about the latest drum click that has reached the mic (it ignores click-like onsets)
    let ck = -1; for (const t of Snd.clicks) if (t <= now + 10 && t > ck) ck = t;
    if (ck > 0) this.L.noteTick(ck);
    const out = this.L.analyze(this.buf, now, sp);
    this.level = out.rms; this.live = out.live;
    if (out.rms > (out.gate || 0.01) * 1.5) this.heard.loud++;
    if (out.live) this.heard.pitched++;
    if (this.cal) { this.calTick(out, now); return; }
    const exp = due ? [].concat(...due.map(e => e.midis.filter(m => e.got.indexOf(m) < 0))).map(m => m % 12) : this.expected ? this.expected.map(m => m % 12) : [];
    const known = (pc, t) => this.sure.some(s => s.midi % 12 === pc && Math.abs(s.t - t) < 130);
    // a strange note waits a moment: when the ear finds the right one in the same strike, it was only an overtone
    const tell = this.held.filter(h => now - h.at >= 170); this.held = this.held.filter(h => now - h.at < 170);
    for (const h of tell) if (!this.sure.some(s => Math.abs(s.t - h.t) < 130)) this.onNote(h.midi, h.t - lat, 'mic', h.info);
    for (const ev of out.events) {
      // both hands: the two-note listener heard both notes of the chord
      if (ev.type === 'dyad' && !due && ev.found.every(Boolean) && this.onChord && this.expected && this.expected.length === 2) { this.onChord(this.expected.slice(), ev.t - ev.age - lat); continue; }
      if (ev.type !== 'note' || !this.onNote) continue;
      const pc = ev.midi % 12, info = { clarity: ev.clarity, why: ev.why };
      if (due && known(pc, ev.t0)) continue;   // the ear was first
      if (due && exp.indexOf(pc) >= 0) continue;   // a due note: only the ear that knows the score is asked
      if (exp.indexOf(pc) < 0) {
        // the band's own notes are not the player: skip a note the band was sounding then, unless it is a note the phrase expects now
        if (Snd.songNotes.some(n => n.pc === pc && ev.t0 >= n.t - 150 && ev.t0 <= n.end + 100)) continue;
        if (due) { this.held.push({ midi: ev.midi, t: ev.t0, at: now, info }); continue; }
      }
      this.onNote(ev.midi, ev.t0 - lat, 'mic', info);
    }
  }
};
document.addEventListener('visibilitychange', () => Mic.back());
['pageshow', 'focus'].forEach(n => window.addEventListener(n, () => Mic.back()));
document.addEventListener('pointerdown', e => { if (Mic.state === 'err' && !(e.target.closest && e.target.closest('.micchip, #prMic, #suMic'))) Mic.wake(true); }, true);
