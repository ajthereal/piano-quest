/* node tests/reading.cjs : the reading ladder, the phrase writer, the coach and old saves. Seeded, so it never flickers */
const assert = require('assert'), load = require('../tools/load.cjs');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
const g = load(['config', 'music/theory', 'music/compose', 'music/glyphs', 'music/staff', 'learn/reading', 'learn/coach', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/studio-data', 'music/phrasebook', 'data/worlds', 'battle/rules', 'core/store']);
const [C, KEYS, mod, Reading, Coach, Skill, Store, WORLDS, Phrasebook, keyAlter] = g.run('[Composer, KEYS, mod, Reading, Coach, Skill, Store, WORLDS, Phrasebook, keyAlter]');
g.run('var DEV = false; var UI = { toast() {} };');
let seed = 7; const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647; C.setRandom(rand);
const pick = a => a[Math.floor(rand() * a.length)], eq = (a, b) => Math.abs(a - b) < 1e-6;
const PROG = { major: ['I', 'V7', 'vi', 'IV', 'ii V', 'I', 'V I'], minor: ['i', 'iv', 'V', 'VI', 'iv V', 'i', 'V i'] };
const make = o => {
  const mode = o.mode || (rand() < 0.25 ? 'minor' : 'major'), keys = C.keysFor(o.level, mode), key = o.key || pick(keys), m = KEYS[key].mode;
  const chords = o.chords || Array.from({ length: o.bars }, (_, i) => i === o.bars - 1 ? (m === 'minor' ? 'i' : 'I') : pick(PROG[m]));
  return C.compose(Object.assign({ density: rand() }, o, { key, chords }));
};
const all = [];
for (let level = 1; level <= 6; level++) for (const hand of 'RLAB') for (const meter of [4, 3]) for (const bars of [1, 2, 4])
  for (let i = 0; i < 16; i++) all.push(make({ level, hand, meter, bars, style: pick(['classical', 'classical', 'pentatonic', 'jazz', 'latin', 'rock', 'baroque', 'chip']) }));
const at = ph => `${ph.level}${ph.hand} ${ph.meter}/4 ${ph.bars} bar ${ph.key} ${ph.style} | ${ph.sig}`;
const sounding = a => a.filter(x => !x.rest);
/* the tune as the player hears it: in 'A' it moves between the hands */
const tunes = ph => ph.hand === 'A' ? [sounding(ph.rh.concat(ph.lh)).sort((a, b) => a.beat - b.beat)] : [sounding(ph.hand === 'L' ? ph.lh : ph.rh)];
const count = (name, list) => assert.equal(list.length, 0, `${name}: ${list.length}\n` + list.slice(0, 4).join('\n'));

t(`${all.length} phrases: every bar is full in every hand that is written`, () => {
  const bad = [];
  all.forEach(ph => {
    const hands = ph.hand === 'R' ? [ph.rh] : ph.hand === 'L' ? [ph.lh] : [ph.rh, ph.lh];
    hands.forEach(a => { for (let b = 0; b < ph.bars; b++) { let t0 = b * ph.meter; a.filter(x => x.bar === b).sort((x, y) => x.beat - y.beat).forEach(x => { if (!eq(x.beat, t0)) t0 = 1e9; t0 += x.dur; }); if (!eq(t0, (b + 1) * ph.meter)) bad.push(at(ph)); } });
    assert.ok(ph.events.length >= 1 && ph.beats === ph.bars * ph.meter);
  });
  count('holes or overlaps', bad);
});
t('notes stay in the range of their level and hand', () => {
  const bad = [];
  all.forEach(ph => [['R', ph.rh], ['L', ph.lh]].forEach(([h, a]) => sounding(a).forEach(x => {
    let [lo, hi] = C.rangeOf(ph.level, h, ph.key);
    if (ph.hand === 'B' && h === 'L') { hi = Math.max(hi, 28); lo -= 1; }
    if (ph.hand === 'A' && h === 'L' && ph.level > 2) hi += 1;
    if (x.d < lo || x.d > hi || Math.abs(x.alter) > 1) bad.push(h + x.d + ' ' + at(ph));
  })));
  count('out of range', bad);
});
t('only rhythms the level has taught', () => {
  const bad = [];
  all.forEach(ph => {
    let lv = ph.level; if (ph.hand === 'B') lv = Math.max(1, lv - 1);
    tunes(ph).forEach(line => { for (let b = 0; b < ph.bars; b++) {
      const mine = line.filter(x => x.bar === b); if (!mine.length) continue;
      const fits = C.CELLS[ph.meter].some(c => (c.lv <= lv || ph.hand === 'B' && ph.level === 5 && c.lv <= 5 || ph.style === 'jazz' && c.jazz && ph.level >= 3) &&
        mine.every(x => c.toks.some((tk, i) => !tk.rest && eq(c.starts[i], x.beat - b * ph.meter) && eq(tk.dur, x.dur))) && (ph.hand === 'A' || mine.length === c.n));
      if (!fits) bad.push('bar ' + b + ' ' + at(ph));
    } });
    if (ph.hand === 'B') sounding(ph.lh).forEach(x => { const least = ph.level <= 3 ? 1 : 0.5; if (x.dur < least || ph.level <= 2 && x.dur < 1) bad.push('left ' + at(ph)); });
  });
  count('rhythm not taught yet', bad);
});
t('no forbidden patterns: see-saws, F then F sharp, stuck long notes, ugly intervals, weak endings', () => {
  const bad = [];
  all.forEach(ph => tunes(ph).forEach(s => {
    const no = why => bad.push(why + ' ' + at(ph));
    let wide = 0;
    s.forEach((x, i) => {
      const p = s[i - 1]; if (!p) return;
      const hop = ph.hand === 'A' && x.hand !== p.hand, d = Math.abs(x.d - p.d), semi = Math.abs(x.midi - p.midi);
      if (i > 2 && s[i - 2].d === x.d && s[i - 3].d === p.d && d && !hop) no('see-saw');
      if (d === 0 && semi) no('chromatic twin');
      if (d === 0 && x.dur >= 2 && p.dur >= 2 && !hop) no('two long notes');
      if (!hop && (semi === 6 && d > 0 || d === 1 && semi === 3)) no('tritone or augmented second');
      if (!hop && d > 2) wide++;
      if (!hop && d > C.LEVELS[ph.level].leap + 1) no('leap too big');
    });
    if (ph.level === 1 && wide > 1) no('two big jumps at level 1');
    const last = s[s.length - 1];
    if (ph.hand !== 'B' && last.dur < 1) no('ends on a short note');
    if (KEYS[ph.key].mode === 'minor' && ph.hand !== 'B') s.forEach((x, i) => {
      if (mod(x.d, 7) === mod(KEYS[ph.key].l + 6, 7) && x.alter > keyAlter(ph.key)[mod(x.d, 7)]) { const nx = s[i + 1]; if (nx && !(mod(nx.d, 7) === KEYS[ph.key].l)) no('raised 7th does not rise to the tonic'); }
    });
  }));
  count('forbidden', bad);
});
t('hands together: never crossed, no parallel fifths or octaves on neighbouring strong beats', () => {
  const bad = [];
  all.filter(p => p.hand === 'B').forEach(ph => {
    const R = sounding(ph.rh), L = sounding(ph.lh);
    R.forEach(r => L.forEach(l => { if (l.beat < r.beat + r.dur - 1e-6 && l.beat + l.dur > r.beat + 1e-6 && l.midi >= r.midi) bad.push('crossed ' + at(ph)); }));
    const strong = R.filter(r => eq(r.beat % ph.meter, 0) || ph.meter === 4 && eq(r.beat % 4, 2)).map(r => [r, L.find(l => l.beat <= r.beat + 1e-6 && l.beat + l.dur > r.beat + 1e-6)]).filter(x => x[1]);
    strong.forEach(([r, l], i) => {
      const p = strong[i - 1]; if (!p || r.beat - p[0].beat > ph.meter - 1) return;
      const a = mod(p[0].midi - p[1].midi, 12), b = mod(r.midi - l.midi, 12);
      if (a === b && (a === 0 || a === 7) && l.midi !== p[1].midi && Math.sign(r.midi - p[0].midi) === Math.sign(l.midi - p[1].midi)) bad.push('parallel ' + at(ph));
    });
  });
  count('voice leading', bad);
});
t('broken chords never hammer one note', () => {
  const bad = [];
  all.filter(p => p.hand === 'B').forEach(ph => { const L = sounding(ph.lh); L.forEach((x, i) => { if (i && x.dur < 1 && L[i - 1].dur < 1 && x.midi === L[i - 1].midi) bad.push(at(ph)); }); });
  count('repeated eighths', bad);
});
t('hands take turns: both hands play, and the resting hand shows rests', () => {
  const bad = [];
  all.filter(p => p.hand === 'A').forEach(ph => {
    if (!(ph.bars === 1 && ph.meter === 3 && ph.level < 2) && !(sounding(ph.rh).length && sounding(ph.lh).length)) bad.push(at(ph));
    sounding(ph.rh).forEach(r => sounding(ph.lh).forEach(l => { if (eq(r.beat, l.beat)) bad.push('together ' + at(ph)); }));
  });
  count('turns', bad);
});
t('variety: 90+ different one-bar beginner phrases, two-bar ones almost never repeat', () => {
  const set = bars => { const s = new Set(); for (let i = 0; i < 300; i++) s.add(C.compose({ level: 1, hand: 'R', key: 'C', bars, chords: bars > 1 ? ['I', 'V I'] : ['I'], density: 0.5 }).sig); return s.size; };
  const one = set(1), two = set(2); assert.ok(one >= 90, 'one bar: ' + one); assert.ok(two >= 290, 'two bars: ' + two);
});
t('avoid and sig: a listed phrase does not come back', () => {
  const avoid = [];
  for (let i = 0; i < 60; i++) { const ph = make({ level: 1, hand: 'R', key: 'C', mode: 'major', bars: 1, chords: ['I'], avoid }); assert.ok(avoid.indexOf(ph.sig) < 0, 'repeated ' + ph.sig); assert.equal(ph.sig, C.sigOf(ph)); avoid.push(ph.sig); }
});
t('a two-bar phrase takes under 25 ms', () => {
  const t0 = Date.now(); for (let i = 0; i < 120; i++) make({ level: 1 + i % 6, hand: 'RLAB'[i % 4], bars: 2 });
  assert.ok((Date.now() - t0) / 120 < 25, (Date.now() - t0) / 120 + ' ms');
});
t('all 80 battles have dials and honest news', () => {
  g.run("Store.load('jayden')");
  let seen = 0; const said = new Set();
  WORLDS.forEach(w => w.nodes.forEach((node, i) => {
    seen++; const d = Reading.of(node), news = Reading.news(w, i);
    assert.ok(d.level >= 1 && d.level <= 6 && C.HANDS[d.hand] && [3, 4].includes(d.meter) && node.rank >= 1, node.id);
    assert.equal(typeof news, 'string'); if (i === 0) assert.ok(news, w.id + ' has no news');
    if (news) { assert.ok(!said.has(news) || /^New land/.test(news), 'said twice: ' + news); said.add(news); }
    assert.ok(Reading.chips(d, 'C').length >= 2 && Reading.title(d).startsWith('Level '));
  }));
  assert.equal(seen, 80);
  g.run('Store.d.read = 3'); const d = Reading.of(WORLDS[0].nodes[5]); assert.equal(d.level, 3); assert.equal(d.hand, 'B'); g.run('Store.d.read = 1');
});
t('the coach says one true, useful sentence', () => {
  const note = (d, beat, dur) => ({ d, alter: 0, midi: g.run(`stepMidi(${d}, 0)`), beat, dur, bar: Math.floor(beat / 4) });
  const rh = [note(30, 0, 1), note(32, 1, 1), note(31, 2, 2)], ph = { key: 'C', clef: 'treble', hand: 'R', level: 1, bars: 1, meter: 4, rh, lh: [] };
  const rec = evs => ({ ph, evs: evs.map(([grade, heard, dt], i) => ({ grade, heard, dt: dt || 0, refs: ['R' + i], got: grade === 'perfect' ? [rh[i].midi % 12] : [] })) });
  const look = Coach.look(ph); assert.equal(look.start, 'Start on E with finger 3'); assert.match(look.key, /no sharps or flats/);
  assert.match(Coach.after(rec([['wrong', 65], ['perfect'], ['perfect']])), /You played F where E was written: E is the bottom line/);
  const good = rec([['perfect'], ['perfect'], ['perfect']]), a = Coach.after(good), b = Coach.after(good);
  assert.ok(a && b && a !== b, a + ' / ' + b);
  assert.match(Coach.after(rec([['perfect', null, -120], ['perfect', null, -130], ['perfect', null, -110]])), /early/);
  for (let i = 0; i < 40; i++) { const p = make({ level: 1 + i % 6, hand: 'RLAB'[i % 4], bars: 2, meter: i % 3 ? 4 : 3 }), l = Coach.look(p); assert.ok(l.start && l.key && l.move, at(p)); assert.ok(Coach.after({ ph: p, evs: p.events.map(e => ({ grade: rand() < 0.7 ? 'perfect' : 'wrong', heard: e.midis[0] + 2, refs: e.refs, dt: 0 })) })); }
});
t('the progress page tells the truth', () => {
  g.run("Store.load('jayden'); Store.resetProgress(); Store.d.read = 1; Store.d.names = 'auto'");
  assert.equal(Skill.summary().next.length, 0, 'nothing to say before 30 notes');
  // every note is counted once, and a note whose letter was printed never becomes "knows by sight"
  g.run(`var one = (m, g, names) => Skill.judged({ midis: [m] }, g, names); for (let i = 0; i < 20; i++) one(60, 'perfect', true); for (let i = 0; i < 20; i++) one(62, i % 10 ? 'perfect' : 'miss', false); for (let i = 0; i < 12; i++) one(64, i % 2 ? 'good' : 'wrong', false)`);
  assert.deepEqual(JSON.parse(g.run('JSON.stringify(Store.d.days[Skill.day()])')), [0, 52, 20 + 18 + 6]);
  const L = JSON.parse(g.run('JSON.stringify(Skill.list())')); assert.equal(L[0].read, null); assert.equal(L[0].acc, 1); assert.equal(L[1].read, 0.9); assert.equal(L[2].read, 0.5);
  const s = Skill.summary(); assert.ok(!s.strengths.some(x => /C4/.test(x)), 'C4 was only copied'); assert.ok(s.strengths.some(x => /D4/.test(x)));
  assert.equal(s.next[0].title, 'The note E4'); assert.equal(s.next.length, 3); s.next.forEach(x => assert.ok(x.title && x.why && x.practice.level)); assert.equal(s.level, 1);
  // the level rises from what was read without names, and only from that
  g.run(`var line = (level, ok, named) => Skill.phrase({ ph: { rh: [{ d: 28, midi: 60, beat: 0, dur: 1 }], lh: [], clef: 'treble', key: 'C', hand: 'R', level, meter: 4, bars: 1 }, evs: [{ grade: ok ? 'perfect' : 'miss', midis: [60], refs: ['R0'], named }] });
    for (let i = 0; i < 30; i++) line(4, true, true); for (let i = 0; i < 30; i++) line(3, i % 8 > 0, false); for (let i = 0; i < 30; i++) line(5, i % 2, false)`);
  assert.equal(g.run('Skill.level()'), 3);
  g.run('Skill.time(12.34); Skill.time(-5); Skill.time(0.1)'); assert.equal(g.run('Store.d.days[Skill.day()][0]'), 12.4);
  assert.ok(!Skill.summary().next.some(x => /quarter|major/i.test(x.title)), 'the only rhythm and key are not a weak spot');
});
t('old saved phrases still play, new ones come back the same', () => {
  const old = (tier, rh, lh) => ({ id: 'o' + tier, tier, bars: 1, style: 'classical', mode: 'major', chords: ['I'], rh, lh: lh || '' });
  for (const [tier, hand] of [[1, 'R'], [2, 'R'], [3, 'R'], [4, 'R'], [5, 'L'], [6, 'B']]) {
    const ph = Phrasebook.build(old(tier, '0/1 1/1 2/2', tier === 6 ? '0/4' : ''), 'C');
    assert.ok(ph, 'tier ' + tier); assert.equal(ph.hand, hand); assert.equal((hand === 'L' ? ph.lh : ph.rh).length, 3);
  }
  const line = ph => ph.rh.concat(ph.lh).map(x => x.rest ? 'r' + x.dur : x.midi + '/' + x.dur).join(' ');
  all.filter((_, i) => i % 7 === 0).forEach(ph => { const back = Phrasebook.build(Phrasebook.store(ph), ph.key); if (ph.events.length > 1) { assert.ok(back, at(ph)); assert.equal(line(back), line(ph), at(ph)); } });
});
t('old saves get the new fields and keep the old ones', () => {
  g.mem['pianoQuest.v1'] = JSON.stringify({ v: 2, level: 7, xp: 1, name: 'Jayden', hero: 'boy', names: false, notes: { 60: [5, 5] }, worlds: {} });
  g.run("Store.load('jayden')");
  assert.equal(g.run('Store.d.level'), 7); assert.equal(g.run('Store.d.read'), 1); assert.equal(g.run('Store.d.phones'), false); assert.equal(g.run('Store.d.names'), false);
  g.run('Skill.note([60], true)'); assert.equal(g.run('Store.d.notes[60][0]'), 6);
});
t('no off-beats before level 5: 3000 phrases for every level and style, and a person\'s phrase too', () => {
  const off = a => a.some(x => !x.rest && x.dur >= 1 && x.beat % 1), bad = [];
  for (let level = 1; level <= 4; level++) Object.keys(C.STYLE).forEach(style => {
    const seen = new Set();
    for (let i = 0; i < 3000; i++) {
      const ph = make({ level, style, hand: pick(['R', 'L', 'A', 'B']), meter: i % 4 ? 4 : 3, bars: pick([1, 2, 4]), tries: 2 });
      if (off(ph.rh) || off(ph.lh)) bad.push(at(ph));
      for (let b = 0; b < ph.bars; b++) seen.add(ph.meter + ':' + ph.rh.concat(ph.lh).filter(x => x.bar === b).map(x => x.dur).join(' '));
    }
    if (level >= 3) assert.ok(seen.size >= 30, style + ' level ' + level + ' has only ' + seen.size + ' rhythms');
  });
  count('off-beats', bad);
  const mine = level => ({ id: 'x' + level, level, hand: 'R', meter: 4, bars: 1, style: 'jazz', mode: 'major', chords: ['I'], rh: '0/0.5 2/1 4/0.5 2/2' });
  [3, 5].forEach(level => {
    Phrasebook.phrases = [mine(level)]; Phrasebook.CHANCE = 2; Phrasebook.last = null;
    assert.equal(!!Phrasebook.pick({ level, hand: 'R', meter: 4, bars: 1, style: 'jazz', key: 'C' }), level >= 5);
  });
});
console.log(`\n${n} checks passed`);
