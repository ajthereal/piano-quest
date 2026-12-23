/* node tests/keys.cjs : the range of the on-screen keys only ever grows in a fight */
const assert = require('assert'), load = require('../tools/load.cjs');
const g = load(['config', 'music/theory', 'music/compose']);
g.run("var location = { search: '' }; var document = { addEventListener() {}, querySelector: () => null }; var Mic = {}; var setInterval = () => 0;");
g.run(require('fs').readFileSync(__dirname + '/../js/core/ui.js', 'utf8'));
const Keys = g.run('Keys');
const notes = [[60, 62], [72, 76], [55, 57], [64, 65]];
for (const level of [1, 2, 3, 5]) for (const hands of [['R'], ['L'], ['L', 'R']]) for (const fit of [10, 19]) {
  const mem = {}; let last = null;
  notes.forEach(n => {
    const segs = Keys.ranges({ hands, level, key: 'C', position: level <= 2, midis: { L: [n[0] - 12], R: n } }, fit, mem);
    segs.forEach((s, i) => { if (last) assert.ok(s[0] <= last[i][0] && s[1] >= last[i][1], `level ${level} ${hands} shrank or moved`); });
    const need = Keys.span(n); assert.ok(segs[hands.length - 1][0] <= (hands[hands.length - 1] === 'R' ? need[0] : 99), 'a note is left out');
    last = segs;
  });
  const again = Keys.ranges({ hands, level, key: 'C', position: level <= 2, midis: { L: [], R: [] } }, fit, mem);
  assert.deepStrictEqual(again, last, 'an empty sheet changes the keys');
}
console.log('keys: ok');
