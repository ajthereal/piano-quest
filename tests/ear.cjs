/* node tests/ear.cjs : the microphone's two ears on made-up piano notes. The real exam is tools/ear (recorded pianos in noisy rooms) */
const assert = require('assert'), Det = require('../js/audio/detector.js'), Ear = require('../js/audio/ear.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
/* notes: [midi, start in seconds, loudness, length]. A plain piano-like tone: overtones that get weaker and die away faster the higher they are */
function sound(notes, sec, sr) {
  const x = new Float32Array(Math.round(sec * sr)); for (let i = 0; i < x.length; i++) x[i] = (rnd() - 0.5) * 0.001;
  notes.forEach(([m, at, v, len]) => { const f = 440 * Math.pow(2, (m - 69) / 12), a = Math.round(at * sr), end = Math.round((at + (len || 1.5)) * sr);
    for (let h = 1; h <= 8 && f * h < 6000; h++) { const g = (v || 0.1) / Math.pow(h, 1.1), ph = rnd() * 6, dec = 1.2 + h * 0.7; for (let i = a; i < x.length; i++) { const s = (i - a) / sr, off = i > end ? Math.exp(-(i - end) / sr * 30) : 1; x[i] += g * Math.min(1, s / 0.004) * Math.exp(-s * dec) * off * Math.sin(ph + 2 * Math.PI * f * h * (i - a) / sr); } } });
  return x;
}
/* the best chance (two looks in a row) that `midi` was struck, between two moments, and the time it was struck */
function ask(x, sr, midi, others, from, to) {
  const E = new Ear(sr); let best = 0, last = 0, when = null;
  for (let at = 0.2; at < to; at += 0.025) {
    const end = Math.round(at * sr), buf = new Float32Array(8192); for (let i = 0; i < 8192; i++) buf[i] = end - 8192 + i >= 0 ? x[end - 8192 + i] : 0;
    E.push(Det.spectrum(buf, sr, 8192, 16384).mag, at * 1000, Det.rms(buf, 1024));
    if (at < from) continue; const p = E.prob(midi, others), q = Math.min(p, last); last = p; if (q >= 0.5 && when === null) when = E.struck(midi, others); if (q > best) best = q;
  }
  return { p: best, when };
}
[44100, 48000].forEach(sr => {
  t(sr + ': a single key is heard, its neighbours are not', () => {
    [43, 48, 55, 60, 64, 69, 72, 79].forEach(m => { const x = sound([[m, 0.8]], 1.3, sr), r = ask(x, sr, m, [], 0.8, 1.15); assert(r.p > 0.5, m + ' heard ' + r.p.toFixed(2)); assert(Math.abs(r.when - 800) < 70, m + ' at ' + r.when);
      [-2, -1, 1, 2].forEach(d => { const w = ask(x, sr, m + d, [], 0.8, 1.15); assert(w.p < 0.5, `${m} was played, ${m + d} heard ${w.p.toFixed(2)}`); }); });
  });
  t(sr + ': both hands, also when one key hides in the other', () => {
    [[48, 64], [48, 67], [43, 71], [50, 74], [45, 69], [53, 60], [48, 72]].forEach(([l, h]) => { const x = sound([[l, 0.8], [h, 0.81]], 1.3, sr); [[l, h], [h, l]].forEach(([a, b]) => { const r = ask(x, sr, a, [b], 0.8, 1.15); assert(r.p > 0.4, `${a} with ${b}: ${r.p.toFixed(2)}`); }); });
  });
  t(sr + ': a missing hand is missed', () => {
    [[48, 64], [47, 67], [50, 65], [43, 69]].forEach(([l, h]) => { const x = sound([[l, 0.8]], 1.3, sr), r = ask(x, sr, h, [l], 0.8, 1.15); assert(r.p < 0.5, `only ${l} was played, ${h} heard ${r.p.toFixed(2)}`); });
  });
  t(sr + ': an old note that rings on is not a new one', () => { const x = sound([[60, 0.5, 0.1, 3]], 2.2, sr), r = ask(x, sr, 60, [], 1.05, 2.1); assert(r.p < 0.5, 'ringing ' + r.p.toFixed(2)); });
});
t('the fast pitch finder gives the right note', () => { [40, 52, 60, 67, 76, 81].forEach(m => { const x = sound([[m, 0]], 0.4, 44100), y = Det.yin(x.subarray(8000, 12096), 44100); assert(y && Math.round(y.midiF) === m, m + ' ' + (y && y.midiF)); }); });
console.log(n + ' checks passed');
