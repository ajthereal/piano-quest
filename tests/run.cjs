/* node tests/run.cjs : checks the rules, old saves, the phrase writer and the Studio's note tools */
const assert = require('assert'), load = require('../tools/load.cjs');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const g = load(['config', 'music/theory', 'music/compose', 'music/glyphs', 'music/staff', 'learn/reading', 'learn/coach', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/studio-data', 'music/phrasebook', 'data/worlds', 'battle/rules', 'battle/engine', 'core/store', 'studio/notes']);
const J = s => JSON.parse(g.run(`JSON.stringify(${s})`));
g.run('var DEV = false; var UI = { toast() {} };');

t('nobody is known at the start, and saves of old versions are gone', () => {
  g.mem['pianoQuest.v1'] = '{}'; g.mem['pianoQuest.v1.old'] = '{}'; g.mem['pianoQuest.profiles'] = '[{}]'; g.mem['pianoQuest.studio'] = '{"v":1}';
  assert.equal(g.run('Profiles.list().length'), 0);
  const code = require('fs').readFileSync(require('path').join(__dirname, '../js/core/store.js'), 'utf8'), wipe = code.match(/\(\(\) => \{ try \{ Object\.keys\(localStorage\)[^\n]*/)[0];
  const box = { 'pianoQuest.v1': 1, 'pianoQuest.v1.old': 1, 'pianoQuest.profiles': 1, 'pianoQuest.who': 1, 'pianoQuest.device': 1, 'pianoQuest.studio': 1, 'pianoQuest.bards': 1, other: 1 };
  Object.defineProperty(box, 'removeItem', { value(k) { delete this[k]; }, enumerable: false }); new Function('localStorage', wipe)(box);
  assert.deepEqual(Object.keys(box).sort(), ['other', 'pianoQuest.bards', 'pianoQuest.studio']);
});
t('a bard keeps level, stars and place, and learns the magic of the battles won', () => {
  const id = g.run("Profiles.add('Mia', 'girl', 'reader').id");
  g.mem['pianoQuest.bard.' + id] = JSON.stringify({ v: 2, level: 4, xp: 30, name: 'Mia', seenIntro: true, at: { w: 'meadow', n: 8 }, worlds: { meadow: { beaten: { m1: true, m2: true, m3: true, w3: true }, stars: { m1: 3 } } } });
  g.run(`Store.load('${id}')`);
  assert.equal(g.run('Store.d.level'), 4); assert.equal(g.run('Store.d.worlds.meadow.stars.m1'), 3); assert.equal(g.run('Store.d.challenge'), 'normal');
  assert.deepEqual(J('Prog.newMagic()'), ['heal', 'shield']);
});
t('bards are added and removed one by one', () => {
  const id = g.run("Profiles.add('Tom', 'boy', 'new').id + ''"), n = g.run('Profiles.list().length'); g.run(`Store.load('${id}'); Store.save()`);
  assert.equal(g.run('Store.d.name'), 'Tom'); assert.equal(g.run('Store.d.names'), 'auto');
  g.run(`Profiles.remove('${id}')`); assert.equal(g.run('Profiles.list().length'), n - 1); assert.ok(!g.mem['pianoQuest.bard.' + id]);
});
t('magic needs its share of right notes', () => {
  assert.equal(g.run("Rules.need(5,'normal')"), 3); assert.equal(g.run("Rules.need(6,'gentle')"), 3);
  assert.equal(g.run("Rules.works({n:5,hits:3},'normal')"), true); assert.equal(g.run("Rules.works({n:5,hits:2.5},'normal')"), false);
});
t('every magic is taught by a battle that exists', () => assert.deepEqual(J("Object.keys(MAGIC).filter(id => MAGIC[id].open && !worldById(MAGIC[id].open[0]).nodes.some(n => n.id === MAGIC[id].open[1]))"), []));
t('phrases: every land and battle writes a full, playable phrase, also when magic rewrites it', () => {
  const bad = J(`(() => { const bad = []; WORLDS.forEach(w => w.nodes.forEach(n => { const song = BAND_SONGS[n.boss ? w.songs.boss : w.songs.battle], key = Composer.TIER[n.tier].keys.find(k => (KEYS[k].mode === 'minor') === (song.mode === 'minor')) || 'C';
    const j = new Judge(90), p = new Plan({ stage: n.stage, tier: n.tier, bars: n.bars, density: n.density, style: w.style, favour: [64, 65] }, song, key, j, b => b * 600); p.ensure(20);
    const last = p.phrases[p.phrases.length - 1], clef = last.ph.clef; p.recast(last, { soft: 0.12 });
    p.phrases.forEach(r => { const all = r.ph.rh.length ? r.ph.rh : r.ph.lh, len = all.reduce((a, x) => a + x.dur, 0); if (Math.abs(len - n.bars * (song.meter || 4)) > 1e-6 || r.evs.length !== r.ph.events.length || r.ph.clef !== clef) bad.push(n.id); });
    if (j.ev.length !== p.phrases.reduce((a, r) => a + r.evs.length, 0) || j.ev.some((e, i) => i && e.t < j.ev[i - 1].t)) bad.push(n.id + ' judge');
  })); return bad; })()`); assert.deepEqual(bad, []);
});
t('tricky notes really come up more often', () => {
  g.run('Composer.setRandom((() => { let s = 7; return () => (s = (s * 48271) % 2147483647) / 2147483647; })())');
  const c = f => g.run(`(() => { let k = 0; for (let i = 0; i < 600; i++) Composer.compose({ tier: 2, key: 'C', bars: 2, chords: ['I', 'V I'], density: 0.5${f} }).rh.forEach(n => { if (n.midi === 71) k++; }); return k; })()`);
  const a = c(''), b = c(', favour: [71]'); assert.ok(b > a * 1.2, `${a} -> ${b}`); g.run('Composer.setRandom(Math.random)');
});
t('the Studio\'s taste really changes the writing', () => {
  const leaps = x => g.run(`(() => { let k = 0, m = 0; for (let i = 0; i < 80; i++) { const r = Composer.compose({ tier: 3, key: 'C', bars: 2, chords: ['I', 'V I'], density: 0.5, taste: ${x} }).rh.filter(n => !n.rest); for (let j = 1; j < r.length; j++) { m++; if (Math.abs(r[j].d - r[j-1].d) > 2) k++; } } return k / m; })()`);
  const a = leaps('null'), b = leaps('{ smooth: 1 }'); assert.ok(b < a * 0.7, `${a.toFixed(3)} -> ${b.toFixed(3)}`);
});
t('a saved phrase comes back the same, in every tier', () => {
  const bad = J(`(() => { const bad = []; for (let tier = 1; tier <= 6; tier++) Composer.TIER[tier].keys.forEach(key => { for (let i = 0; i < 6; i++) { const m = KEYS[key].mode === 'minor', ph = Composer.compose({ tier, key, bars: 2, chords: m ? ['i', 'V i'] : ['I', 'V I'], density: 0.5 }), b = Phrasebook.build(Phrasebook.store(ph), key);
    const f = p => p && p.rh.concat(p.lh).map(n => n.rest ? 'r' + n.dur : n.midi + '/' + n.dur).join(' '); if (f(ph) !== f(b)) bad.push(key + tier + ' ' + f(ph) + ' | ' + f(b)); } }); return bad; })()`); assert.deepEqual(bad, []);
});
t('playing in: loose timing lands on the beat, bars stay full', () => {
  const s = g.run(`(() => { const raw = [[60, 0.05], [62, 0.93], [64, 2.1], [67, 4.02], [65, 5.4], [64, 6.02]].map(x => ({ midi: x[0], beat: x[1] })); return SNotes.write(SNotes.fill(SNotes.quantise(raw, 8, 0.5).map(n => Object.assign({ beat: n.beat }, SNotes.toStep(n.midi, 'C', 28))), 8)); })()`);
  assert.equal(s, '0/1 1/1 2/2 4/1.5 3/0.5 2/2');
});
t('new bars go into a song without moving the others', () => {
  const s = g.run("SNotes.splice('0/1 1/1 2/2 4/4 5/2 6/2', 3, 1, 1, [{ beat: 0, s: 7, shift: 0 }, { beat: 2, s: 6, shift: 1 }])"); assert.equal(s, '0/1 1/1 2/2 7/2 #6/2 5/2 6/2');
});
t('chord names and suggestions make sense', () => {
  assert.equal(g.run("SNotes.chordName('V7','C')"), 'G7'); assert.equal(g.run("SNotes.chordName('bVII','C')"), 'B♭'); assert.equal(g.run("SNotes.chordName('V','Am')"), 'E'); assert.equal(g.run("SNotes.chordName('vi','C')"), 'Am');
  assert.deepEqual(J("[['V/7','C'],['iiø7','C'],['V7sus4','C'],['i/7','Am'],['Imaj9','C'],['iv/b6','C']].map(x => SNotes.chordName(x[0], x[1]))"), ['G/B', 'Dm7♭5', 'G7sus4', 'Am/G', 'Cmaj9', 'Fm/A♭']);
  assert.deepEqual(J("Object.values(BAND_SONGS).reduce((a, s) => a.concat(...(s.form || []).map(sec => sec.chords)), []).filter(c => { try { c.split(' ').forEach(x => SNotes.chordName(x, 'C')); return false; } catch (e) { return true; } })"), []);
  assert.deepEqual(J("SNotes.suggest(SNotes.fill([{beat:0,s:0,shift:0},{beat:1,s:2,shift:0},{beat:2,s:4,shift:0},{beat:4,s:4,shift:0},{beat:5,s:6,shift:0},{beat:6,s:1,shift:0},{beat:8,s:0,shift:0}], 12), 3, 'C')"), ['I', 'V', 'I']);
});
t('songs changed in the Studio reach the band, and turning them off restores the original', () => {
  g.run("var L = Phrasebook.empty(); L.songs.meadow_battle = { kit: 'rock' }; Phrasebook.save(L)"); assert.equal(g.run('BAND_SONGS.meadow_battle.kit'), 'rock');
  g.run('L.use = false; Phrasebook.save(L)'); assert.equal(g.run('BAND_SONGS.meadow_battle.kit'), 'classical');
});
t('fair bosses: with magic, 70% right notes wins most first tries; no magic is hard', () => {
  const S = require('../tools/sim.cjs');
  S.WORLDS.forEach((w, wi) => { const i = 9, L = S.Rules.levelAt(S.WORLDS, wi, i), npp = S.npp(w, w.nodes[i]), r = a => S.sim(w, i, L, a, { npp, runs: 300, magic: true }).win; assert.ok(r(0.7) > 0.7, w.id + ' at 70%: ' + r(0.7)); assert.ok(r(0.4) < 0.4, w.id + ' is too easy'); });
});
t('starting in Neon Alley only unlocks; a save without it is as before', () => {
  g.run("var p = Profiles.add('Ben', 'boy', 'new'); Store.load(p.id)");
  assert.equal(g.run("Prog.worldOpen(WORLDS[1])"), false); assert.deepEqual(J('Prog.newMagic()'), []);
  g.run("Store.d.from = 'neon'");
  assert.deepEqual(J('WORLDS.map(w => Prog.worldOpen(w))'), [true, true, true, false, false, false, false, false]);
  assert.equal(g.run("Prog.nodeOpen(worldById('neon'), 1)"), false); assert.equal(g.run("Prog.road()[0].id"), 'neon');
  assert.deepEqual(J('Prog.newMagic()'), ['heal', 'shield', 'steady', 'breeze']);
  assert.equal(g.run('Store.d.xp + Prog.stars(WORLDS[0]) + Prog.stars(WORLDS[1])'), 0); assert.equal(g.run('Store.d.level'), 1);
  g.run('Store.resetProgress()'); assert.equal(g.run('Prog.start()'), 0);
  g.run('Profiles.remove(p.id)');
});
console.log(`\n${n} checks passed`);
