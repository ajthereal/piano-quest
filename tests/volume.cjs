/* node tests/volume.cjs : the Music and Sounds sliders, and the beat that stays when the music is off */
const assert = require('assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const hats = [], g = vm.createContext({ Store: { d: {} }, Play: { active: true }, Band: { bar() {}, meter: 4, spb: .5, spec: b => ({ mode: b ? 'listen' : 'count' }), barA: b => b * 2 }, hats });
const load = f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/audio', f), 'utf8'), g);
load('audio.js'); load('volume.js'); const run = s => vm.runInContext(s, g);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
run('Snd.hat = t => hats.push(t); Snd.ctx = {}; Snd.musicVol = { gain: {} }; Snd.sfx = { gain: {} }; Snd.beatVol = { gain: {} };');

t('an old save without a value starts at 100', () => assert.equal(run("Snd.percent('musicVol')"), 100));
t('music at 0 is silent, and the beat never goes silent', () => {
  run('Store.d = { musicVol: 0, sfxVol: 0 }; Snd.applyVol()');
  assert.equal(run('Snd.musicVol.gain.value'), 0); assert.equal(run('Snd.sfx.gain.value'), 0); assert(run('Snd.beatVol.gain.value') > 0);
});
t('music at 0 gives one click per beat, but not on top of a count-in', () => {
  run('Band.bar(0)'); assert.equal(hats.length, 0); run('Band.bar(1)'); assert.deepEqual(hats, [2, 2.5, 3, 3.5]);
});
t('with music on there is no extra click', () => { hats.length = 0; run('Store.d.musicVol = 5; Band.bar(1)'); assert.equal(hats.length, 0); });
console.log(n + ' tests passed');
