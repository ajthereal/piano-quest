/* ==== EAR: the ear that knows the score. detector.js hears any note; this one knows which keys are due now
   and asks one thing only: was this key struck just now? It reads the same spectrum, so it costs almost nothing. No DOM. ==== */
'use strict';
const Ear = (function () {
  const DATA = typeof EAR_DATA !== 'undefined' ? EAR_DATA : require('./ear-data.js');
  const LO = 28, HI = 100, H = 6, KEEP = 40, HZ = m => 440 * Math.pow(2, (m - 69) / 12), db = x => 20 * Math.log10(x > 1e-9 ? x : 1e-9), clip = (x, a, b) => x < a ? a : x > b ? b : x;
  const NAMES = ['lev', 'cnt', 'rise', 'rmax', 'nb1', 'nb2', 'sub', 'oe', 'on', 'comp', 'subr', 'subl', 'exc', 'risecnt', 'nbmin', 'riseon', 'r12', 'l15', 'subx', 'few', 'nw1', 'nw2', 'L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3', 'R4', 'sh', 'low'];
  function Ear(sr, size) {
    this.binHz = sr / (size || 16384); this.top = (size || 16384) / 2 - 2; this.lo = []; this.hi = []; this.fr = []; this.fx = [];
    for (let m = LO; m <= HI; m++) for (let h = 1; h <= H; h++) {
      const f = HZ(m) * h, x = clip(Math.log(f / 55) / Math.log(1.26), 0, 20.99); this.fr.push(f); this.fx.push(x);
      this.lo.push(Math.min(this.top, Math.max(1, Math.round(f * Math.pow(2, -38 / 1200) / this.binHz)))); this.hi.push(Math.min(this.top, Math.max(2, Math.round(f * Math.pow(2, 42 / 1200) / this.binHz))));
    }
    this.masks = {}; this.reset();
  }
  Ear.prototype.reset = function () { this.fs = []; this.mag = null; };
  /* one frame: how strong is every partial of every key, and how strong is the noise around it */
  Ear.prototype.push = function (mag, t, e) {
    const n = this.fr.length, a = new Float32Array(n), b = new Float32Array(n), fl = [];
    for (let i = 0; i < n; i++) { let v = 0; for (let k = this.lo[i], z = this.hi[i]; k <= z; k++) if (mag[k] > v) v = mag[k]; a[i] = v; }
    // the noise: the middle value of each third of an octave
    for (let q = 0, f = 55; q < 23; q++, f *= 1.26) { const s = []; for (let k = Math.max(1, Math.floor(f / 1.122 / this.binHz)), z = Math.min(this.top, Math.ceil(f * 1.122 / this.binHz)), st = Math.max(1, (z - k) >> 5); k <= z; k += st) s.push(mag[k]); s.sort((x, y) => x - y); fl.push(s[s.length >> 1] || 0); }
    for (let i = 0; i < n; i++) { const x = this.fx[i], k = x | 0; b[i] = fl[k] + (fl[k + 1] - fl[k]) * (x - k); }
    this.fs.push({ t, e, a, b }); if (this.fs.length > KEEP) this.fs.shift(); this.mag = mag;
  };
  Ear.prototype.pk = function (f) { let v = 0; for (let k = Math.max(1, Math.round(f * .978 / this.binHz)), z = Math.min(this.top, Math.round(f * 1.0246 / this.binHz)); k <= z; k++) if (this.mag[k] > v) v = this.mag[k]; return v; };
  /* the partials of key m that no other due key makes too */
  Ear.prototype.own = function (m, others) {
    const key = m + ':' + others; if (this.masks[key]) return this.masks[key];
    const out = []; for (let h = 1; h <= H; h++) { const f = HZ(m) * h; if (f > 5200) break; if (!others.some(o => { for (let k = 1; k <= 14; k++) if (Math.abs(HZ(o) * k - f) < Math.max(11, f * .034)) return true; return false; })) out.push(h); }
    return this.masks[key] = out;
  };
  /* what the sound says about key m, struck together with the keys in `others`: one row of numbers (NAMES), or null */
  Ear.prototype.feat = function (m, others) {
    const F = this.fs, fr = F[F.length - 1]; if (F.length < 8 || m < LO || m > HI) return null;
    const now = fr.t, a = fr.a, b = fr.b, ix = (q, h) => (q - LO) * H + h - 1, side = (q, i) => Math.max(q > LO ? a[i - H] : 0, q < HI ? a[i + H] : 0);
    const past = F.filter(f => now - f.t >= 98 && now - f.t <= 312); if (past.length < 2) return null;
    const low = i => { let v = 1e9; for (const f of past) { const x = f.a[i] > f.b[i] ? f.a[i] : f.b[i]; if (x < v) v = x; } return v; }, up = i => db((a[i] > b[i] ? a[i] : b[i]) / low(i));
    let X = this.own(m, others); const hid = X.length < 2; if (hid) X = this.own(m, []);
    const n = X.length; let lev = 0, cnt = 0, rise = 0, rmax = 0, mean = 0;
    X.forEach(h => { const i = ix(m, h), r = clip(up(i), -8, 24); lev += clip(db(a[i] / b[i]), 0, 40); mean += db(a[i]); if (a[i] > 3 * b[i] && a[i] > 1.2 * side(m, i)) cnt++; rise += r; if (r > rmax) rmax = r; });
    lev /= n; cnt /= n; rise /= n; mean /= n;
    // partial by partial: loudness over the noise and rise. A partial that the other key makes too: what it is louder than that key's neighbours
    const LV = [], RV = []; let shared = 0;
    for (let h = 1; h <= 4; h++) { const i = ix(m, h), own = X.indexOf(h) >= 0; if (!own) shared++; LV.push(own ? clip(db(a[i] / b[i]), 0, 40) : -5); RV.push(clip(up(i), -8, 24)); }
    const E = (q, hs) => { let s = 0; if (q >= LO && q <= HI) hs.forEach(h => { s += a[ix(q, h)]; }); return s; }, Em = E(m, X), sideHs = q => hid ? X : this.own(q, others);
    const nb1 = clip(db(Em / Math.max(1e-9, E(m - 1, X), E(m + 1, X))), -30, 30), nb2 = clip(db(Em / Math.max(1e-9, E(m - 2, sideHs(m - 2)), E(m + 2, sideHs(m + 2)))), -30, 30);
    // the same, counting only what is new: the key played before may still ring right next to this one
    const N = (q, hs) => { let s = 0; if (q >= LO && q <= HI) hs.forEach(h => { const i = ix(q, h); let v = 0; for (const f of past) v += f.a[i]; v = a[i] - v / past.length; if (v > 0) s += v; }); return s; }, Nm = N(m, X);
    const nw1 = clip(db(Nm / Math.max(1e-9, N(m - 1, X), N(m + 1, X))), -30, 30), nw2 = clip(db(Nm / Math.max(1e-9, N(m - 2, sideHs(m - 2)), N(m + 2, sideHs(m + 2)))), -30, 30);
    // an octave below would sound between the partials
    const half = m - 12 >= LO ? this.own(m - 12, others).filter(h => h === 1 || h === 3 || h === 5) : []; let sub = 0, subr = 0, subl = 0;
    half.forEach(h => { const i = ix(m - 12, h); sub += db(a[i]) / half.length; subr += clip(up(i), -6, 20) / half.length; subl += clip(db(a[i] / b[i]), 0, 30) / half.length; });
    sub = half.length ? clip(sub - mean, -30, 30) : -18;
    const av = l => l.reduce((s, h) => s + db(a[ix(m, h)]), 0) / l.length, odd = X.filter(h => h % 2), even = X.filter(h => h % 2 === 0), oe = odd.length && even.length ? clip(av(odd) - av(even), -30, 30) : 0;
    let quiet = 1e9, loud = 0; past.forEach(f => { if (f.e < quiet) quiet = f.e; }); F.forEach(f => { if (now - f.t <= 152 && f.e > loud) loud = f.e; });
    const on = clip(db(loud / Math.max(quiet, 1e-9)), -30, 30);
    // a key next to it that explains the sound better
    let comp = 0; const all = others.concat([m]);
    for (let d = -4; d <= 4; d++) { const q = m + d; if (!d || q < LO || q > HI || others.indexOf(q) >= 0) continue; const Y = this.own(q, all); if (Y.length < 2) continue; let c = 0, r = 0; Y.forEach(h => { const i = ix(q, h); if (a[i] > 3 * b[i] && a[i] > 1.2 * side(q, i)) c++; r += clip(up(i), 0, 18); }); const v = c * r / Y.length / Y.length; if (v > comp) comp = v; }
    // partials shared with a lower key: are they louder than that key alone would make them?
    let exc = 0, ne = 0; others.forEach(o => { if (o > m) return; for (let h = 1; h <= 3; h++) { const k = Math.round(HZ(m) * h / HZ(o)); if (k > 15 || Math.abs(HZ(o) * k - HZ(m) * h) > Math.max(11, HZ(m) * h * .034)) continue; const p = this.pk(HZ(o) * k), q0 = k > 1 ? this.pk(HZ(o) * (k - 1)) : this.pk(HZ(o) * (k + 1)); exc += clip(db(p) - (db(q0) + db(this.pk(HZ(o) * (k + 1)))) / 2, -25, 25); ne++; } });
    exc = ne ? exc / ne : 4;
    return { hid, x: [lev, cnt, rise, rmax, nb1, nb2, sub, oe, on, comp, subr, subl, exc, rise * cnt, clip(Math.min(nb1, nb2), -15, 15), clip(rise, 0, 12) * clip(on, 0, 10) / 10, clip(rise, -6, 12), clip(lev, 0, 15), clip(sub, -15, 15) * clip(subr, 0, 12) / 12, n < 3 ? 1 : 0, nw1, nw2].concat(LV, RV, [shared, others.length && others[0] < m ? m - others[0] : 0]) };
  };
  /* the answer for one row of numbers: many small yes/no trees vote (ear-data.js) */
  Ear.vote = function (x) {
    let z = DATA.base; for (const t of DATA.trees) { let i = 0; while (t[i] >= 0) i = x[t[i]] <= t[i + 1] ? t[i + 2] : t[i + 3]; z += t[i + 1]; }
    return 1 / (1 + Math.exp(-z));
  };
  /* the chance (0 to 1) that key m was struck in the last quarter of a second, alone or together with `others` */
  Ear.prototype.prob = function (m, others) {
    others = others || []; const f = this.feat(m, others); return f ? Ear.vote(f.x.concat(others.every(o => o < m) ? 1 : 0, others.length ? 1 : 0)) : 0;
  };
  /* when it was struck: its partials are halfway up about 55 ms after the hammer, because one look at the sound is 186 ms long. LAG is less, so that it is as late as the listener, which measures the timing delay */
  const LAG = 33;
  Ear.prototype.struck = function (m, others) {
    let X = this.own(m, others || []); if (X.length < 2) X = this.own(m, []);
    const F = this.fs, n = F.length, now = F[n - 1].t, L = F.map(f => { let s = 0; X.forEach(h => { const i = (m - LO) * H + h - 1; s += db(f.a[i] > f.b[i] ? f.a[i] : f.b[i]); }); return s / X.length; });
    let i1 = n - 1; for (let i = n - 1; i >= 0 && now - F[i].t <= 130; i--) if (L[i] > L[i1]) i1 = i;
    let i0 = i1; for (let i = i1; i >= 0 && F[i1].t - F[i].t <= 260; i--) if (L[i] < L[i0]) i0 = i;
    const half = (L[i0] + L[i1]) / 2; let t = now - 85;
    for (let i = i1; i > i0; i--) if (L[i - 1] < half) { t = F[i - 1].t + (F[i].t - F[i - 1].t) * (half - L[i - 1]) / Math.max(.01, L[i] - L[i - 1]) - LAG; break; }
    return clip(t, now - 140, now - 30);   // it is always noticed within this time
  };
  Ear.NAMES = NAMES;
  return Ear;
})();
if (typeof module !== 'undefined') module.exports = Ear;
/* ==== EAR END ==== */
