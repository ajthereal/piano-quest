/* ==== STORE: who is playing, and their saved progress (never throws) ====
   Each bard has a save of their own; mic and timing settings belong to the device.
   Save keys must never change: 'pianoQuest.v1' is Jayden's real progress. */
'use strict';
const FAMILY = [
  { id: 'jayden', key: 'pianoQuest.v1', name: 'Jayden', hero: 'boy', tempo: 1, names: false, challenge: 'normal' },
  { id: 'jasmine', key: 'pianoQuest.v1.jasmine', name: 'Jasmine', hero: 'girl', tempo: 0.8, names: true, challenge: 'gentle' }
];
const DEVICE_KEYS = ['keys', 'sens', 'lat', 'gateCal', 'midiLat', 'input', 'phones', 'musicVol', 'sfxVol'];
const Profiles = {
  KEY: 'pianoQuest.profiles', MAX: 6,
  list() { const l = Store.read(this.KEY); return Array.isArray(l) ? l : CONFIG.edition === 'family' ? FAMILY.slice() : []; },
  get(id) { return this.list().find(p => p.id === id) || null; },
  write(l) { try { localStorage.setItem(this.KEY, JSON.stringify(l)); return true; } catch (e) { return false; } },
  /* start: 'new' (first year of piano) or 'reader' */
  add(name, hero, start) {
    const id = 'b' + Date.now().toString(36), l = this.list(), base = name.slice(0, 12); for (let k = 2; l.some(p => p.name.toLowerCase() === name.toLowerCase()); k++) name = base + ' ' + k;   // two bards called Mia: Mia and Mia 2
    const p = { id, key: 'pianoQuest.v1.' + id, name, hero, tempo: start === 'new' ? 0.8 : 1, names: start === 'new' ? 'auto' : false, challenge: start === 'new' ? 'gentle' : 'normal' };
    l.push(p); return this.write(l) ? p : null;
  },
  remove(id) { const p = this.get(id); if (!p) return; this.write(this.list().filter(x => x.id !== id)); try { localStorage.removeItem(p.key); } catch (e) {} }
};
const Store = {
  ok: true, key: '', who: '', d: {},
  fresh(who) {
    const h = Profiles.get(who) || { name: 'Bard', hero: 'boy', tempo: 1, names: false, challenge: 'normal' };
    return { v: 2, level: 1, xp: 0, name: h.name, hero: h.hero, tempo: h.tempo, names: h.names, challenge: h.challenge || 'normal', keys: 'auto', sens: 3, lat: 90, gateCal: null,
      seenIntro: false, at: { w: WORLDS[0].id, n: 0 }, from: null, worlds: {}, chapters: {}, arcade: { high: 0, best: {} },
      learned: {}, song: null, losses: {}, notes: {}, days: {}, read: 1, skill: {}, easy: 0,   // easy: fights in a row that were read without trouble
     
      musicVol: 100, sfxVol: 100, input: '', phones: false, lookAhead: false, calm: false,   // how the player plays; headphones on; played bars fade; no shaking or flashing
      seen: {}, practice: null, today: null, perf: {}, mine: null };
  },
  read(key) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { this.ok = false; return null; } },
  device() {
    let dev = this.read('pianoQuest.device');
    if (!dev) { const old = this.read('pianoQuest.v1') || {}; dev = {}; DEVICE_KEYS.forEach(k => { if (old[k] !== undefined) dev[k] = old[k]; }); }
    return dev;
  },
  /* the first version kept one list of beaten enemies: they become the first world's */
  migrate(raw, who) {
    if (!raw) return null;
    if (raw.v >= 2) return raw;
    const d = this.fresh(who);
    ['level', 'xp', 'name', 'tempo', 'names', 'seenIntro', 'keys', 'sens', 'lat', 'gateCal'].forEach(k => { if (raw[k] !== undefined) d[k] = raw[k]; });
    const w = WORLDS[0], wd = { beaten: {}, stars: {} };
    w.nodes.forEach(n => { if (raw.beaten && raw.beaten[n.id]) { wd.beaten[n.id] = true; wd.stars[n.id] = 1; } });
    d.worlds[w.id] = wd;
    return d;
  },
  load(who) {
    const p = Profiles.get(who) || Profiles.list()[0] || { id: 'guest', key: 'pianoQuest.v1.guest', hero: 'boy' };
    this.who = p.id; this.key = p.key;
    this.d = Object.assign(this.fresh(p.id), this.migrate(this.read(p.key), p.id) || {}, this.device());
    this.d.hero = p.hero;
    if (!CHALLENGE[this.d.challenge]) this.d.challenge = 'normal';
    if (!(this.d.read >= 1 && this.d.read <= 6)) this.d.read = 1;
    if (!this.d.skill) this.d.skill = {};
    if (!this.d.at || !this.d.at.w) this.d.at = { w: WORLDS[0].id, n: 0 };
    try { localStorage.setItem('pianoQuest.who', p.id); } catch (e) {}
  },
  peek(who) { const p = Profiles.get(who); return Object.assign(this.fresh(who), (p && this.migrate(this.read(p.key), who)) || {}); },
  wd(id, d) { d = d || this.d; if (!d.worlds[id]) d.worlds[id] = { beaten: {}, stars: {} }; return d.worlds[id]; },
  save() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.d));
      const dev = {}; DEVICE_KEYS.forEach(k => { dev[k] = this.d[k]; });
      localStorage.setItem('pianoQuest.device', JSON.stringify(dev));
    } catch (e) { if (this.ok) { this.ok = false; UI.toast('Progress cannot be saved in this browser (private mode?), but you can keep playing.'); } }
  },
  resetProgress() { const f = this.fresh(this.who); Object.assign(this.d, { level: 1, xp: 0, seenIntro: false, at: f.at, from: null, worlds: {}, chapters: {}, arcade: f.arcade, learned: {}, song: null, losses: {}, skill: {}, seen: {}, perf: {}, today: null }); this.save(); }
};
const heroBattleId = () => Store.d.hero === 'girl' ? 'hero2_battle' : 'hero_battle';
const heroMapId = () => Store.d.hero === 'girl' ? 'hero2_map' : 'hero_map';
const Hero = {
  maxHp: () => Rules.heroHp(Store.d.level), xpNext: () => Rules.xpNext(Store.d.level),
  /* add XP; returns how many levels were gained */
  gain(xp) { const d = Store.d; let up = 0; d.xp += xp; while (d.xp >= Hero.xpNext()) { d.xp -= Hero.xpNext(); d.level++; up++; } return up; }
};

/* ---- progress rules ---- */
const Prog = {
  /* a strong reader may start further on (Store.d.from): the lands up to there are open, those before it count
     as passed for magic. No stars and no XP come with it */
  start: () => Math.max(0, WORLDS.findIndex(w => w.id === Store.d.from)),
  skipped: wid => WORLDS.findIndex(w => w.id === wid) < Prog.start(),
  /* the lands in the order this bard meets them */
  road: () => WORLDS.slice(Prog.start()).concat(WORLDS.slice(0, Prog.start())),
  worldOpen(w) { const i = WORLDS.indexOf(w); return DEV || i <= Prog.start() || Prog.worldDone(WORLDS[i - 1]); },
  worldDone(w) { const n = w.nodes.find(x => x.boss); return !!(n && Store.wd(w.id).beaten[n.id]); },
  nodeOpen(w, i) { return DEV || (Prog.worldOpen(w) && (i === 0 || !!Store.wd(w.id).beaten[w.nodes[i - 1].id])); },
  stars(w) { const s = Store.wd(w.id).stars; return w.nodes.reduce((a, n) => a + (s[n.id] || 0), 0); },
  /* the highest stage and tier reached (for the Practice Room) */
  reached() {
    let st = 1, ti = 1;
    WORLDS.forEach(w => w.nodes.forEach((n, i) => { if (Prog.nodeOpen(w, i)) { st = Math.max(st, n.stage); ti = Math.max(ti, n.rank || n.tier); } }));
    return { stage: DEV ? 5 : st, tier: DEV ? 6 : ti };
  },
  /* magic: learned by winning the battle that teaches it */
  knows(id) { const o = MAGIC[id].open; return DEV || !o || Prog.skipped(o[0]) || !!Store.wd(o[0]).beaten[o[1]]; },
  songs() { return GREAT_SONGS.filter(id => Prog.knows(id)); },
  song() { const s = Prog.songs(); return s.indexOf(Store.d.song) >= 0 ? Store.d.song : s[s.length - 1] || null; },
  /* magic this bard has won but never been shown */
  newMagic() { return Object.keys(MAGIC).filter(id => { const o = MAGIC[id].open; return o && (Prog.skipped(o[0]) || Store.wd(o[0]).beaten[o[1]]) && !Store.d.learned[id]; }); }
};

/* ---- what this bard reads well, and what is still tricky (for practice and the Progress page) ----
   notes[midi] = [seen, right, right in all (names fade after 4), right with no name shown, seen with no name shown]
   skill: small tallies [seen, right] by clef and note, jump size, rhythm word, key, hand, meter, bars, and by reading level
   (only notes whose name was not printed); time = [early, late, all]. days[day] = [seconds, notes, right] */
const Skill = {
  /* named(midi): was this note's name printed on the sheet? */
  note(midis, ok, named) {
    const N = Store.d.notes;
    midis.forEach(m => {
      const shown = named ? named(m) : typeof Reading !== 'undefined' && Reading.names(m);
      const r = N[m] = N[m] || [0, 0, 0, 0, 0];
      r[0]++; r[2] = ok ? Math.min(20, (r[2] || 0) + 1) : Math.max(0, (r[2] || 0) - 2); r[3] = r[3] || 0; r[4] = r[4] || 0;
      if (ok) r[1]++;
      if (!shown) { r[4]++; if (ok) r[3]++; }
      if (r[0] > 40) { r[0] /= 2; r[1] /= 2; r[3] /= 2; r[4] /= 2; }   // old answers fade
    });
  },
  /* every judged note of the whole game comes by here once (from Play). names: what the sheet prints; wait: the music waited for the key */
  judged(e, g, names, wait) {
    const ok = g === 'perfect' || g === 'good' && !wait, shown = m => names === 'auto' ? Reading.names(m) : !!names, r = this.today();
    e.named = e.midis.some(shown); this.note(e.midis, ok, shown);
    r[1]++; if (ok) r[2]++;
  },
  /* time at the music: playing, counting, reading and listening */
  time(sec) { if (sec > 0) { const r = this.today(); r[0] = Math.round((r[0] + sec) * 10) / 10; } },
  today() {
    const D = Store.d.days, k = this.day(), r = D[k] = D[k] || [0, 0, 0], ks = Object.keys(D).sort();
    while (ks.length > 60) delete D[ks.shift()];
    return r;
  },
  tally(group, k, ok) {
    const G = Store.d.skill[group] = Store.d.skill[group] || {}, r = G[k] = G[k] || [0, 0];
    r[0]++; if (ok) r[1]++; if (r[0] > 40) { r[0] /= 2; r[1] /= 2; }
  },
  rhythmWord(n, before) {
    if (before && before.rest && !before.whole) return 'rest';
    if (n.dur < 0.5) return 'sixteenth';
    if (n.dur === 1.5 || n.dur === 0.75 || n.dur === 3) return 'dotted';
    if (n.beat % 1 && n.dur >= 1) return 'offbeat';
    return n.dur < 1 ? 'eighth' : n.dur >= 4 ? 'whole' : n.dur >= 2 ? 'half' : 'quarter';
  },
  /* a whole phrase after it was judged: rec = { ph, evs }. Safe to call twice */
  phrase(rec) {
    if (!rec || rec.skilled || !rec.ph) return;
    rec.skilled = true;
    const ph = rec.ph, S = Store.d.skill;
    (rec.evs || []).forEach(e => {
      if (!e.grade) return;
      const good = e.grade === 'perfect' || e.grade === 'good';
      (e.refs || []).forEach(ref => {
        const h = ref[0], arr = h === 'R' ? ph.rh : ph.lh, i = +ref.slice(1), n = arr[i];
        if (!n || n.rest) return;
        const ok = good || (e.got || []).indexOf(n.midi % 12) >= 0;
        this.tally('clef', (ph.clef === 'grand' ? (h === 'L' ? 'B' : 'T') : ph.clef === 'bass' ? 'B' : 'T') + n.midi, ok);
        const prev = arr.slice(0, i).reverse().find(x => !x.rest);
        if (prev) { const a = Math.abs(n.d - prev.d); this.tally('jump', a === 0 ? 'repeat' : a === 1 ? 'step' : a === 2 ? 'skip' : 'jump', ok); }
        this.tally('rhythm', this.rhythmWord(n, arr[i - 1]), ok);
      });
      this.tally('key', ph.key, good);
      if (ph.hand) this.tally('hand', ph.hand, good);
      this.tally('meter', ph.meter || 4, good); this.tally('bars', ph.bars || 1, good);
      if (ph.level && !e.named) this.tally('level', ph.level, good);
      if (good && e.dt !== undefined) {
        const t = S.time = S.time || [0, 0, 0];
        if (e.dt < -70) t[0]++; if (e.dt > 90) t[1]++; t[2]++;
        if (t[2] > 80) { t[0] /= 2; t[1] /= 2; t[2] /= 2; }
      }
    });
  },
  day() { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); },
  /* alone: right answers without the name; read: the share of those answers that were right (null: too few to say) */
  list() { return Object.keys(Store.d.notes).map(m => { const r = Store.d.notes[m]; return { midi: +m, seen: r[0], acc: r[1] / r[0], alone: r[3] || 0, read: r[4] >= 4 ? r[3] / r[4] : null }; }).sort((a, b) => a.midi - b.midi); },
  /* the reading level this bard has shown: the highest one where 8 of 10 notes were right, with no names printed */
  level() {
    const L = (Store.d.skill || {}).level || {}; let best = Store.d.read || 1;
    Object.keys(L).forEach(k => { if (L[k][0] >= 24 && L[k][1] / L[k][0] >= 0.8) best = Math.max(best, Math.min(6, +k)); });
    return best;
  },
  tricky() { return this.list().filter(x => x.seen >= 5 && x.acc < 0.8).sort((a, b) => a.acc - b.acc).slice(0, 3).map(x => x.midi); },
  /* for the progress page: what is strong, three things to work on (each with a practice setting), level and hands */
  summary() {
    const S = Store.d.skill || {}, read = this.level();
    const rows = g => Object.keys(S[g] || {}).map(k => ({ k, seen: S[g][k][0], acc: S[g][k][1] / S[g][k][0] }));
    const set = o => Object.assign({ level: read, hand: 'R', meter: 4, bars: 1, density: 0.4 }, o);
    const JUMP = { step: 'steps', skip: 'skips', jump: 'big jumps', repeat: 'repeated notes' };
    const WORD = { quarter: 'quarter notes', half: 'half notes', whole: 'whole notes', eighth: 'eighth notes', sixteenth: 'very fast notes', dotted: 'dotted notes', offbeat: 'off-beat notes', rest: 'coming in after a rest' };
    const AT = { eighth: 2, dotted: 4, rest: 4, offbeat: 5, sixteenth: 6 };
    const HAND = { R: 'the right hand', L: 'the left hand', A: 'hands taking turns', B: 'hands together' };
    const weak = [], strong = [], list = this.list(), seen = list.reduce((s, x) => s + x.seen, 0), all = seen ? list.reduce((s, x) => s + x.acc * x.seen, 0) / seen : 1;
    // something is a weak spot only when it goes clearly worse than the rest: "quarter notes" says nothing when all notes are quarter notes
    const others = (g, k) => { const o = rows(g).filter(r => r.k !== k), n = o.reduce((s, r) => s + r.seen, 0); return n >= 8 ? o.reduce((s, r) => s + r.acc * r.seen, 0) / n : null; };
    const judge = (r, g, good, bad) => {
      if (r.seen >= 8 && r.acc >= 0.9) return strong.push({ acc: r.acc, text: good });
      const rest = others(g, r.k); if (r.seen >= 8 && r.acc < 0.8 && rest !== null && r.acc < rest - 0.07) weak.push(Object.assign({ acc: r.acc }, bad));
    };
    list.forEach(x => {
      const bass = x.midi < 60, n = midiName(x.midi);
      if (x.read !== null && x.alone >= 5 && x.read >= 0.9) strong.push({ acc: x.read, text: `Knows ${n} by sight` });
      else if (x.seen >= 5 && x.acc < 0.8 && x.acc < all - 0.05) weak.push({ acc: x.acc - 0.05, title: `The note ${n}`, why: `${Math.round(100 * x.acc)} out of 100 right`, practice: set({ hand: bass ? 'L' : 'R', favour: [x.midi] }) });
    });
    rows('jump').forEach(r => judge(r, 'jump', `Reads ${JUMP[r.k]} well`, { title: `Reading ${JUMP[r.k]}`, why: `${Math.round(100 * r.acc)} out of 100 right`, practice: set({ level: r.k === 'jump' ? Math.max(3, read) : read, bars: 2 }) }));
    rows('rhythm').forEach(r => judge(r, 'rhythm', `Good at ${WORD[r.k]}`, { title: `Rhythm: ${WORD[r.k]}`, why: `${Math.round(100 * r.acc)} out of 100 right`, practice: set({ level: Math.max(AT[r.k] || 1, read), density: 0.6 }) }));
    rows('key').forEach(r => judge(r, 'key', `At home in ${keyLabel(r.k)}`, { title: keyLabel(r.k), why: `${Math.round(100 * r.acc)} out of 100 right`, practice: set({ key: r.k, level: Math.max(read, Object.keys(Composer.LEVELS).map(Number).find(l => Composer.keysFor(l, KEYS[r.k].mode).indexOf(r.k) >= 0) || 1) }) }));
    rows('hand').forEach(r => judge(r, 'hand', `Strong with ${HAND[r.k]}`, { title: `Practice with ${HAND[r.k]}`, why: `${Math.round(100 * r.acc)} out of 100 right`, practice: set({ hand: r.k }) }));
    const t = S.time || [0, 0, 0], timing = t[2] < 8 ? null : t[0] / t[2] > 0.3 ? 'early' : t[1] / t[2] > 0.3 ? 'late' : 'steady';
    if (timing === 'early' || timing === 'late') weak.push({ acc: 0.75, title: 'Keeping the beat', why: `Often a little ${timing}`, practice: set({ density: 0.3, bars: 2 }) });
    if (timing === 'steady') strong.push({ acc: 0.9, text: 'Keeps a steady beat' });
    if (!weak.length && seen >= 30 && all < 0.8) weak.push({ acc: all, title: 'Slow lines, every note right', why: `${Math.round(100 * all)} out of 100 right so far`, practice: set({ density: 0.25, bpm: 56 }) });
    const next = weak.sort((a, b) => a.acc - b.acc).slice(0, 3).map(w => ({ title: w.title, why: w.why, practice: w.practice }));
    const tried = S.hand || {}, bars = S.bars || {}, longest = Object.keys(bars).filter(k => bars[k][0] >= 8).reduce((m, k) => Math.max(m, +k), 1);
    // nothing to repair: what comes next for this reader. With too little playing the page says so instead
    if (seen >= 30) [['Try the left hand', 'A new clef to read', { hand: 'L' }, !tried.L], [longest >= 2 ? 'Read four bars at a time' : 'Read two bars at a time', 'Look further ahead', { bars: longest >= 2 ? 4 : 2 }, longest < 4],
      ['Hands take turns', 'Read both clefs', { hand: 'A', bars: 2 }, tried.L && !tried.A && !tried.B], ['Both hands together', 'One slow bar at a time', { hand: 'B', bars: 1, density: 0.25, bpm: 56 }, tried.A && !tried.B],
      ['Three beats in a bar', 'Count one, two, three', { meter: 3, bars: 2 }, !(S.meter || {})[3]], [`A first look at level ${read + 1}`, 'Something new, slowly', { level: read + 1, bpm: 56 }, read < 6]]
      .forEach(([title, why, o, ok]) => { if (next.length < 3 && ok) next.push({ title, why, practice: set(o) }); });
    const hands = {}; rows('hand').forEach(r => { hands[r.k] = { seen: Math.round(r.seen), acc: r.acc }; });
    return { level: read, levelName: Composer.LEVELS[read].name, strengths: strong.sort((a, b) => b.acc - a.acc).slice(0, 4).map(s => s.text), next, hands, timing };
  }
};
