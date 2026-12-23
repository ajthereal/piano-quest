/* node tests/marks.cjs : the slurs, dynamics and tempo word of the Great Songs */
const assert = require('assert'), load = require('../tools/load.cjs');
const g = load(['config', 'music/theory', 'music/compose', 'music/glyphs', 'music/staff', 'learn/reading', 'learn/coach', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/studio-data', 'music/phrasebook', 'data/worlds', 'battle/rules', 'core/store', 'battle/engine']);
g.run('var DEV = false; var UI = { toast() {} };');
const [WORLDS, concertScript, Store, Staff] = g.run('[WORLDS, concertScript, Store, Staff]');
let seen = 0;
for (let read = 1; read <= 6; read++) for (const w of WORLDS) {
  g.run(`Store.d = Store.d || {}; Store.d.read = ${read}`);
  const sc = concertScript(w.id), at = w.id + ' read ' + read;
  assert.ok(['Gently', 'Moderately', 'Lively'].includes(sc.tempo), at + ' tempo');
  sc.parts.forEach(({ ph }, k) => {
    assert.ok(ph.slurs.length || w.id === 'arcade', at + ' part ' + k + ' has no slur');
    assert.ok(k || ph.dyn.length && ph.dyn[0].beat === 0, at + ' does not say how to start');
    ph.slurs.forEach(u => {
      const a = (u.hand === 'L' ? ph.lh : ph.rh).slice(u.from, u.to + 1);
      assert.ok(a.length > 1, at + ' slur of one note');
      a.forEach((n, i) => { assert.ok(!n.rest, at + ' slur over a rest'); if (i) assert.notStrictEqual(n.midi, a[i - 1].midi, at + ' slur over a repeated note'); });
    });
    ph.dyn.forEach(d => assert.ok(['p', 'mp', 'mf', 'f'].includes(d.mark) && d.beat >= 0 && d.beat < 16, at + ' dynamic'));
    ph.hair.forEach(h => assert.ok(h.from >= 0 && h.to <= 16 && h.to > h.from, at + ' hairpin'));
    const svg = Staff.render(Object.assign({ tempo: sc.tempo }, ph), { perRow: 2 }).svg;
    assert.ok(!/NaN|d="[^"]*undefined/.test(svg), at + ' drawing');
    assert.strictEqual((svg.match(/class="dyn /g) || []).length, ph.dyn.length, at + ' dynamics drawn');
    assert.ok((svg.match(/class="slur /g) || []).length >= ph.slurs.length, at + ' slurs drawn');
    seen += ph.slurs.length;
  });
}
console.log('ok  marks: ' + seen + ' slurs over 8 lands and 6 reading levels, none over a rest or a repeated note\n\n1 check passed');
