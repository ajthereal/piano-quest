/* ==== STORE: who is playing, and their saved progress (never throws) ====
   Each bard has a save of their own; mic and timing settings belong to the device.
   Save keys must never change: 'pianoQuest.v1' is Jayden's real progress. */
'use strict';
const FAMILY = [
  { id: 'jayden', key: 'pianoQuest.v1', name: 'Jayden', hero: 'boy', tempo: 1, names: false, challenge: 'normal' },
  { id: 'jasmine', key: 'pianoQuest.v1.jasmine', name: 'Jasmine', hero: 'girl', tempo: 0.8, names: true, challenge: 'gentle' }
];
const DEVICE_KEYS = ['keys', 'sens', 'lat', 'gateCal'];
const Profiles = {
  KEY: 'pianoQuest.profiles', MAX: 6,
  list() { const l = Store.read(this.KEY); return Array.isArray(l) ? l : CONFIG.edition === 'family' ? FAMILY.slice() : []; },
  get(id) { return this.list().find(p => p.id === id) || null; },
  write(l) { try { localStorage.setItem(this.KEY, JSON.stringify(l)); return true; } catch (e) { return false; } },
  /* start: 'new' (first year of piano) or 'reader' */
  add(name, hero, start) {
    const id = 'b' + Date.now().toString(36), l = this.list();
    const p = { id, key: 'pianoQuest.v1.' + id, name, hero, tempo: start === 'new' ? 0.8 : 1, names: start === 'new', challenge: start === 'new' ? 'gentle' : 'normal' };
    l.push(p); return this.write(l) ? p : null;
  },
  remove(id) { const p = this.get(id); if (!p) return; this.write(this.list().filter(x => x.id !== id)); try { localStorage.removeItem(p.key); } catch (e) {} }
};
const Store = {
  ok: true, key: '', who: '', d: {},
  fresh(who) {
    const h = Profiles.get(who) || { name: 'Bard', hero: 'boy', tempo: 1, names: false, challenge: 'normal' };
    return { v: 2, level: 1, xp: 0, name: h.name, hero: h.hero, tempo: h.tempo, names: h.names, challenge: h.challenge || 'normal', keys: 'auto', sens: 3, lat: 90, gateCal: null,
      seenIntro: false, at: { w: WORLDS[0].id, n: 0 }, worlds: {}, chapters: {}, arcade: { high: 0, best: {} },
      learned: {}, song: null, losses: {}, notes: {}, days: {} };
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
  resetProgress() { const f = this.fresh(this.who); Object.assign(this.d, { level: 1, xp: 0, seenIntro: false, at: f.at, worlds: {}, chapters: {}, arcade: f.arcade, learned: {}, song: null, losses: {} }); this.save(); }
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
  worldOpen(w) { const i = WORLDS.indexOf(w); return DEV || i === 0 || Prog.worldDone(WORLDS[i - 1]); },
  worldDone(w) { const n = w.nodes.find(x => x.boss); return !!(n && Store.wd(w.id).beaten[n.id]); },
  nodeOpen(w, i) { return DEV || (Prog.worldOpen(w) && (i === 0 || !!Store.wd(w.id).beaten[w.nodes[i - 1].id])); },
  stars(w) { const s = Store.wd(w.id).stars; return w.nodes.reduce((a, n) => a + (s[n.id] || 0), 0); },
  /* the highest stage and tier reached (for the Practice Room) */
  reached() {
    let st = 1, ti = 1;
    WORLDS.forEach(w => w.nodes.forEach((n, i) => { if (Prog.nodeOpen(w, i)) { st = Math.max(st, n.stage); ti = Math.max(ti, n.tier); } }));
    return { stage: DEV ? 5 : st, tier: DEV ? 6 : ti };
  },
  /* magic: learned by winning the battle that teaches it */
  knows(id) { const o = MAGIC[id].open; return DEV || !o || !!Store.wd(o[0]).beaten[o[1]]; },
  songs() { return GREAT_SONGS.filter(id => Prog.knows(id)); },
  song() { const s = Prog.songs(); return s.indexOf(Store.d.song) >= 0 ? Store.d.song : s[s.length - 1] || null; },
  /* magic this bard has won but never been shown */
  newMagic() { return Object.keys(MAGIC).filter(id => { const o = MAGIC[id].open; return o && Store.wd(o[0]).beaten[o[1]] && !Store.d.learned[id]; }); }
};

/* ---- what this bard reads well, and what is still tricky (for practice and the Progress page) ---- */
const Skill = {
  note(midis, ok) {
    const N = Store.d.notes;
    midis.forEach(m => { const r = N[m] = N[m] || [0, 0]; r[0]++; if (ok) r[1]++; if (r[0] > 40) { r[0] /= 2; r[1] /= 2; } });   // old answers fade
  },
  day() { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); },
  played(sec, n, hits) {
    const D = Store.d.days, k = this.day(), r = D[k] = D[k] || [0, 0, 0];
    r[0] += Math.round(sec); r[1] += n; r[2] += hits;
    const ks = Object.keys(D).sort(); while (ks.length > 60) delete D[ks.shift()];
  },
  list() { return Object.keys(Store.d.notes).map(m => ({ midi: +m, seen: Store.d.notes[m][0], acc: Store.d.notes[m][1] / Store.d.notes[m][0] })).sort((a, b) => a.midi - b.midi); },
  tricky() { return this.list().filter(x => x.seen >= 5 && x.acc < 0.8).sort((a, b) => a.acc - b.acc).slice(0, 3).map(x => x.midi); }
};
