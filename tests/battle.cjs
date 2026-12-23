/* node tests/battle.cjs : the form of every battle, the judge and the concert plan. Seeded, so it never flickers */
const assert = require('assert'), fs = require('fs'), path = require('path'), load = require('../tools/load.cjs');
const has = f => fs.existsSync(path.join(__dirname, '..', 'js', f + '.js'));
const g = load(['config', 'music/theory', 'music/compose', 'music/glyphs', 'music/staff', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/studio-data', 'music/phrasebook', 'data/worlds', 'battle/rules', 'battle/engine', 'core/store']
  .concat(['learn/reading', 'learn/coach'].filter(has)));
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const J = s => JSON.parse(g.run(`JSON.stringify(${s})`));
g.run(`var DEV = false; var UI = { toast() {} }; var seed = 11; Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647; if (Composer.setRandom) Composer.setRandom(Math.random);
var PERF = b => b * 600;
function plan(w, node, extra) {
  const song = BAND_SONGS[node.song || w.songs[node.boss ? 'boss' : 'battle']], d = Object.assign({}, node, Reading.of(node), { style: w.style }, extra);
  d.meter = song.meter || 4;
  const key = Composer.keysFor(d.level, song.mode === 'minor' ? 'minor' : 'major')[0], j = new Judge(node.bpm), p = new Plan(d, song, key, j, PERF);
  return { p, j, song, d, key };
}`);

t('80 battles, every stage: the form runs on, phrases sit on it, the band has the same chords', () => {
  const bad = J(`(() => { const bad = []; let battles = 0;
    WORLDS.forEach(w => w.nodes.forEach(node => { battles++;
      [1, 2, 3, 4, 5].forEach(stage => {
        const P = stage === 1 ? Math.min(2, node.bars) : node.bars, { p, j, song, d } = plan(w, node, { stage, bars: P }), m = song.meter || 4, say = x => bad.push(node.id + ' stage ' + stage + ': ' + x);
        p.ensure(70);
        const L = p.formLen(), at = f => song.form.slice(0, f.sec).reduce((a, s) => a + s.chords.length, 0) + f.bar;
        let prev = null;
        p.bars.forEach((b, i) => {
          if (b.bar !== i || b.meter !== m) say('bar or meter at ' + i);
          if (!b.outside) { if (prev !== null && at(b.form) !== (prev + 1) % L) say('form skips at bar ' + i); prev = at(b.form); }
          if (b.answerStart && ![1, 2].includes(b.attack)) say('attack');
        });
        const intro = node.boss ? 4 : 2;
        if (at(p.bars[intro].form) !== 0) say('the intro does not lead to bar 1');
        let endOfLast = -1;
        p.phrases.forEach(rec => {
          const b0 = rec.start / m, show = rec.show / m, first = b0 !== endOfLast;
          if (first && at(p.bars[b0].form) % (P === 1 && (stage === 2 || stage === 3) ? 2 : 4) !== 0) say('phrase starts at form bar ' + at(p.bars[b0].form));
          endOfLast = b0 + P;
          for (let i = 0; i < P; i++) {
            const b = p.bars[b0 + i];
            if (b.mode !== 'listen' || b.chordSyms !== rec.chords[i] || b.phrase !== rec) say('listen bar ' + (b0 + i));
          }
          if (rec.ph.chords && String(rec.ph.chords) !== String(rec.chords)) say('phrase chords ' + rec.ph.chords + ' / ' + rec.chords);
          rec.chords.forEach(c => barChords(c, p.key));
          const line = rec.ph.rh.length ? rec.ph.rh : rec.ph.lh, len = line.reduce((a, x) => a + x.dur, 0);
          if (Math.abs(len - P * m) > 1e-6) say('phrase length ' + len);
          const lead = b0 - show, want = stage === 1 ? 2 : stage === 2 ? 1 : stage === 3 ? (P === 1 ? 1 : 2) : stage === 4 ? 1 : 2;
          if (lead !== Math.min(want, b0)) say('shown ' + lead + ' bars early, wanted ' + want);
          if (stage <= 2 && first && !p.bars[b0 - 1].countIn) say('no count-in');
        });
        if (p.phrases.length < 3) say('few phrases');
        if (j.ev.some((e, i) => i && e.t <= j.ev[i - 1].t)) say('note times do not increase');
      });
    })); if (battles !== 80) bad.push('battles ' + battles); return bad.slice(0, 12); })()`);
  assert.deepEqual(bad, []);
});
t('chords too colourful to read over are made plain', () => {
  assert.equal(g.run("['bVI', 'bVImaj7', 'iv', 'bVII', 'bII', 'II7', 'VI7', 'iv/1', 'ii7 bVII7'].map(c => readable(c, 'major')).join(',')"), 'vi,vi,IV,V,ii,ii,vi,IV/1,ii7 V');
  assert.equal(g.run("readable('bII', 'minor')"), 'iv');
});
t('rewriting a phrase keeps the others, and the gentle help never changes hand', () => {
  g.run(`var R = plan(WORLDS[1], WORLDS[1].nodes[4]); R.p.ensure(20); var rec = R.p.phrases[1], was = R.j.ev.length, hand = rec.ph.hand, clef = rec.ph.clef; R.p.drop = 2; R.p.recast(rec, { soft: 0.2 });`);
  assert.equal(g.run('rec.ph.clef === clef'), true);
  assert.equal(g.run('R.j.ev.every((e, i) => !i || e.t > R.j.ev[i - 1].t)'), true);
  assert.equal(g.run('R.j.ev.length === R.p.phrases.reduce((a, r) => a + r.evs.length, 0)'), true);
});

/* ---- the judge ---- */
g.run(`function ph(events) { const rh = [], lh = []; return { ph: { rh, lh, events: events.map(([beat, midis]) => ({ beat, midis, refs: midis.map((m, i) => { const a = i ? lh : rh; a.push({ midi: m, beat }); return (i ? 'L' : 'R') + (a.length - 1); }) })) } }; }
function judge(events, rhythm) { const j = new Judge(100, 0.62, rhythm); j.add(ph(events).ph, 0, PERF); return j; }`);
t('exact octave on keys and cable; the mic is only believed when it is sure', () => {
  const grade = (src, info, midi) => g.run(`(() => { const j = judge([[0, [60]]]); j.input(${midi}, 0, '${src}', ${info}); return j.ev[0].grade; })()`);
  assert.equal(grade('tap', 'null', 60), 'perfect'); assert.equal(grade('tap', 'null', 72), 'octave'); assert.equal(grade('midi', 'null', 48), 'octave');
  assert.equal(grade('mic', "{ why: 'attack', clarity: 0.97 }", 72), 'octave');
  assert.equal(grade('mic', "{ why: 'attack', clarity: 0.9 }", 72), 'perfect');
  assert.equal(grade('mic', "{ why: 'target', clarity: 0.99 }", 72), 'perfect');
  assert.equal(grade('mic', 'undefined', 72), 'perfect');
  assert.equal(g.run("(() => { const j = judge([[0, [60]]]); j.input(48, 0, 'midi'); return j.ev[0].oct; })()"), -1);
});
t('two hands: a wrong key is remembered, one hand is half and says which is missing', () => {
  const e = J("(() => { const j = judge([[0, [72, 48]]]); j.input(72, 0, 'midi'); j.input(50, 10, 'midi'); j.tick(2000); const e = j.ev[0]; return { g: e.grade, missing: e.missing, heard: e.heard }; })()");
  assert.deepEqual(e, { g: 'half', missing: 'left', heard: 50 });
});
t('a ringing note is no mistake, a missed note never blocks the next, stats count early and late', () => {
  assert.equal(g.run("(() => { const j = judge([[0, [60]], [1, [62]]]); j.input(60, 0, 'mic'); j.input(60, 500, 'mic'); return String(j.ev[1].grade); })()"), 'null');
  assert.deepEqual(J("(() => { const j = judge([[0, [60]], [1, [62]], [2, [64]]]); j.input(62, 750, 'tap'); j.input(64, 1100, 'tap'); j.tick(9000); const s = j.stats(); return [j.ev.map(e => e.grade), s.early, s.late, s.octave, j.ev[1].dt, j.ev[2].dt]; })()"), [['miss', 'good', 'good'], 1, 1, 0, 150, -100]);
});
t('waiting practice needs the right key; rhythm practice takes any key', () => {
  assert.deepEqual(J("(() => { const j = judge([[0, [60]], [1, [62]]]); j.step(65, 0, 'tap'); j.step(72, 1, 'tap'); const a = j.ev[0].grade; j.step(60, 9000, 'tap'); j.step(62, 99000, 'midi'); return [a, j.ev.map(e => e.grade), j.stats().hits]; })()"), [null, ['good', 'perfect'], 2]);
  assert.deepEqual(J("(() => { const j = judge([[0, [60]], [1, [62]]], true); j.input(30, 10, 'tap'); j.input(99, 640, 'midi'); return j.ev.map(e => e.grade); })()"), ['perfect', 'perfect']);
});
t('half and octave do half damage, and the XP of old battles is the same', () => {
  assert.equal(g.run("Rules.noteHit(5, 'half', 1, 1) === Rules.noteHit(5, 'octave', 1, 1) && Rules.noteHit(5, 'octave', 1, 1) === Math.round(Rules.heroAtk(5) / 2)"), true);
  assert.equal(g.run("Rules.xpFor({ tier: 3 }, 1, true) === Rules.xpFor({ rank: 3, level: 2 }, 1, true)"), true);
});

t('the concert of every land, at every reading level: the whole Great Song as sheet music', () => {
  const bad = J(`(() => { const bad = [], was = Store.d.read; for (let read = 1; read <= 6; read++) { Store.d.read = read; WORLDS.forEach(w => {
    const sc = concertScript(w.id), j = new Judge(sc.bpm), p = new Plan({ script: sc, stage: 1 }, sc.song, sc.key, j, PERF), say = x => bad.push(w.id + ' read ' + read + ': ' + x);
    p.ensure(99);
    if (p.phrases.length !== 2 || p.phrases.some(r => r.show !== 0 || r.ph.bars !== 4)) say('parts');
    p.phrases.forEach(r => { const b0 = r.start / 4; r.chords.forEach((c, i) => { if (p.bars[b0 + i].chordSyms !== c || p.bars[b0 + i].mode !== 'listen' || c !== P8_END[r.idx * 4 + i]) say('chords'); });
      [r.ph.rh, r.ph.lh].forEach(a => { if (!a.length) return; for (let b = 0; b < 4; b++) { const len = a.filter(x => x.bar === b).reduce((s, x) => s + x.dur, 0); if (Math.abs(len - 4) > 1e-6) say('bar ' + b + ' holds ' + len + ' beats'); } });
      r.ph.rh.concat(r.ph.lh).filter(x => !x.rest).forEach(x => { if (x.midi < 36 || x.midi > 86) say('note ' + x.midi); }); });
    if (p.endBar - p.repriseBar !== 8 || p.bars.slice(p.repriseBar).some(b => b.mode !== 'band') || p.spec(p.endBar)) say('reprise');
    if (j.ev.some((e, i) => i && e.t <= j.ev[i - 1].t)) say('note times');
    if (read === 1 && w.id === 'meadow' && (sc.key !== 'C' || sc.parts[0].ph.clef !== 'treble')) say('the first concert is not in C for the right hand');
  }); } Store.d.read = was; return bad.slice(0, 12); })()`);
  assert.deepEqual(bad, []);
});
console.log(`\n${n} checks passed`);
