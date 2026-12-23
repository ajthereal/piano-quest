/* node tests/songbook.cjs : the Songbook says the hand and level the concert really has, and Back goes where it came from */
const assert = require('assert'), load = require('../tools/load.cjs');
const g = load(['config', 'music/theory', 'music/compose', 'music/glyphs', 'music/staff', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/studio-data', 'music/phrasebook', 'data/worlds', 'battle/rules', 'battle/engine', 'core/store', 'learn/reading', 'screens/songbook']);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
g.run(`var DEV = false; var UI = { screen: '' }; var Road = { handName: h => Composer.HANDS[h].name };`);

t('seven songs, six levels: the card names the level and hand of the sheet that is played', () => {
  const bad = JSON.parse(g.run(`JSON.stringify((() => { const bad = [];
    for (let read = 1; read <= 6; read++) { Store.d.read = read;
      Songbook.songs().forEach(w => {
        const said = Songbook.dials(w), ph = concertScript(w.id).parts[0].ph;
        const hands = (ph.rh.some(x => !x.rest) ? 'R' : '') + (ph.lh.some(x => !x.rest) ? 'L' : '');
        const two = /Both|together|turns/.test(said) || said.includes(Composer.HANDS.B.name) || said.includes(Composer.HANDS.A.name);
        if (said !== 'Level ' + ph.level + ' · ' + Composer.HANDS[ph.hand].name || two !== (ph.clef === 'grand') || !two && hands.length !== 1) bad.push([read, w.id, said, ph.clef]);
      }); }
    return bad; })())`));
  assert.deepStrictEqual(bad, []);
});
t('Back: to the title when opened from there, else to the lands', () => {
  const went = JSON.parse(g.run(`var went = []; var Title = { open: () => went.push('title') }, Worlds = { open: () => went.push('lands') };
    Songbook.from = 'title'; Songbook.back(); Songbook.from = 'map'; Songbook.back(); JSON.stringify(went)`));
  assert.deepStrictEqual(went, ['title', 'lands']);
});
console.log(`\n${n} checks passed`);
