/* ==== SOUND: the audio clock, the output chain, mic-safe clicks and sound effects ====
   The microphone listens while the player plays, so anything that sounds then must be "mic-safe": short, no pitch, all of it above 2.4 kHz. */
'use strict';
const Snd = {
  ctx: null, master: null, music: null, sfx: null, beats: null, failed: false, MUSIC: .8, SFX: .8, BEAT_MIN: 30,
  pitchedUntil: 0,      // performance.now() time when the last pitched sound we made has died away
  clicks: [],           // performance.now() times when mic-safe hits reach the mic (for the listener)
  songNotes: [],        // the band's own notes { t, end, pc }: the mic ignores them
  /* the two sliders, 0 to 100 percent, kept on this device (Store.d.musicVol, sfxVol) */
  percent(k) { const v = typeof Store !== 'undefined' && Store.d ? Store.d[k] : 100; return v >= 0 && v <= 100 ? v : 100; },
  gainOf(p) { return p * p / 10000; },   // squared: half way on the slider sounds about half as loud
  /* the only place where the sliders scale the sound. Both sit before the master, so the limiter works as before.
     The beat of a fight never falls below BEAT_MIN percent: a player needs it to keep time */
  applyVol() {
    if (!this.ctx) return; const m = this.gainOf(this.percent('musicVol')), s = this.gainOf(this.percent('sfxVol'));
    this.musicVol.gain.value = m; this.sfx.gain.value = this.SFX * s; this.beatVol.gain.value = this.SFX * this.gainOf(Math.max(this.BEAT_MIN, this.percent('sfxVol')));
    if (typeof Mix !== 'undefined' && Mix.rev && Mix.rev.context === this.ctx) { Mix.send.gain.value = m; Mix.sendS.gain.value = s; }   // the room's echo follows too
  },
  ensure() {
    if (this.ctx) { if (this.ctx.state !== 'running') { try { this.ctx.resume(); } catch (e) {} } return this.ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('no-audiocontext');
    this.wire(new AC());
    try { this.ctx.resume(); } catch (e) {}
    return this.ctx;
  },
  /* master -> tone (less rumble, a little air) -> glue compressor -> limiter -> speaker */
  wire(ctx) {
    this.ctx = ctx; const c = ctx, m = this.master = c.createGain(), glue = c.createDynamicsCompressor(), lim = c.createDynamicsCompressor(), out = c.createGain();
    m.gain.value = 1; glue.threshold.value = -20; glue.knee.value = 12; glue.ratio.value = 2.2; glue.attack.value = .012; glue.release.value = .22;
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09; out.gain.value = .92;
    const eq = (type, f, g, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; if (g !== undefined) b.gain.value = g; if (q) b.Q.value = q; return b; }, tone = [eq('highpass', 42, undefined, .7), eq('lowshelf', 130, -4), eq('peaking', 2800, 1.5, .8), eq('highshelf', 6000, 4.5)];
    let last = m; tone.forEach(b => { last.connect(b); last = b; }); last.connect(glue); glue.connect(lim); lim.connect(out); out.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(m);
    this.musicVol = c.createGain(); this.musicVol.connect(m); this.beatVol = c.createGain(); this.beatVol.connect(m); this.newBus(); this.applyVol();
  },
  newBus() {
    const b = this.beats = this.ctx.createGain(); b.connect(this.beatVol);   // count-in and beat clicks: cut with the music, as loud as Sounds
    const g = this.music = this.ctx.createGain(); g.gain.value = this.MUSIC; g.connect(this.musicVol); return g;
  },
  /* stop the music now: fade what is already scheduled and start a clean bus */
  cut(sec) {
    if (!this.ctx || !this.music) return; const old = this.music, beats = this.beats, c = this.ctx; sec = sec || .05;
    try { old.gain.cancelScheduledValues(0); old.gain.setTargetAtTime(.0001, c.currentTime, sec); setTimeout(() => { try { old.disconnect(); beats.disconnect(); } catch (e) {} }, sec * 6000 + 200); beats.gain.setTargetAtTime(.0001, c.currentTime, sec); this.newBus(); this.pitchedUntil = Math.min(this.pitchedUntil, performance.now() + sec * 6000 + this.outLat()); } catch (e) {}
  },
  running() { return !!(this.ctx && this.ctx.state === 'running'); },
  safe(fn) {
    try { return fn(this.ensure()); }
    catch (e) { console.warn(e); if (!this.failed) { this.failed = true; if (typeof UI !== 'undefined') UI.toast('Sound is not working on this device, but you can still play.'); } return null; }
  },
  outLat() { const c = this.ctx; return c ? ((c.outputLatency || c.baseLatency || 0) * 1000) : 0; },
  /* audio-clock time -> the performance.now() time when that sound comes out of the speaker */
  perfAt(aTime) { const c = this.ctx; return performance.now() + (aTime - c.currentTime) * 1000 + this.outLat(); },
  markPitched(aTime, dur) { const p = this.perfAt(aTime + dur); if (p > this.pitchedUntil) this.pitchedUntil = p; },
  heard(t, dur, m) { this.songNotes.push({ t: this.perfAt(t), end: this.perfAt(t + dur), pc: ((m % 12) + 12) % 12 }); if (this.songNotes.length > 500) this.songNotes.splice(0, 200); },
  click(t) { this.clicks.push(this.perfAt(t) + 5); if (this.clicks.length > 64) this.clicks.shift(); },
  noise(t, dur, hp, bp, vol, bus) {
    const c = this.ctx, n = Math.max(1, Math.floor(c.sampleRate * dur)), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource(); s.buffer = b;
    const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; h.Q.value = 0.707;
    const p = c.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = bp; p.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(h); h.connect(p); p.connect(g); g.connect(bus || this.music); s.start(t);
  },
  /* mic-safe clicks: the count-in and the timing check */
  hat(t, accent, vol) { this.noise(t, accent ? 0.035 : 0.022, 2400, accent ? 4400 : 6500, (accent ? 1.2 : 0.7) * (vol || 1), this.beats); this.click(t); },
  snap(t, vol) { this.noise(t, 0.06, 2000, 3200, 1.0 * (vol || 1), this.beats); this.click(t); },

  /* ---- sound effects (play now). While the player's notes are being heard only the mic-safe ones sound: hit, tick ---- */
  fx(name) {
    return this.safe(c => {
      const t = c.currentTime + 0.005, S = this.sfx, listening = typeof Play !== 'undefined' && Play.active && Mic.state === 'on' && !(Store.d && Store.d.phones);
      const n = (i, m, at, d, v) => { Orch.note(i, m, t + at, d, v, { bus: S }); this.markPitched(t + at, d + .25); }, h = (k, at, v) => Orch.hit(k, t + (at || 0), v, false, S);
      const sw = (type, f0, f1, d, v, at) => {
        const o = c.createOscillator(), g = c.createGain(), t0 = t + (at || 0); o.type = type;
        o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.connect(g); g.connect(S); o.start(t0); o.stop(t0 + d + 0.05); this.markPitched(t0, d + 0.1);
      };
      if (name === 'hit') { this.noise(t, .05, 2600, 5200, .5, S); this.click(t); if (!listening) sw('square', 340, 110, .07, .035); }        // a note lands on the monster
      else if (name === 'perfect') { this.noise(t, .07, 3000, 7000, .6, S); this.click(t); if (!listening) sw('triangle', 1500, 2600, .09, .05); }
      else if (name === 'chord') { if (!listening) [60, 64, 67].forEach(m => n('harp', m, 0, .7, .45)); }   // a right note in the lesson
      else if (name === 'tick') { this.noise(t, .018, 5000, 8000, .35, S); this.click(t); }
      else if (name === 'hurt') { h('taikoH', 0, .7); sw('sawtooth', 210, 58, .26, .09); this.noise(t, .18, 300, 900, .7, S); }
      else if (name === 'big') { h('taiko', 0, 1); h('bdrum', .02, 1); h('clash', .02, .7); sw('sawtooth', 160, 34, .6, .14); this.noise(t, .5, 200, 700, .9, S); }
      else if (name === 'block') { h('anvil', 0, .7); sw('triangle', 900, 1900, .16, .09); }
      else if (name === 'spell') { sw('triangle', 520, 1760, .26, .09); h('chimes', .02, .5); }
      else if (name === 'song') { h('swell', 0, .6); [60, 64, 67, 72, 76].forEach((m, i) => n('harp', m, i * .045, .8, .7)); }
      else if (name === 'heal') { [72, 76, 79, 84, 88].forEach((m, i) => n('celesta', m, i * .06, .5, .6)); [60, 67, 76].forEach(m => n('choir', m, .05, .8, .35)); }
      else if (name === 'gem') { [88, 95].forEach((m, i) => n('glock', m, i * .07, .4, .6)); }
      else if (name === 'star') { [84, 88, 91, 96].forEach((m, i) => n('glock', m, i * .08, .5, .6)); }
      else if (name === 'miss') { sw('square', 170, 118, .13, .04); }
      else if (name === 'fizzle') { [67, 63, 60, 57].forEach((m, i) => n('pizz', m, i * .09, .2, .5)); }
      else if (name === 'tap') { h('woodL', 0, .55); }
      else if (name === 'back') { h('wood', 0, .4); }
      else if (name === 'step') { this.noise(t, .035, 1400, 3200, .3, S); }
      else if (name === 'page') { this.noise(t, .09, 2200, 5200, .35, S); }
      else if (name === 'meow') { sw('triangle', 620, 940, .12, .06); sw('triangle', 940, 560, .22, .06, .12); }
    });
  }
};
