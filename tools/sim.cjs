/* Plays every battle many times with the real rules. node tools/sim.cjs [challenge]
   Columns: share of notes the player gets right. win% / spells per battle. "no magic" = only attacks. */
const g = require('./load.cjs')(['music/theory', 'music/compose', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/worlds', 'battle/engine', 'battle/rules']);
const ch = process.argv[2] || 'normal';
module.exports = g.run(`
function npp(w, n) { const song = BAND_SONGS[n.boss ? w.songs.boss : w.songs.battle]; let s = 0; const key = Composer.TIER[n.tier].keys.find(k => (KEYS[k].mode === 'minor') === (song.mode === 'minor')) || 'C';
  for (let k = 0; k < 6; k++) s += Composer.compose({ tier: n.tier, key, bars: n.bars, chords: song.solo[n.bars][k % song.solo[n.bars].length], density: n.density, style: w.style, tries: 12 }).events.length; return s / 6; }
function sim(w, i, L, acc, o) {
  const n = w.nodes[i], wi = WORLDS.indexOf(w), N0 = o.npp, lv = Rules.levelAt(WORLDS, wi, i), max = Rules.enemyHp(n, N0, lv), pMax = Rules.heroHp(L), every = n.stage >= 4 ? 3 : 1;
  const knowsH = wi > 0 || i > 2, knowsS = wi > 0 || i > 5; let win = 0, tot = 0;
  for (let k = 0; k < o.runs; k++) {
    let hp = max, php = pMax, gems = 2, combo = 0, turn = 0, ward = 0, stun = 0, t = 0, enr = false;
    while (t < 80) {
      t++; const intent = Rules.intent(n, i, turn); let id = 'attack';
      if (o.magic && gems > 0) { if (knowsH && php < pMax * 0.45) id = 'heal'; else if (knowsS && intent === 'big' && !ward && !stun) id = 'shield'; }
      if (id !== 'attack') gems--;
      const m = MAGIC[id], N = Math.max(2, Math.round(N0 + (Math.random() - 0.5) * 2 - (m.soft ? 1 : 0))); let hits = 0, sc = 0;
      for (let j = 0; j < N; j++) { if (Math.random() < acc) { hits++; combo++; const p = Math.random() < 0.45; sc += p ? 1 : 0.8; hp -= Rules.noteHit(L, p ? 'perfect' : 'good', combo, m.dmg); } else combo = 0; }
      if (hits === N && m.dmg) { hp -= Rules.fullBonus(L, N, m.dmg); if (id === 'attack') gems = Math.min(3, gems + 1); }
      if (id !== 'attack') { if (Rules.works({ n: N, hits }, '${ch}')) { if (m.after.heal) php = Math.min(pMax, php + Rules.healHp(pMax, 1, hits / N)); if (m.after.ward) ward = 1; } else gems++; }
      if (hp <= 0) { win++; break; }
      if (n.boss && hp < max / 2) enr = true;
      if (t % every === 0) { if (stun) { stun--; continue; } turn++; if (ward) { ward = 0; if (intent === 'big') stun = 1; continue; }
        php -= Rules.enemyHit({ part: Rules.hitPart(n, i), level: lv, acc: sc / N, big: intent === 'big', enraged: enr, challenge: '${ch}', losses: o.losses || 0 }); if (php <= 0) break; }
    }
    tot += t;
  }
  return { win: win / o.runs, t: tot / o.runs };
}
({ sim, npp, WORLDS, Rules })`);
if (require.main === module) {
  const { sim, npp, WORLDS, Rules } = module.exports, A = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  console.log('battle'.padEnd(12), 'lv ', A.map(a => (a * 100 + '%').padStart(9)).join(''), '   no magic 60/70/80, after 3 losses 50/60');
  WORLDS.forEach((w, wi) => w.nodes.forEach((n, i) => {
    const N = npp(w, n), L = Rules.levelAt(WORLDS, wi, i), f = (a, o) => sim(w, i, L, a, Object.assign({ npp: N, runs: 300, magic: true }, o));
    const pc = x => Math.round(x.win * 100) + '%';
    console.log(n.id.padEnd(12), String(L).padEnd(3), A.map(a => { const r = f(a); return (pc(r) + '/' + r.t.toFixed(0)).padStart(9); }).join(''), '  ', [0.6, 0.7, 0.8].map(a => pc(f(a, { magic: false }))).join(' '), '|', [0.5, 0.6].map(a => pc(f(a, { losses: 3 }))).join(' '));
  }));
}
