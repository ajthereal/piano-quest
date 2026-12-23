/* ==== ORCHESTRA: plays the recorded instruments (assets/orchestra), mixes them in a room, falls back to a simple synth ====
   Loading is on demand (Orch.need). A note that is asked for before its instrument has arrived is played by the synth, so music never waits. */
'use strict';
/* g loudness, pan -1..1, rev how much room, a fade-in, r fade-out (seconds), ring: shortest time a plucked note rings, hold: can be held for ever */
const INST = {
  piano: { g: 1, pan: 0, rev: .2, a: .002, r: .3 }, strings: { g: .5, pan: -.18, rev: .42, a: .05, r: .3, hold: 1 }, spic: { g: .7, pan: -.3, rev: .32, a: .002, r: .1 }, spic2: { g: .7, pan: -.3, rev: .32, a: .002, r: .1 }, pizz: { g: .8, pan: .22, rev: .34, a: .002, r: .15, ring: .5 },
  trem: { g: .4, pan: -.2, rev: .4, a: .06, r: .3, hold: 1 }, upright: { g: 1.05, pan: .05, rev: .1, a: .002, r: .12 }, flute: { g: .62, pan: .25, rev: .36, a: .02, r: .14, hold: 1 }, oboe: { g: .52, pan: .12, rev: .34, a: .015, r: .12, hold: 1 },
  clarinet: { g: .58, pan: .2, rev: .34, a: .015, r: .12, hold: 1 }, bassoon: { g: .7, pan: .15, rev: .28, a: .005, r: .1 }, horn: { g: .55, pan: -.32, rev: .46, a: .03, r: .25, hold: 1 }, trumpet: { g: .5, pan: .3, rev: .34, a: .01, r: .12, hold: 1 },
  tptstac: { g: .52, pan: .3, rev: .32, a: .002, r: .1 }, mute: { g: .5, pan: .18, rev: .26, a: .008, r: .12, hold: 1 }, trombone: { g: .52, pan: .36, rev: .36, a: .012, r: .14, hold: 1 }, tuba: { g: .85, pan: .2, rev: .26, a: .004, r: .12 },
  harp: { g: .72, pan: .34, rev: .38, a: .002, r: .5, ring: 1.4 }, glock: { lo: 79, hi: 108, g: .4, pan: -.3, rev: .42, a: .001, r: .5, ring: 1.2 }, vibes: { g: .6, pan: -.22, rev: .3, a: .001, r: .4, ring: .9 }, marimba: { g: .75, pan: -.2, rev: .24, a: .001, r: .2, ring: .5 },
  xylo: { lo: 65, g: .5, pan: -.25, rev: .26, a: .001, r: .2, ring: .4 }, tbell: { g: .5, pan: -.1, rev: .5, a: .002, r: .9, ring: 2.6 }, timpani: { g: .95, pan: -.05, rev: .4, a: .001, r: .4, ring: 1 }, organ: { g: .42, pan: 0, rev: .5, a: .012, r: .2, hold: 1 },
  harpsi: { g: .55, pan: -.12, rev: .28, a: .001, r: .14 }, recorder: { g: .5, pan: .22, rev: .34, a: .015, r: .1, hold: 1 }, koto: { g: .8, pan: -.26, rev: .32, a: .001, r: .35, ring: 1 }, sax: { g: .6, pan: .1, rev: .24, a: .012, r: .1, hold: 1 }, saxstac: { g: .6, pan: .1, rev: .22, a: .003, r: .08 },
  fm: { g: .55, pan: -.2, rev: .22, a: .001, r: .25 }, choir: { g: .42, pan: 0, rev: .55, a: .08, r: .4, hold: 1 }, shaku: { g: .66, pan: .16, rev: .42, a: .02, r: .16, hold: 1 }, shami: { g: .7, pan: .3, rev: .28, a: .001, r: .15 }, nylon: { g: .8, pan: -.24, rev: .24, a: .001, r: .2 },
  dist: { g: .42, pan: -.42, rev: .16, a: .002, r: .07, hold: 1 }, dist2: { of: 'dist', g: .42, pan: .42, rev: .16, a: .002, r: .07, hold: 1, cents: 7 }, odlead: { g: .5, pan: .05, rev: .26, a: .004, r: .1, hold: 1 }, mutegtr: { g: .6, pan: -.4, rev: .1, a: .001, r: .06 },
  ebass: { g: .95, pan: 0, rev: .05, a: .002, r: .08 }, rockorg: { g: .34, pan: .3, rev: .24, a: .004, r: .08, hold: 1 }, steel: { g: .6, pan: .24, rev: .28, a: .001, r: .2, ring: .5 }, mbox: { lo: 65, g: .55, pan: .1, rev: .4, a: .001, r: .5, ring: 1.4 },
  celesta: { lo: 60, g: .55, pan: -.24, rev: .38, a: .001, r: .4, ring: 1 }, accord: { g: .4, pan: .22, rev: .26, a: .012, r: .1, hold: 1 }, panfl: { g: .55, pan: .2, rev: .34, a: .015, r: .14, hold: 1 }
};
/* drums: loudness, pan, room per hit */
const HIT = { kick: [1, 0, .05], kickH: [1.05, 0, .06], kickS: [.7, 0, .05], snare: [.8, .05, .18], snareH: [.85, .05, .2], ghost: [.4, .05, .12], side: [.6, .08, .16], hat: [.34, .24, .05], hat2: [.34, .24, .05], hatH: [.4, .24, .06], hatO: [.38, .24, .1], hatP: [.4, .24, .05], ride: [.36, -.3, .1], ride2: [.36, -.3, .1], rideH: [.42, -.3, .12], rideB: [.4, -.3, .14], crash: [.5, -.35, .2], htom: [.8, -.18, .16], ltom: [.9, .22, .16],
  shakeD: [.42, .34, .1], shakeU: [.3, .34, .1], clave: [.42, -.32, .26], cow: [.36, -.28, .14], congaO: [.7, -.26, .14], congaT: [.5, -.26, .1], quinto: [.6, .26, .14], bongoH: [.5, .3, .12], bongoL: [.55, .3, .12], cabasa: [.36, .36, .08], clap: [.6, .1, .2], clap2: [.55, -.1, .2], tamb: [.4, .3, .14], tambS: [.26, .3, .1], tri: [.26, -.34, .3], triM: [.26, -.34, .1], sleigh: [.36, .3, .2], wood: [.4, -.26, .24], woodL: [.44, -.2, .24], frame: [.9, -.1, .26], frameS: [.6, .2, .18], chimes: [.3, -.3, .4],
  bdrum: [1.1, -.08, .3], bdrumS: [.8, -.08, .3], msnare: [.6, .12, .3], msnareS: [.42, .12, .3], sroll: [.5, .12, .3], clash: [.6, .2, .4], swell: [.6, -.2, .4], sus: [.4, -.2, .35], taiko: [1.1, -.12, .32], taikoH: [.9, .16, .3], gong: [.6, -.1, .5], anvil: [.4, .28, .3] };
const HIT_OF = {}; ['kit', 'perc', 'orchperc'].forEach(k => { if (ORCHESTRA[k]) Object.keys(ORCHESTRA[k].hits).forEach(h => { HIT_OF[h] = k; }); });

/* the room and the channels. A song gets a fresh set of channels; stopping fades them, the room keeps ringing */
const Mix = {
  rev: null, set: null, tone: 0,
  room() {
    if (this.rev && this.rev.context === Snd.ctx) return this.rev;
    const c = Snd.ctx, n = Math.floor(c.sampleRate * 2.1), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0, seed = 7 + ch * 31; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
      for (let i = 0; i < n; i++) { const t = i / c.sampleRate, k = .25 + .6 * Math.min(1, t / 1.2); lp += (rnd() - lp) * (1 - k); d[i] = lp * Math.exp(-t * 3.6) * (t < .012 ? t / .012 : 1); }
      [[.011, .5], [.019, -.42], [.027, .36], [.041, -.28], [.053, .2]].forEach(([t, v], i) => { d[Math.floor((t + ch * .0031 * (i % 2 ? 1 : -1) + .004) * c.sampleRate)] += v; });
    }
    const v = this.rev = c.createConvolver(); v.buffer = b; const pre = c.createDelay(.1); pre.delayTime.value = .016; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
    this.revGain = c.createGain(); this.revGain.gain.value = 1.15; this.send = c.createGain(); this.send.connect(hp); this.sendS = c.createGain(); this.sendS.connect(hp); hp.connect(pre); pre.connect(v); v.connect(this.revGain); this.revGain.connect(Snd.master); Snd.applyVol(); return v;
  },
  /* before the player's turn the room falls silent, so the microphone hears only the piano */
  duck(t0, t1) { if (!this.revGain) return; const g = this.revGain.gain; g.setTargetAtTime(.0001, t0, .07); g.setTargetAtTime(1.15, t1, .05); },
  fresh() { this.room(); this.revGain.gain.cancelScheduledValues(0); this.revGain.gain.setTargetAtTime(1.15, Snd.ctx.currentTime, .05); this.set = { bus: Snd.music, ch: {}, out: Snd.music };
    if (this.tone) { const f = Snd.ctx.createBiquadFilter(); f.type = 'highshelf'; f.frequency.value = 2400; f.gain.value = this.tone; f.connect(Snd.music); this.set.out = f; }   // a kit that is sharp by nature (distorted guitars, harpsichord) is darkened a little
    return this.set; },
  chan(id, pan, rev, bus) {
    if (!this.set || this.set.bus !== Snd.music || this.set.bus.context !== Snd.ctx) this.fresh();
    const key = id + (bus ? bus === Snd.sfx ? '@s' : '@' : ''); let x = this.set.ch[key]; if (x) return x;
    const c = Snd.ctx, inp = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan; inp.connect(p); p.connect(bus || this.set.out);
    if (rev) { const s = c.createGain(); s.gain.value = rev; p.connect(s); s.connect(bus && bus === Snd.sfx ? this.sendS : this.send); }
    x = this.set.ch[key] = inp; return x;
  },
  /* only what the note detector cannot hear: everything under 2.4 kHz is cut */
  safe() { if (!this.set || this.set.bus !== Snd.music) this.fresh(); let x = this.set.ch['#safe']; if (x) return x; const c = Snd.ctx; let last = x = c.createGain(); [0, 1, 2].forEach(() => { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2400; f.Q.value = .7; last.connect(f); last = f; }); last.connect(Snd.music); return (this.set.ch['#safe'] = x); }
};

const Orch = {
  bufs: {}, shift: {}, wait: {}, failed: {}, last: {}, KEEP: 110e6,
  /* loads instruments (names from INST) and drum sets. Resolves when all have arrived or failed */
  need(names) { const want = [...new Set(names.map(n => HIT_OF[n] || (INST[n] && INST[n].of) || n))].filter(n => ORCHESTRA[n]), now = performance.now(); want.forEach(n => { this.last[n] = now; }); return Promise.all(want.map(n => this.load(n))).then(() => this.trim(want)); },
  /* an iPad has little memory: instruments that were not needed for the longest time are put away (they load again in a moment) */
  trim(keep) { if (typeof Band !== 'undefined' && Band.playing) keep = keep.concat(Band.list(Band.song).map(n => HIT_OF[n] || (INST[n] && INST[n].of) || n)); const size = n => this.bufs[n].length * 4, have = Object.keys(this.bufs); let sum = have.reduce((a, n) => a + size(n), 0); have.filter(n => keep.indexOf(n) < 0 && n !== 'kit').sort((a, b) => (this.last[a] || 0) - (this.last[b] || 0)).forEach(n => { if (sum > this.KEEP) { sum -= size(n); delete this.bufs[n]; } }); },
  load(n) {
    if (this.bufs[n] || this.failed[n]) return Promise.resolve(); if (this.wait[n]) return this.wait[n];
    let c; try { c = Snd.ensure(); } catch (e) { return Promise.resolve(); }
    return (this.wait[n] = fetch('assets/orchestra/' + n + '.mp3?v=' + CONFIG.version).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .then(b => { const d = b.getChannelData(0), m = Math.min(d.length, Math.floor(b.sampleRate * .11)); let k = 0; for (let i = 1; i < m; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; this.shift[n] = k / b.sampleRate - .0203; this.bufs[n] = b; delete this.wait[n]; })   // the click at 20 ms shows where this decoder starts
      .catch(e => { console.warn('instrument did not load: ' + n, e); this.failed[n] = true; delete this.wait[n]; }));
  },
  has(n) { return !!this.bufs[(INST[n] && INST[n].of) || n]; },
  /* t: when the note should be HEARD. o: { bus, cents, dark } */
  note(inst, midi, t, dur, vel, o) {
    o = o || {}; const c = Snd.ctx, I = INST[inst]; if (SYNTH[inst]) { SYNTH[inst](midi, t, dur, vel, Mix.chan(inst, (SYNTH[inst].pan || 0), .1, o.bus)); return; }
    if (!I) return; while (I.lo && midi < I.lo) midi += 12; while (I.hi && midi > I.hi) midi -= 12;   // little bells have no low notes: they play an octave higher
    const src = I.of || inst, buf = this.bufs[src], out = Mix.chan(inst, I.pan, I.rev, o.bus);
    if (!buf) { SYNTH.plain(midi, t, dur, vel * I.g, out, I.hold); return; }
    const N = ORCHESTRA[src].notes; let n = N[0]; for (let i = 1; i < N.length; i++) if (Math.abs(N[i][0] - midi) < Math.abs(n[0] - midi)) n = N[i];
    const rate = Math.pow(2, (midi - n[0]) / 12 + ((I.cents || 0) + (o.cents || 0)) / 1200), pre = n[3] / 1000 / rate, at = Math.max(c.currentTime, t - pre), avail = n[2] / rate, off = Math.max(0, n[1] + (this.shift[src] || 0)), v = Math.max(.0002, I.g * Math.pow(vel, 1.25) * (o.gain || 1));
    let end = t + Math.max(dur, I.ring || 0), dst = out;
    if (vel < .82 || o.dark) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(18000, (o.dark ? .5 : 1) * (900 + 13000 * vel * vel + midi * 22)); f.connect(out); dst = f; }   // softer is also darker
    const seg = (s0, from, len, fin, fout, stop) => {
      const g = c.createGain(), s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(g); g.connect(dst); g.gain.setValueAtTime(.0001, s0); g.gain.linearRampToValueAtTime(v, s0 + fin); g.gain.setValueAtTime(v, Math.max(s0 + fin, stop)); g.gain.setTargetAtTime(.0001, Math.max(s0 + fin, stop), fout / 3.2);
      s.start(s0, off + from * rate, Math.min(len, stop - s0 + fout * 1.6) * rate);
    };
    if (!I.hold || end - at <= avail - .05) { seg(at, 0, avail, I.a, I.r, end); return; }
    let s0 = at, from = 0, first = true;   // a long note: the held part comes round again, cross-faded
    while (s0 < end) { const len = avail - from - .05, last = s0 + len >= end; seg(s0, from, len, first ? I.a : .28, last ? I.r : .3, last ? end : s0 + len - .3); if (last) break; s0 += len - .3; from = avail * .3; first = false; }
  },
  hit(k, t, vel, safe, bus) {
    const c = Snd.ctx, set = HIT_OF[k], h = HIT[k]; if (!set || !h) return; const buf = this.bufs[set], out = safe ? Mix.safe() : Mix.chan('d' + k, h[1], h[2], bus);
    if (!buf) { SYNTH.drum(k, t, vel * h[0], out); return; }
    const [o, d] = ORCHESTRA[set].hits[k], g = c.createGain(), s = c.createBufferSource(); s.buffer = buf; g.gain.value = h[0] * Math.pow(vel, 1.2) * (safe ? 1.7 : 1); s.connect(g); g.connect(out); s.start(Math.max(c.currentTime, t), Math.max(0, o + (this.shift[set] || 0)), d);
  }
};

/* synth voices: the chip band of Starlight Arcade, and the stand-in for anything not loaded */
const SYNTH = (() => {
  const f = m => 440 * Math.pow(2, (m - 69) / 12), waves = {};
  const pulse = d => { const c = Snd.ctx, k = d + '|' + (c.__id = c.__id || Math.random()); if (waves[k]) return waves[k]; const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) re[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d); return (waves[k] = c.createPeriodicWave(re, im)); };
  const tone = (w, m, t, dur, v, out, o) => {
    o = o || {}; const c = Snd.ctx, s = c.createOscillator(), g = c.createGain(); if (typeof w === 'string') s.type = w; else s.setPeriodicWave(w); s.frequency.setValueAtTime(f(m), t); const a = o.a || .003, r = o.r || .04, e = t + Math.max(a + .01, dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(v * (o.s === undefined ? .7 : o.s), t + a, o.d || .12); g.gain.setTargetAtTime(.0001, e, r / 2.5); s.connect(g); g.connect(out);
    if (o.vib && dur > .28) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.8; lg.gain.setValueAtTime(0, t + .16); lg.gain.linearRampToValueAtTime(f(m) * .0075, t + .34); l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(e + r * 2); }
    s.start(t); s.stop(e + r * 2.5);
  };
  const S = {
    sq50: (m, t, d, v, o) => tone(pulse(.5), m, t, d * .94, v * .2, o, { vib: 1 }), sq25: (m, t, d, v, o) => tone(pulse(.25), m, t, d * .94, v * .24, o, { vib: 1 }), sq12: (m, t, d, v, o) => tone(pulse(.125), m, t, d * .8, v * .24, o, { s: .35, d: .07 }),
    tri: (m, t, d, v, o) => tone('triangle', m, t, d * .9, v * .52, o, { s: .9 }), saw: (m, t, d, v, o) => tone('sawtooth', m, t, d * .9, v * .2, o, {}),
    plain(m, t, d, v, o, hold) { tone('triangle', m, t, hold ? d : Math.max(.18, Math.min(d, .8)), v * .3, o, hold ? { a: .03, s: .85 } : { a: .003, s: .12, d: .2 }); },
    drum(k, t, v, out) {
      const low = /kick|bdrum|taiko$|frame$|ltom|congaO|bdrum/.test(k), mid = /tom|conga|quinto|bongo|taikoH|frameS|wood|clave|cow/.test(k);
      if (low || mid) { const c = Snd.ctx, s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(low ? 150 : 330, t); s.frequency.exponentialRampToValueAtTime(low ? 46 : 170, t + .12); g.gain.setValueAtTime(.8 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + (low ? .24 : .12)); s.connect(g); g.connect(out); s.start(t); s.stop(t + .3); }
      else Snd.noise(t, /crash|clash|swell|gong|sus/.test(k) ? .9 : /snare|clap/.test(k) ? .13 : .04, /snare|clap/.test(k) ? 1200 : 5200, /snare|clap/.test(k) ? 2600 : 8000, v * .7, out);
    },
    /* chip drums */
    ck(t, v, o) { const c = Snd.ctx, s = c.createOscillator(), g = c.createGain(); s.type = 'triangle'; s.frequency.setValueAtTime(210, t); s.frequency.exponentialRampToValueAtTime(42, t + .1); g.gain.setValueAtTime(.95 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); s.connect(g); g.connect(o); s.start(t); s.stop(t + .2); },
    cs(t, v, o) { Snd.noise(t, .12, 900, 1900, v * 1.0, o); }, ch(t, v, o) { Snd.noise(t, .03, 6000, 9000, v * .5, o); }, co(t, v, o) { Snd.noise(t, .14, 5000, 8000, v * .42, o); }
  };
  S.sq50.pan = .12; S.sq25.pan = -.16; S.sq12.pan = .34; return S;
})();
/* single notes for screens and the Studio */
const Voice = {}; [['epiano', 'piano'], ['piano', 'piano'], ['flute', 'flute'], ['strings', 'strings'], ['bell', 'glock'], ['vibes', 'vibes'], ['chip', 'sq50'], ['choir', 'choir'], ['harp', 'harp'], ['koto', 'koto'], ['sax', 'sax'], ['horn', 'horn'], ['marimba', 'marimba']].forEach(([k, i]) => { Voice[k] = (m, t, d, v, bus) => Orch.note(i, m, t, d, Math.min(1, (v || .2) * 3.2), { bus }); });
