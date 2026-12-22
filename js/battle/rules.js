/* ==== RULES: every number in a battle, with no screen code, so tools/sim.mjs can test the real balance ==== */
'use strict';
const CHALLENGE = {
  gentle: { name: 'Gentle', hurt: 0.6, need: 0.5, about: 'Enemies hit softly and magic works with half the notes right.' },
  normal: { name: 'Normal', hurt: 1, need: 0.6, about: 'For a bard who reads music every week.' },
  brave: { name: 'Brave', hurt: 1.35, need: 0.75, about: 'Enemies hit hard and magic needs clean notes.' }
};
/* The magic. cost: gems. dmg: how hard each right note hits the enemy. soft: fewer notes, so it reads calmly.
   after: what else happens when enough notes are right (heal: part of max HP, ward: attacks blocked, stun: turns the enemy loses,
   guard: attacks halved). open: the battle (land, id) that teaches it. */
const MAGIC = {
  attack: { name: 'Attack', icon: 'note', cost: 0, dmg: 1, about: 'Every right note hits the enemy. Get them all right to win a gem.' },
  heal: { name: 'Heal', icon: 'heart', cost: 1, dmg: 0, soft: 0.2, after: { heal: 1 }, open: ['meadow', 'm3'], about: 'Play enough notes right and your HP comes back. More right notes, more HP.' },
  shield: { name: 'Shield', icon: 'shield', cost: 1, dmg: 0.5, soft: 0.2, after: { ward: 1 }, open: ['meadow', 'w3'], about: 'Blocks the next attack. Block a BIG one and the enemy gets dizzy and loses a turn.' },
  steady: { name: 'Steady Beat', icon: 'star', cost: 2, dmg: 2, open: ['meadow', 'meadow_boss'], about: 'Every right note hits twice as hard.' },
  breeze: { name: 'Pentatonic Breeze', icon: 'star', cost: 2, dmg: 1, after: { heal: 0.7 }, open: ['bamboo', 'b_boss'], about: 'Hits the enemy and heals you in one song.' },
  swing: { name: 'Swing Step', icon: 'star', cost: 2, dmg: 1.2, after: { ward: 2 }, open: ['neon', 'n_boss'], about: 'Hits, then dances past the next two attacks.' },
  splash: { name: 'Syncopation Splash', icon: 'star', cost: 2, dmg: 1.2, after: { stun: 2 }, open: ['coast', 'c_boss'], about: 'Hits, then knocks the enemy off the beat for two turns.' },
  power: { name: 'Power Chord', icon: 'star', cost: 2, dmg: 2.6, open: ['volcano', 'v_boss'], about: 'The loudest hit of all.' },
  bassline: { name: 'Bass Line', icon: 'star', cost: 2, dmg: 1.5, after: { guard: 4 }, open: ['frost', 'f_boss'], about: 'Hits, and the next four attacks only hurt half as much.' },
  chord: { name: 'Two-Hand Chord', icon: 'star', cost: 2, dmg: 1.6, after: { heal: 1.2 }, open: ['arcade', 'a_boss'], about: 'A strong hit and a big heal together.' },
  finale: { name: 'The Grand Finale', icon: 'star', cost: 3, dmg: 3, after: { heal: 1 }, open: ['castle', 'k_boss'], about: 'Every Great Song at once.' }
};
const GREAT_SONGS = ['steady', 'breeze', 'swing', 'splash', 'power', 'bassline', 'chord', 'finale'];

const Rules = {
  GEMS_MAX: 3, GEMS_START: 2,
  heroHp: L => 40 + L * 6,
  heroAtk: L => 5 + L * 1.5,
  xpNext: L => 20 + L * 15,
  xpFor(n, wi, first) { return Math.round((n.boss ? 120 : 20) * (wi + 1) * (1 + 0.25 * (n.tier - 1)) * (first ? 1 : 0.6)); },
  /* the level a bard has who wins every battle once: enemies are built for that level, so extra levels really help */
  levelAt(worlds, wi, i) {
    if (!this._lv) {
      this._lv = []; let L = 1, xp = 0;
      worlds.forEach((w, a) => { this._lv[a] = []; w.nodes.forEach((n, b) => { this._lv[a][b] = L; xp += this.xpFor(n, a, true); while (xp >= this.xpNext(L)) { xp -= this.xpNext(L); L++; } }); });
    }
    return this._lv[wi][i];
  },
  /* how many spells a battle lasts with fair playing */
  phrases(n) {
    const P = n.stage >= 4 ? { 1: [10, 16], 2: [7, 11], 4: [4, 7] } : { 1: [5, 9], 2: [4, 8], 4: [3, 6] };
    return P[n.bars][n.boss ? 1 : 0] * (n.boss ? 1 : n.hp);
  },
  enemyHp(n, notesPerPhrase, level) { return Math.round(notesPerPhrase * this.phrases(n) * this.heroAtk(level) * 1.05); },
  /* one enemy attack, as a part of the HP of a bard at the expected level */
  hitPart(n, i) {
    const f = n.boss ? 0.175 : 0.11 + 0.008 * i;
    return f * (n.stage >= 4 ? 1.7 : 1);   // those enemies attack only once every few spells
  },
  courage(losses) { return 1 - 0.12 * Math.min(3, losses || 0); },
  /* o: { part, level, acc, big, enraged, guard, challenge, losses } */
  enemyHit(o, rnd) {
    const shield = Math.min(0.7, (o.acc === undefined ? 0.5 : o.acc) * 0.7);
    const d = this.heroHp(o.level) * o.part * (o.big ? 2 : 1) * (o.enraged ? 1.15 : 1) * (1 - shield) * (o.guard ? 0.5 : 1)
      * CHALLENGE[o.challenge || 'normal'].hurt * this.courage(o.losses);
    return Math.max(1, Math.round(d * (0.88 + (rnd || Math.random)() * 0.24)));
  },
  noteHit(level, grade, combo, dmg) {
    const m = { perfect: 1.5, good: 1, half: 0.5 }[grade] || 0;
    return m && dmg ? Math.max(1, Math.round(this.heroAtk(level) * m * dmg * (1 + Math.min(Math.max(combo, 1) - 1, 8) * 0.05))) : 0;
  },
  fullBonus: (level, n, dmg) => Math.round(Rules.heroAtk(level) * n * 0.3 * dmg),
  /* notes that must be right for the magic to work */
  need(n, challenge) { return Math.max(1, Math.ceil(n * CHALLENGE[challenge || 'normal'].need - 1e-6)); },
  works: (s, challenge) => s.n > 0 && s.hits + 1e-6 >= Rules.need(s.n, challenge),
  healHp: (max, part, share) => Math.round(max * (0.2 + 0.3 * share) * part),
  /* what the enemy does on its turn t (0, 1, 2 ...): big attacks come on a pattern a child can learn */
  intent(n, i, t) {
    if (n.boss) return t % 3 === 2 ? 'big' : 'hit';
    return i >= 5 && i % 3 === 2 && t % 4 === 3 ? 'big' : 'hit';
  }
};
if (typeof module !== 'undefined') module.exports = { Rules, MAGIC, CHALLENGE, GREAT_SONGS };
