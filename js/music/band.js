/* ==== BAND: the song engine. One clock for a whole battle (or a map), genre instruments, real song sections ====
   A song is written in scale steps and roman-numeral chords, so it plays in any key:
     { bpm, mode, kit, swing, form: [{ name, chords: ['I', 'V', 'IV V', ...], lead: '4/1 5/0.5 ...' }], solo: {1: [...], 2: [...], 4: [...]} }
   Lead tokens: scale step from the tonic (0 = do, 7 = do above, -3 = sol below), # or b for a chromatic shift, /beats. r = rest.
   The battle gives the band a plan, bar by bar:
     band:   the full band plays the song (the enemy's turn)
     listen: the player is the melody. Only mic-safe sounds: noise drums, a sub bass below what the pitch detector hears,
             and high, short chord sparkles that never use a pitch class the player should play at that moment
     count:  the count-in (loud snaps on the beats), read: the reading bar (soft ticks) */
'use strict';
const Voice = {
  /* every voice: (midi, t, dur, vol, bus) on the audio clock */
  osc(type, f, t, dur, vol, bus, a, r, detune) {
    const c = Snd.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, Math.max(t + a, t + dur - r)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05); return { o, g };
  },
  f: m => 440 * Math.pow(2, (m - 69) / 12),
  filt(type, freq, q, bus) { const f = Snd.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7; f.connect(bus); return f; },
  pluck(m, t, dur, vol, bus, bright) {   // koto, harp, pizzicato: a bright attack that dies fast
    const lp = Voice.filt('lowpass', bright || 3000, 1, bus);
    lp.frequency.setValueAtTime(bright || 3000, t); lp.frequency.exponentialRampToValueAtTime(500, t + Math.min(0.6, dur));
    Voice.osc('sawtooth', Voice.f(m), t, Math.min(dur, 1.2), vol, lp, 0.003, Math.min(dur, 1.2) * 0.9);
    Voice.osc('triangle', Voice.f(m), t, Math.min(dur, 1.4), vol * 0.8, bus, 0.003, Math.min(dur, 1.4) * 0.95);
  },
  strings(m, t, dur, vol, bus) {
    const lp = Voice.filt('lowpass', 2200, 0.5, bus);
    Voice.osc('sawtooth', Voice.f(m), t, dur, vol * 0.5, lp, Math.min(0.12, dur * 0.3), Math.min(0.2, dur * 0.4), -7);
    Voice.osc('sawtooth', Voice.f(m), t, dur, vol * 0.5, lp, Math.min(0.12, dur * 0.3), Math.min(0.2, dur * 0.4), 7);
  },
  flute(m, t, dur, vol, bus) {
    const v = Voice.osc('sine', Voice.f(m), t, dur, vol, bus, 0.05, Math.min(0.15, dur * 0.4));
    const lfo = Snd.ctx.createOscillator(), lg = Snd.ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = Voice.f(m) * 0.006;
    lfo.connect(lg); lg.connect(v.o.frequency); lfo.start(t + 0.15); lfo.stop(t + dur + 0.05);
    Voice.osc('triangle', Voice.f(m) * 2, t, dur, vol * 0.12, bus, 0.05, 0.1);
  },
  epiano(m, t, dur, vol, bus) {
    Voice.osc('sine', Voice.f(m), t, Math.max(0.3, dur), vol, bus, 0.004, Math.max(0.3, dur) * 0.9);
    Voice.osc('sine', Voice.f(m) * 4, t, 0.25, vol * 0.18, bus, 0.002, 0.22);
  },
  vibes(m, t, dur, vol, bus) {
    const d = Math.max(0.6, dur * 1.3), v = Voice.osc('sine', Voice.f(m), t, d, vol, bus, 0.003, d * 0.95);
    const lfo = Snd.ctx.createOscillator(), lg = Snd.ctx.createGain(); lfo.frequency.value = 6; lg.gain.value = vol * 0.4;
    lfo.connect(lg); lg.connect(v.g.gain); lfo.start(t); lfo.stop(t + d + 0.05);
  },
  sax(m, t, dur, vol, bus) {
    const lp = Voice.filt('lowpass', 1600, 2.5, bus);
    Voice.osc('sawtooth', Voice.f(m), t, dur, vol, lp, 0.03, 0.06);
  },
  organ(m, t, dur, vol, bus) {
    [1, 2, 3].forEach((h, i) => Voice.osc('sine', Voice.f(m) * h, t, dur, vol * [0.6, 0.35, 0.2][i], bus, 0.01, 0.06));
  },
  guitar(m, t, dur, vol, bus) {   // overdriven: a saw through a soft clipper
    const c = Snd.ctx, ws = c.createWaveShaper(), curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 4); }
    ws.curve = curve; const lp = Voice.filt('lowpass', 2600, 0.8, bus); ws.connect(lp);
    Voice.osc('sawtooth', Voice.f(m), t, dur, vol, ws, 0.004, 0.08, -5);
    Voice.osc('sawtooth', Voice.f(m) * 1.4983, t, dur, vol * 0.6, ws, 0.004, 0.08, 5);   // power chord fifth
  },
  brass(m, t, dur, vol, bus) {
    const lp = Voice.filt('lowpass', 900, 1.2, bus);
    lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(2400, t + 0.08);
    Voice.osc('sawtooth', Voice.f(m), t, dur, vol, lp, 0.02, 0.07);
  },
  chip(m, t, dur, vol, bus) { Voice.osc('square', Voice.f(m), t, Math.max(0.06, dur * 0.92), vol * 0.6, bus, 0.006, 0.05); },
  bell(m, t, dur, vol, bus) { Voice.osc('triangle', Voice.f(m), t, Math.max(0.2, dur), vol, bus, 0.003, Math.max(0.2, dur) * 0.9); },
  sparkle(m, t, vol, bus) { Voice.osc('sine', Voice.f(m), t, 0.09, vol, bus, 0.002, 0.08); },   // the mic-safe chord tick
  bassTri(m, t, dur, vol, bus) { Voice.osc('triangle', Voice.f(m), t, Math.max(0.08, dur * 0.85), vol, bus, 0.005, 0.06); },
  upright(m, t, dur, vol, bus) {
    const lp = Voice.filt('lowpass', 900, 0.7, bus);
    Voice.osc('triangle', Voice.f(m), t, Math.max(0.15, dur * 0.9), vol, bus, 0.004, Math.max(0.1, dur * 0.5));
    Voice.osc('sawtooth', Voice.f(m), t, 0.12, vol * 0.25, lp, 0.002, 0.1);
  },
  sub(m, t, dur, vol, bus) { Voice.osc('square', Voice.f(m), t, Math.max(0.08, dur), vol, bus, 0.004, 0.05); }   // below the detector (E1..D#2)
};

/* drums. Noise hits (h, x, r, S) are mic-safe; kick, snare body and toms only play in band bars */
const Drum = {
  kick(t, vol, bus) {   // like Snd.kick, but it does not close the mic (band bars only; the mic ignores it by its pitch)
    const c = Snd.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.8 * vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.26);
  },
  hit(k, t, vol, bus) {
    vol = vol || 1;
    if (k === 'k') Drum.kick(t, 0.85 * vol, bus);
    else if (k === 's') { Snd.noise(t, 0.12, 1000, 2400, 1.0 * vol, bus); Voice.osc('triangle', 190, t, 0.08, 0.12 * vol, bus, 0.002, 0.07); }
    else if (k === 'h') Snd.noise(t, 0.025, 6000, 9000, 0.4 * vol, bus);
    else if (k === 'o') Snd.noise(t, 0.18, 5000, 8000, 0.35 * vol, bus);
    else if (k === 'r') Snd.noise(t, 0.3, 5500, 7500, 0.3 * vol, bus);
    else if (k === 'c') Snd.noise(t, 1.1, 4000, 7000, 0.55 * vol, bus);
    else if (k === 'x') Snd.noise(t, 0.05, 4500, 7000, 0.35 * vol, bus);
    else if (k === 'S') Snd.snap(t, 0.8 * vol);
    else if (k === 'H') Snd.hat(t, false, 0.6 * vol);
    else if (k === 'A') Snd.hat(t, true, 0.7 * vol);
    else if (k === 't') { const c = Snd.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.25); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6 * vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.45); }
  }
};

/* ---- genre kits: what each part plays. Patterns: 16 steps per bar ----
   drums: band pattern; safe: the mic-safe pattern while the player plays
   bass: style of the bass line in band bars. comp: chord rhythm (band), sparkle: steps for the chord ticks while listening */
const KITS = {
  classical: { lead: 'strings', counter: 'flute', comp: 'pluck', bass: 'bassTri', bassStyle: 'half',
    drums: ['k...h...k...h...', 'k...h.h.k...h...'], safe: ['H...x...H...x...'], compSteps: [2, 6, 10, 14], compStyle: 'arp', sparkle: [2, 6, 10, 14], swing: 0 },
  pentatonic: { lead: 'flute', counter: 'pluck', comp: 'pluck', bass: 'bassTri', bassStyle: 'fusion',
    drums: ['k.h.s.hkk.h.s.h.', 'k.h.s.h.k.hks.h.'], safe: ['H.x.S.x.H.x.S.x.'], compSteps: [2, 6, 10, 14], compStyle: 'arp', sparkle: [2, 6, 10, 14], swing: 0 },
  jazz: { lead: 'sax', counter: 'vibes', comp: 'epiano', bass: 'upright', bassStyle: 'walk',
    drums: ['r...r.rhr...r.rh', 'r..kr.rhr...r.rs'], safe: ['A...H.HxA...H.Hx'], compSteps: [6, 14], compStyle: 'stab', sparkle: [6, 14], swing: 0.64 },
  rock: { lead: 'guitar', counter: 'organ', comp: 'guitar', bass: 'bassTri', bassStyle: 'eighths',
    drums: ['k.h.s.h.k.k.s.h.', 'k.h.s.hkk.h.s.hs'], safe: ['A.H.S.H.A.H.S.H.'], compSteps: [2, 6, 10, 14], compStyle: 'stab', sparkle: [2, 6, 10, 14], swing: 0 },
  latin: { lead: 'flute', counter: 'vibes', comp: 'pluck', bass: 'bassTri', bassStyle: 'tumbao',
    drums: ['k.xxsx.xk.xxs.xx', 'k.xxsx.xk.xxsx.x'], safe: ['H.xxS.x.H.xxS.x.'], compSteps: [3, 6, 10, 13], compStyle: 'stab', sparkle: [3, 6, 10, 13], swing: 0 },
  baroque: { lead: 'organ', counter: 'strings', comp: 'pluck', bass: 'bassTri', bassStyle: 'walkStraight',
    drums: ['................'], safe: ['H...H...H...H...'], compSteps: [2, 6, 10, 14], compStyle: 'arp', sparkle: [2, 6, 10, 14], swing: 0 },
  chip: { lead: 'chip', counter: 'bell', comp: 'chip', bass: 'bassTri', bassStyle: 'eighths',
    drums: ['k.h.s.h.k.k.s.h.'], safe: ['H.x.S.x.H.x.S.x.'], compSteps: [2, 6, 10, 14], compStyle: 'stab', sparkle: [2, 6, 10, 14], swing: 0 },
  castle: { lead: 'brass', counter: 'organ', comp: 'strings', bass: 'bassTri', bassStyle: 'eighths',
    drums: ['k.hks.h.k.hks.ht', 'k.hks.h.kkhks.hs'], safe: ['A.H.S.H.A.H.S.H.'], compSteps: [2, 6, 10, 14], compStyle: 'pad', sparkle: [2, 6, 10, 14], swing: 0 }
};

function parseLead(str) {
  const out = []; let beat = 0;
  if (!str) return { notes: out, len: 0 };
  str.trim().split(/\s+/).forEach(tok => {
    const [p, d] = tok.split('/'); const dur = +d;
    if (p !== 'r') { const m = /^(#|b)?(-?\d+)$/.exec(p); if (m) out.push({ s: +m[2], shift: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0, beat, dur }); }
    beat += dur;
  });
  return { notes: out, len: beat };
}

const Band = {
  playing: false, timer: null,
  /* opts: { song, key, bpm, plan(bar) -> spec, loop } */
  start(opts) {
    Music.stop(); this.stop();
    const c = Snd.safe(x => x); if (!c) return false;
    this.song = opts.song; this.key = opts.key; this.kit = KITS[opts.song.kit] || KITS.chip;
    this.swing = opts.song.swing !== undefined ? opts.song.swing : this.kit.swing;
    this.spb = 60 / opts.bpm; this.bpm = opts.bpm; this.barLen = 4 * this.spb;
    this.leadCtx = keyCtx(this.key, homeFor(this.key, 33, 39));
    this.bassCtx = keyCtx(this.key, homeFor(this.key, 14, 20));
    this.form = opts.song.form.map(sec => ({ name: sec.name, chords: sec.chords, lead: parseLead(sec.lead), counter: parseLead(sec.counter) }));
    this.plan = opts.plan || (bar => this.loopSpec(bar));
    this.startA = c.currentTime + 0.15; this.slice = 0; this.cache = {};
    this.playing = true; clearInterval(this.timer); this.timer = setInterval(() => this.pump(), 30); this.pump();
    return true;
  },
  /* a plain loop through the form (map music) */
  formBar(n) {
    let total = 0; this.form.forEach(s => total += s.chords.length);
    let k = ((n % total) + total) % total;
    for (let i = 0; i < this.form.length; i++) { if (k < this.form[i].chords.length) return { sec: i, bar: k }; k -= this.form[i].chords.length; }
    return { sec: 0, bar: 0 };
  },
  formLen() { let t = 0; this.form.forEach(s => t += s.chords.length); return t; },
  loopSpec(bar) { return { mode: 'band', form: this.formBar(bar) }; },
  spec(bar) {
    if (this.cache[bar]) return this.cache[bar];
    const sp = Object.assign({}, this.plan(bar));
    if (sp.form) sp.chordSyms = this.form[sp.form.sec].chords[sp.form.bar];
    sp.ch = barChords(sp.chordSyms || 'I', this.key);
    this.cache[bar] = sp; if (bar > 3) delete this.cache[bar - 4];
    return sp;
  },
  barA(bar) { return this.startA + bar * this.barLen; },
  beatPerf(beat) { return Snd.perfAt(this.startA + beat * this.spb); },
  nowBeat() { return Snd.ctx ? (Snd.ctx.currentTime - this.startA) / this.spb : 0; },
  pump() {
    const c = Snd.ctx; if (!c || !this.playing) return;
    const until = c.currentTime + 0.3, q = this.spb / 4;
    while (this.startA + this.slice * q < until) { try { this.scheduleSlice(this.slice); } catch (e) { console.warn(e); } this.slice++; }
  },
  /* slice time with swing: the off-beat eighth is pushed late */
  sliceT(bar, pos) {
    let t = this.barA(bar) + pos * this.spb / 4;
    if (this.swing && pos % 4 === 2) t += (this.swing - 0.5) * this.spb;
    return t;
  },
  scheduleSlice(s) {
    const bar = Math.floor(s / 16), pos = s % 16, sp = this.spec(bar), kit = this.kit, M = Snd.music;
    const t = this.sliceT(bar, pos), q = this.spb / 4, half = pos < 8 ? 0 : 1, chord = sp.ch[half];
    if (this.swing && pos % 2 === 1) return;   // swing feel: no 16ths
    if (sp.mode === 'band' || sp.mode === 'rest') {
      const loud = sp.mode === 'band' ? 1 : 0.6;
      // drums
      const pat = kit.drums[bar % kit.drums.length], k = pat[pos];
      if (k && k !== '.') Drum.hit(k, t, loud, M);
      if (pos === 0 && sp.crash) Drum.hit('c', t, 0.8, M);
      // bass
      this.bassLine(bar, pos, t, sp, chord, loud);
      // comp
      this.comp(bar, pos, t, sp, chord, loud);
      // lead melody (the song)
      if (sp.mode === 'band' && sp.form) {
        const sec = this.form[sp.form.sec], b0 = sp.form.bar * 4 + pos / 4, b1 = b0 + 0.25;
        sec.lead.notes.forEach(n => { if (n.beat >= b0 - 1e-6 && n.beat < b1 - 1e-6) this.leadNote(kit.lead, n, t, n.dur * this.spb, 0.11); });
        sec.counter.notes.forEach(n => { if (n.beat >= b0 - 1e-6 && n.beat < b1 - 1e-6) this.leadNote(kit.counter, n, t, n.dur * this.spb, 0.06, -7); });
      }
      return;
    }
    // ---- listening bars: mic-safe only ----
    if (sp.mode === 'count') { if (pos % 4 === 0) Snd.snap(t, 1); else if (pos % 2 === 0) Snd.hat(t, false, 0.3); }
    else if (sp.mode === 'read') { if (pos % 4 === 0) Snd.hat(t, pos === 0, 0.5); }
    else {
      const pat = kit.safe[bar % kit.safe.length], k = pat[pos];
      if (k && k !== '.') Drum.hit(k, t, 0.9, M);
    }
    // sub bass on each beat (low enough that the pitch detector cannot hear it), dropped when the left hand plays the bass
    if (pos % 4 === 0 && !sp.lh && !sp.quiet) {
      const root = 28 + mod(chord.rootPc - 4, 12);   // E1..D#2
      Snd.tone('square', root, t, q * (sp.mode === 'listen' ? 2.2 : 1.6), 0.1, M, { a: 0.004, r: 0.05 }, true);
    }
    // high chord ticks: never a pitch class the player should play right now
    if (sp.mode === 'listen' && !sp.quiet && kit.sparkle.indexOf(pos) >= 0) {
      const beat = bar * 4 + pos / 4, avoid = (sp.avoid && sp.avoid(beat)) || [];
      const tones = chord.pcs.filter(pc => avoid.indexOf(pc) < 0).slice(0, 2);
      tones.forEach((pc, i) => {
        const m = 84 + mod(pc - 0, 12) + (i ? 0 : 0);   // C6..B6
        Voice.sparkle(m + (m < 85 ? 12 : 0), t, 0.035, M);
        Snd.songNotes.push({ t: Snd.perfAt(t), end: Snd.perfAt(t + 0.12), pc });
        Snd.clicks.push(Snd.perfAt(t) + 5);
      });
      if (Snd.clicks.length > 64) Snd.clicks.splice(0, Snd.clicks.length - 64);
    }
  },
  leadNote(inst, n, t, dur, vol, octave) {
    const sp = this.leadCtx.spell(n.s, n.shift), m = sp.midi + (octave ? -12 * (octave < 0 ? 1 : 0) : 0);
    const v = Voice[inst] || Voice.chip; v(m, t, Math.max(0.08, dur * 0.95), vol, Snd.music);
    Snd.songNotes.push({ t: Snd.perfAt(t), end: Snd.perfAt(t + dur), pc: mod(m, 12) });
    if (Snd.songNotes.length > 80) Snd.songNotes.splice(0, Snd.songNotes.length - 80);
  },
  bassNote(m, t, dur, vol) {
    (Voice[this.kit.bass] || Voice.bassTri)(m, t, dur, vol, Snd.music);
    Snd.songNotes.push({ t: Snd.perfAt(t), end: Snd.perfAt(t + dur), pc: mod(m, 12) });
  },
  /* the bass in band bars: root on the strong beats, genre patterns in between */
  bassLine(bar, pos, t, sp, chord, loud) {
    const root = 40 + mod(chord.rootPc - 4, 12), fifth = root + 7 > 52 ? root - 5 : root + 7, oct = root + 12 > 55 ? root : root + 12;
    const st = this.kit.bassStyle, q = this.spb / 4, v = 0.22 * loud;
    const next = this.spec(bar + (pos >= 8 ? 1 : 0)).ch[pos >= 8 ? 0 : 1];
    const nextRoot = 40 + mod(next.rootPc - 4, 12);
    if (st === 'half') { if (pos === 0) this.bassNote(root, t, q * 7, v); else if (pos === 8) this.bassNote(fifth, t, q * 7, v); }
    else if (st === 'eighths') { if (pos % 2 === 0) this.bassNote(pos === 6 || pos === 14 ? oct : root, t, q * 1.8, v * (pos % 4 ? 0.8 : 1)); }
    else if (st === 'fusion') { const p = { 0: root, 3: root, 6: fifth, 8: oct, 11: fifth, 14: root }; if (p[pos] !== undefined) this.bassNote(p[pos], t, q * 2.4, v); }
    else if (st === 'tumbao') { const p = { 0: root, 6: fifth, 8: fifth, 12: root }; if (p[pos] !== undefined) this.bassNote(p[pos], t, q * (pos === 0 ? 5 : 3.5), v); }
    else if (st === 'walk' || st === 'walkStraight') {
      if (pos % 4 !== 0) return;
      const beat = pos / 4, third = root + (chord.pcs.indexOf(mod(chord.rootPc + 3, 12)) >= 0 ? 3 : 4);
      let m = beat === 0 ? root : beat === 1 ? (bar % 2 ? third : fifth) : beat === 2 ? (pos >= 8 && sp.ch[1] !== sp.ch[0] ? 40 + mod(sp.ch[1].rootPc - 4, 12) : fifth) : (nextRoot + (nextRoot > root ? -1 : 1));
      this.bassNote(m, t, this.spb * 0.9, v);
    }
  },
  /* chords in band bars */
  comp(bar, pos, t, sp, chord, loud) {
    const kit = this.kit, steps = kit.compSteps, q = this.spb / 4;
    const voicing = chord.pcs.slice(0, 4).map(pc => 60 + mod(pc - 0, 12)).sort((a, b) => a - b);
    const inst = Voice[kit.comp] || Voice.bell;
    if (kit.compStyle === 'pad') { if (pos === 0) voicing.slice(0, 3).forEach(m => Voice.strings(m, t, this.barLen * 0.98, 0.05 * loud, Snd.music)); return; }
    if (steps.indexOf(pos) < 0) return;
    if (kit.compStyle === 'arp') {
      const i = steps.indexOf(pos) + (bar % 2) * 2, m = voicing[i % voicing.length] + (i >= voicing.length ? 12 : 0);
      inst(m, t, q * 3, 0.06 * loud, Snd.music);
    } else voicing.slice(0, 3).forEach(m => inst(m, t, q * 1.4, 0.045 * loud, Snd.music));
    voicing.forEach(m => Snd.songNotes.push({ t: Snd.perfAt(t), end: Snd.perfAt(t + q * 3), pc: mod(m, 12) }));
  },
  stop() {
    clearInterval(this.timer); this.timer = null; this.mapOf = null;
    if (this.playing) { this.playing = false; Music.stop(); }
  }
};
