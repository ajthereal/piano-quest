/* ==== AUDIO: chiptune synth, mic-safe drums, music sequencer ==== */
'use strict';
const Snd = {
  ctx: null, master: null, music: null, sfx: null, failed: false,
  pitchedUntil: 0,      // performance.now() time when the last pitched sound we made has died away
  clicks: [],           // performance.now() times when mic-safe drum hits reach the mic (for the listener)
  ensure() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') { try { this.ctx.resume(); } catch (e) {} }
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('no-audiocontext');
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.6;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp); comp.connect(this.ctx.destination);
    this.music = this.ctx.createGain(); this.music.gain.value = 0.55; this.music.connect(this.master);
    this.sfx = this.ctx.createGain(); this.sfx.gain.value = 0.8; this.sfx.connect(this.master);
    try { this.ctx.resume(); } catch (e) {}
    return this.ctx;
  },
  running() { return !!(this.ctx && this.ctx.state === 'running'); },
  safe(fn) {
    try { return fn(this.ensure()); }
    catch (e) { if (!this.failed) { this.failed = true; if (window.UI) UI.toast('Sound is not working on this device, but you can still play.'); } return null; }
  },
  outLat() { const c = this.ctx; return c ? ((c.outputLatency || c.baseLatency || 0) * 1000) : 0; },
  /* audio-clock time -> the performance.now() time when that sound comes out of the speaker */
  perfAt(aTime) { const c = this.ctx; return performance.now() + (aTime - c.currentTime) * 1000 + this.outLat(); },
  markPitched(aTime, dur) { const p = this.perfAt(aTime + dur); if (p > this.pitchedUntil) this.pitchedUntil = p; },

  /* ---- instruments (all take an absolute audio time) ---- */
  tone(type, midi, t, dur, vol, bus, env, noMark) {
    const c = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    const a = env && env.a || 0.008, r = env && env.r || 0.08;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, Math.max(t + a, t + dur - r));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || this.music);
    o.start(t); o.stop(t + dur + 0.05);
    if (!noMark) this.markPitched(t, dur + 0.1);
  },
  /* battle-song notes: not "marked" (the mic keeps listening), but logged so the mic can ignore the song's own pitches */
  songNote(type, midi, t, dur, vol, env) {
    this.tone(type, midi, t, dur, vol, this.music, env, true);
    if (midi >= 41) {   // lower notes sit below what the pitch detector can hear
      const now = performance.now();
      this.songNotes.push({ t: this.perfAt(t), end: this.perfAt(t + dur), pc: midi % 12 });
      this.songNotes = this.songNotes.filter(n => n.end > now - 2000);
    }
  },
  songNotes: [],
  lead(midi, t, dur, vol) { this.tone('square', midi, t, Math.max(0.06, dur * 0.92), (vol || 1) * 0.07); },
  bell(midi, t, dur, vol) { this.tone('triangle', midi, t, Math.max(0.1, dur), (vol || 1) * 0.16, null, { a: 0.004, r: dur * 0.8 }); },
  bass(midi, t, dur, vol) { this.tone('triangle', midi, t, Math.max(0.06, dur * 0.85), (vol || 1) * 0.22); },
  noise(t, dur, hp, bp, vol, bus) {
    const c = this.ctx, n = Math.max(1, Math.floor(c.sampleRate * dur)), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = c.createBufferSource(); s.buffer = b;
    const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; h.Q.value = 0.707;
    const p = c.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = bp; p.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(h); h.connect(p); p.connect(g); g.connect(bus || this.music); s.start(t);
  },
  /* mic-safe drums: short noise, all energy above 2 kHz and nothing periodic, so the pitch detector
     (which only looks below ~1150 Hz) cannot take them for a piano note. */
  hat(t, accent, vol) {
    this.noise(t, accent ? 0.035 : 0.022, 2400, accent ? 4400 : 6500, (accent ? 1.3 : 0.7) * (vol || 1));
    this.clicks.push(this.perfAt(t) + 5); if (this.clicks.length > 64) this.clicks.shift();
  },
  snap(t, vol) {
    this.noise(t, 0.06, 2000, 3200, 1.1 * (vol || 1));
    this.clicks.push(this.perfAt(t) + 5); if (this.clicks.length > 64) this.clicks.shift();
  },
  kick(t, vol) {   // pitched (sweeps low): music only, never while listening
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7 * (vol || 1), t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.3);
    this.markPitched(t, 0.3);
  },

  /* ---- sound effects (play now) ---- */
  fx(name) {
    return this.safe(c => {
      const t = c.currentTime + 0.01, S = this.sfx;
      const sw = (type, f0, f1, d, v) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = type;
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(S); o.start(t); o.stop(t + d + 0.05); this.markPitched(t, d + 0.1);
      };
      if (name === 'hit') { this.noise(t, 0.12, 300, 1200, 1.2, S); sw('square', 300, 80, 0.12, 0.08); }
      else if (name === 'hurt') { sw('sawtooth', 220, 55, 0.35, 0.12); this.noise(t, 0.2, 200, 700, 1, S); }
      else if (name === 'spell') { sw('triangle', 600, 1800, 0.25, 0.12); }
      else if (name === 'tap') { sw('triangle', 900, 1200, 0.06, 0.08); }
      else if (name === 'step') { this.noise(t, 0.03, 2500, 5000, 0.4, S); }
      else if (name === 'miss') { sw('square', 180, 120, 0.15, 0.05); }
      else if (name === 'heal') { [72, 76, 79, 84].forEach((m, i) => this.tone('triangle', m, t + i * 0.07, 0.25, 0.12, S)); }
    });
  }
};

/* ---- music sequencer ----
   A song: { bpm, bars, tracks: [{ inst, notes: 'C5/1 r/0.5 E5/0.5 ...' }], drums: 'k h s h' (one token per eighth: k=kick h=hat s=snap .=rest) }
   Note tokens: pitch/beats (pitch like C5, F#4, Bb3, or r for rest). */
const NOTE_BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function parsePitch(p) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(p);
  if (!m) return null;
  return 12 * (+m[3] + 1) + NOTE_BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
function parseTrack(s) {
  const out = []; let beat = 0;
  s.trim().split(/\s+/).forEach(tok => {
    const [p, d] = tok.split('/'); const dur = +d;
    if (p !== 'r') out.push({ midi: parsePitch(p), beat, dur });
    beat += dur;
  });
  return { notes: out, len: beat };
}
const Music = {
  song: null, startA: 0, nextBeat: 0, timer: null, spb: 0.5, len: 0, onEnd: null, parsed: null, playing: false,
  play(song, opts) {
    opts = opts || {};
    if (typeof Band !== 'undefined' && Band.playing) Band.stop();
    this.stop();
    const c = Snd.safe(x => x); if (!c) return;
    this.song = song; this.spb = 60 / song.bpm;
    this.parsed = song.tracks.map(tr => Object.assign({ inst: tr.inst, vol: tr.vol }, parseTrack(tr.notes)));
    this.len = song.bars * 4;
    this.loop = song.loop !== false; this.onEnd = opts.onEnd || null;
    this.startA = c.currentTime + 0.08; this.done = 0; this.playing = true;
    this.timer = setInterval(() => this.pump(), 30); this.pump();
  },
  pump() {
    const c = Snd.ctx; if (!c || !this.playing) return;
    const until = c.currentTime + 0.25;
    const curBeatEnd = (until - this.startA) / this.spb;
    // schedule beats in [done, curBeatEnd)
    while (this.done < curBeatEnd) {
      const b0 = this.done, b1 = b0 + 0.5;   // eighth-note slices
      const loopN = Math.floor(b0 / this.len), lb0 = b0 - loopN * this.len, lb1 = lb0 + 0.5;
      if (!this.loop && loopN > 0) { this.playing = false; clearInterval(this.timer); this.timer = null; const cb = this.onEnd; if (cb) setTimeout(cb, 10); return; }
      const base = this.startA + loopN * this.len * this.spb;
      this.parsed.forEach(tr => {
        tr.notes.forEach(n => {
          if (n.beat >= lb0 - 1e-9 && n.beat < lb1 - 1e-9) {
            const t = base + n.beat * this.spb, d = n.dur * this.spb;
            if (tr.inst === 'lead') Snd.lead(n.midi, t, d, tr.vol);
            else if (tr.inst === 'bass') Snd.bass(n.midi, t, d, tr.vol);
            else if (tr.inst === 'bell') Snd.bell(n.midi, t, d, tr.vol);
          }
        });
      });
      if (this.song.drums) {
        const dt = this.song.drums.trim().split(/\s+/), i = Math.round(lb0 * 2) % dt.length, k = dt[i], t = base + lb0 * this.spb;
        if (k.indexOf('k') >= 0) Snd.kick(t, 0.8);
        if (k.indexOf('h') >= 0) Snd.noise(t, 0.02, 5000, 8000, 0.35);
        if (k.indexOf('s') >= 0) Snd.noise(t, 0.08, 1200, 2500, 0.8);
      }
      this.done = b1;
    }
  },
  stop() {
    clearInterval(this.timer); this.timer = null; this.playing = false;
    if (Snd.music && Snd.ctx) {   // cut what is already scheduled: swap the music bus
      try {
        const old = Snd.music, g = Snd.ctx.createGain(); g.gain.value = 0.55; g.connect(Snd.master); Snd.music = g;
        old.gain.setTargetAtTime(0.0001, Snd.ctx.currentTime, 0.03);
        setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 400);
        Snd.pitchedUntil = Math.min(Snd.pitchedUntil, performance.now() + 450 + Snd.outLat());
      } catch (e) {}
    }
  }
};

const SONGS = {
  title: { bpm: 96, bars: 4, tracks: [
    { inst: 'bell', notes: 'C5/1 E5/1 G5/1 C6/1 B5/1 G5/1 D5/2 A4/1 C5/1 E5/1 A5/1 G5/1.5 F5/0.5 E5/2' },
    { inst: 'bass', notes: 'C3/2 G2/2 G2/2 B2/2 A2/2 E2/2 F2/2 G2/2' }] },
  map: { bpm: 112, bars: 8, drums: 'k h s h k k s h', tracks: [
    { inst: 'lead', notes: 'E5/1 G5/0.5 A5/0.5 G5/1 E5/1 D5/1 E5/0.5 D5/0.5 C5/2 E5/1 G5/0.5 A5/0.5 C6/1 B5/1 A5/1 G5/0.5 E5/0.5 G5/2 F5/1 A5/0.5 G5/0.5 F5/1 E5/1 D5/1 E5/0.5 F5/0.5 G5/2 A5/1 G5/0.5 F5/0.5 E5/1 D5/1 C5/3 r/1' },
    { inst: 'bass', notes: 'C3/1 G3/1 C3/1 G3/1 G2/1 D3/1 G2/1 D3/1 A2/1 E3/1 A2/1 E3/1 E2/1 B2/1 E2/1 B2/1 F2/1 C3/1 F2/1 C3/1 G2/1 D3/1 G2/1 D3/1 F2/1 C3/1 G2/1 D3/1 C3/1 G2/1 C3/2' }] },
  _battle: { bpm: 140, bars: 4, drums: 'k h s h k h s s', tracks: [
    { inst: 'lead', notes: 'A4/0.5 C5/0.5 E5/0.5 A5/0.5 G5/1 E5/1 F5/0.5 E5/0.5 D5/0.5 C5/0.5 D5/1 B4/1 A4/0.5 C5/0.5 E5/0.5 A5/0.5 B5/1 C6/1 B5/0.5 A5/0.5 G#5/0.5 B5/0.5 A5/2' },
    { inst: 'bass', notes: 'A2/0.5 A2/0.5 A3/0.5 A2/0.5 A2/0.5 A2/0.5 A3/0.5 A2/0.5 D3/0.5 D3/0.5 D3/0.5 D3/0.5 G2/0.5 G2/0.5 G3/0.5 G2/0.5 A2/0.5 A2/0.5 A3/0.5 A2/0.5 F2/0.5 F2/0.5 F3/0.5 F2/0.5 E2/0.5 E2/0.5 E3/0.5 E2/0.5 A2/0.5 A2/0.5 A3/1' }] },
  boss: { bpm: 150, bars: 4, drums: 'k h s k k h s s', tracks: [
    { inst: 'lead', notes: 'D5/0.5 D5/0.5 F5/0.5 D5/0.5 A5/1 G5/0.5 F5/0.5 E5/0.5 E5/0.5 G5/0.5 E5/0.5 C#6/1 A5/1 D6/0.5 C6/0.5 Bb5/0.5 A5/0.5 G5/0.5 F5/0.5 E5/0.5 F5/0.5 E5/1 C#5/1 D5/2' },
    { inst: 'bass', notes: 'D2/0.5 D3/0.5 D2/0.5 D3/0.5 D2/0.5 D3/0.5 D2/0.5 D3/0.5 A1/0.5 A2/0.5 A1/0.5 A2/0.5 A1/0.5 A2/0.5 A1/0.5 A2/0.5 Bb1/0.5 Bb2/0.5 Bb1/0.5 Bb2/0.5 G1/0.5 G2/0.5 G1/0.5 G2/0.5 A1/0.5 A2/0.5 A1/0.5 A2/0.5 D2/1 D3/1' }] },
  win: { bpm: 160, bars: 2, loop: false, tracks: [
    { inst: 'lead', notes: 'G4/0.5 C5/0.5 E5/0.5 G5/1 E5/0.5 G5/1 A5/0.5 G5/0.5 E5/0.5 C6/2.5' },
    { inst: 'bass', notes: 'C3/1.5 G2/1.5 C3/1 F2/1 G2/1 C3/2' }] },
  lose: { bpm: 90, bars: 2, loop: false, tracks: [
    { inst: 'bell', notes: 'E5/1 D5/1 C5/1 B4/1 A4/4' },
    { inst: 'bass', notes: 'A2/2 E2/2 A2/4' }] },
  levelup: { bpm: 180, bars: 1, loop: false, tracks: [
    { inst: 'bell', notes: 'C5/0.5 E5/0.5 G5/0.5 C6/2.5' }] },
  ending: { bpm: 100, bars: 8, tracks: [
    { inst: 'bell', notes: 'G4/1 C5/1 E5/1 G5/1 F5/1.5 E5/0.5 D5/2 E5/1 G5/1 C6/1 B5/1 A5/2 G5/2 F5/1 A5/1 G5/1 E5/1 D5/1 F5/1 E5/2 C5/1 E5/1 G5/1 B5/1 C6/4' },
    { inst: 'bass', notes: 'C3/4 G2/4 A2/2 E2/2 F2/4 F2/2 G2/2 C3/2 A2/2 G2/4 C3/4' }] }
};
