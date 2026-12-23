/* listens to the band on paper: plays every song through band.js, records each note, and reports what a trained ear would dislike.
   node tools/score_audit.cjs [song ids]   */
'use strict';
const load = require('./load.cjs');
const g = load(['config', 'music/theory', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs']);
module.exports = function audit(ids, quiet) {
  g.run(`var LOG = []; var Snd = { ctx: { currentTime: 0 }, music: {}, safe(f) { return f(this.ctx); }, perfAt: t => t * 1000, heard() {}, snap() {}, click() {}, cut() {} };
    Orch.note = (i, m, t, d, v) => LOG.push({ i, m, t, d, v }); Orch.hit = () => {}; Orch.has = () => true; Orch.need = () => Promise.resolve(); Mix.fresh = () => {}; Mix.duck = () => {}; Mix.chan = () => ({});
    Object.keys(SYNTH).forEach(k => { SYNTH[k] = () => {}; });
    function record(id, lv) { const S = BAND_SONGS[id], key = S.key || (S.mode === 'minor' ? 'Am' : 'C'), n = S.form.reduce((a, s) => a + s.chords.length, 0), put = Band.put, out = [], pump = Band.pump; let part = null;
      Band.pump = () => {}; Band.start({ song: S, key, bpm: 60, level: lv, delay: 0, plan: b => b < n ? Band.loopSpec(b) : null }); Band.pump = pump; if (!Band.playing) throw new Error('Band.start did not start'); clearInterval(Band.timer); Band.startA = 0;
      Band.put = function (X, P, m, st, len, vel, o) { LOG.length = 0; put.call(this, X, P, m, st, len, vel, o); LOG.forEach(x => out.push({ role: P.r || 'x', i: P.i, m: x.m, b: X.b, beat: X.b * this.meter + st / 4, len: len / 4 })); };
      for (let b = 0; b < n; b++) Band.bar(b); Band.put = put; Band.playing = false;
      return { out, meter: Band.meter, chords: Array.from({ length: n }, (_, b) => Band.spec(b).ch.map(c => ({ name: c.name, pcs: c.pcs }))) }; }`);
  const names = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], nm = m => names[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1), all = JSON.parse(g.run('JSON.stringify(Object.keys(BAND_SONGS))')), res = [];
  (ids && ids.length ? ids : all).forEach(id => [1, 3].forEach(lv => {
    const r = JSON.parse(g.run(`JSON.stringify(record('${id}', ${lv}))`)), N = r.out, bad = {};
    const add = (k, s) => { (bad[k] = bad[k] || []).push(s); };
    const tune = N.filter(x => x.role === 'lead' || x.role === 'line'), rest = N.filter(x => !(x.role === 'lead' || x.role === 'line'));
    // half steps and flat ninths that last: a tune note against the band
    const seen = new Set();
    tune.forEach(a => rest.forEach(b => {
      const end = x => Math.min(x.beat + x.len, (x.b + 1) * r.meter), o = Math.min(end(a), end(b)) - Math.max(a.beat, b.beat), d = Math.abs(a.m - b.m); if (o < .74 || (d !== 1 && d !== 13)) return;
      const c = r.chords[a.b][(a.beat % r.meter) >= 2 && r.chords[a.b][1] ? 1 : 0], both = c.pcs.includes(a.m % 12) && c.pcs.includes(b.m % 12); if (both && d === 13 && a.m > b.m) return; const k = a.b + '|' + a.m + '|' + b.m; if (seen.has(k)) return; seen.add(k);
      add('clash', `bar ${a.b + 1}: ${nm(a.m)} (${a.i}) with ${nm(b.m)} (${b.role} ${b.i}) over ${c.name}`);
    }));
    // inside the band
    const sus = rest.filter(x => x.len >= 1 && x.role !== 'bass'); const s2 = new Set();
    sus.forEach((a, i) => sus.slice(i + 1).forEach(b => { if (b.b !== a.b) return; const end = x => Math.min(x.beat + x.len, (x.b + 1) * r.meter), o = Math.min(end(a), end(b)) - Math.max(a.beat, b.beat), d = Math.abs(a.m - b.m); if (o < 1 || d !== 1) return; const k = a.b + '|' + a.m + '|' + b.m; if (s2.has(k)) return; s2.add(k); add('inner half step', `bar ${a.b + 1}: ${nm(a.m)} (${a.role} ${a.i}) ${nm(b.m)} (${b.role} ${b.i}) over ${r.chords[a.b][0].name}`); }));
    // mud: thirds and closer below C3
    const m3 = new Set(); rest.forEach((a, i) => rest.slice(i + 1, i + 40).forEach(b => { if (a.beat !== b.beat || a.m === b.m) return; const lo = Math.min(a.m, b.m), d = Math.abs(a.m - b.m); if (lo < 46 && d < 5 && !m3.has(a.b)) { m3.add(a.b); add('mud', `bar ${a.b + 1}: ${nm(lo)} + ${d}`); } }));
    // the same bass bar again and again
    const bars = {}; rest.filter(x => x.role === 'bass').forEach(x => { (bars[x.b] = bars[x.b] || []).push(x.m + '/' + (x.beat - x.b * r.meter)); }); const sig = Object.keys(bars).map(b => bars[b].join(' ')); let run = 1, mx = 1; for (let i = 1; i < sig.length; i++) { run = sig[i] === sig[i - 1] ? run + 1 : 1; mx = Math.max(mx, run); } if (mx > 2) add('bass repeats', mx + ' bars in a row');
    const ls = tune.map(x => x.m); if (ls.length && Math.max(...ls) > 100) add('very high', nm(Math.max(...ls)));
    res.push({ id, lv, notes: N.length, bad });
    if (!quiet) { const ks = Object.keys(bad); console.log(`${id} level ${lv}: ${N.length} notes, ${ks.length ? ks.map(k => `${k} ${bad[k].length}`).join(', ') : 'clean'}`); if (ids && ids.length) ks.forEach(k => bad[k].slice(0, 14).forEach(s => console.log('   ' + k + ' ' + s))); }
  }));
  return res;
};
if (require.main === module) module.exports(process.argv.slice(2));
