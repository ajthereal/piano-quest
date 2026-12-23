/* Plays every battle many times with the real rules. node tools/sim.cjs
   For each challenge: share of first tries won by a bard who gets that share of the notes right, with magic.
   min: minutes at 70% right. max: the longest fight seen at any accuracy. */
const g = require('./load.cjs')(['config', 'music/theory', 'music/compose', 'audio/orchestra-data', 'audio/orchestra', 'music/band', 'music/songs', 'data/worlds', 'battle/rules', 'battle/engine'].concat(require('fs').existsSync(require('path').join(__dirname, '../js/learn/reading.js')) ? ['learn/reading'] : []));
module.exports = g.run(`
/* a battle as the game sees it: the bard's dials and the song's meter on top of the node */
function dials(w, i) { const n = w.nodes[i], song = BAND_SONGS[n.song || (n.boss ? w.songs.boss : w.songs.battle)]; return Object.assign({}, n, Reading.of(n), { meter: song.meter || 4, song }); }
function npp(w, n) { const d = dials(w, w.nodes.indexOf(n)), mode = d.song.mode, key = Composer.keysFor(d.level, mode)[0]; let s = 0;
  for (let k = 0; k < 6; k++) { const f = d.song.form[0].chords, chords = []; for (let b = 0; b < d.bars; b++) chords.push(readable(f[(k * d.bars + b) % f.length], mode)); s += Composer.compose({ level: d.level, hand: d.hand, meter: d.meter, key, bars: d.bars, chords, density: d.density, style: w.style, tries: 12 }).events.length; } return s / 6; }
function sim(w, i, L, acc, o) {
  const n = dials(w, i), wi = WORLDS.indexOf(w), N0 = o.npp, lv = Rules.levelAt(WORLDS, wi, i), max = Rules.enemyHp(n, N0, lv), pMax = Rules.heroHp(L), every = Rules.cycle(n.stage, n.bars).n, ch = o.challenge || 'normal';
  const knowsH = wi > 0 || i > 2, knowsS = wi > 0 || i > 5; let win = 0, tot = 0, longest = 0;
  for (let k = 0; k < o.runs; k++) {
    let hp = max, php = pMax, gems = 2, combo = 0, turn = 0, ward = 0, stun = 0, t = 0, enr = false, last;
    while (t < 300) {
      t++; const intent = Rules.intent(n, i, turn); let id = 'attack';
      if (o.magic && gems > 0) { if (knowsH && php < pMax * 0.45) id = 'heal'; else if (knowsS && intent === 'big' && !ward && !stun) id = 'shield'; }
      if (id !== 'attack') gems--;
      const m = MAGIC[id], N = Math.max(2, Math.round(N0 + (Math.random() - 0.5) * 2 - (m.soft ? 1 : 0))), tired = Rules.tired(n, t); let hits = 0, sc = 0;
      for (let j = 0; j < N; j++) { if (Math.random() < acc) { hits++; combo++; const p = Math.random() < 0.45; sc += p ? 1 : 0.8; hp -= Rules.noteHit(L, p ? 'perfect' : 'good', combo, m.dmg * tired); } else combo = 0; }
      if (hits === N && m.dmg) { hp -= Rules.fullBonus(L, N, m.dmg * tired); if (id === 'attack') gems = Math.min(3, gems + 1); }
      if (id !== 'attack') { if (Rules.works({ n: N, hits }, ch)) { if (m.after.heal) php = Math.min(pMax, php + Rules.healHp(pMax, 1, hits / N)); if (m.after.ward) ward = 1; } else gems++; }
      last = sc / N;
      if (hp <= 0) { win++; break; }
      if (t % every === 0) {
        if (stun) stun--; else { turn++; if (ward) { ward = 0; if (intent === 'big') stun = 1; }
          else { php -= Rules.enemyHit({ part: Rules.hitPart(n, i), level: lv, acc: last, big: intent === 'big', enraged: enr, challenge: ch, losses: o.losses || 0 }); if (php <= 0) break; } }
      }
      if (n.boss && !enr && hp < max / 2) { enr = true; if (Rules.intent(n, i, turn) !== 'big') turn++; }
    }
    const secs = (n.boss ? 4 : 2) * n.meter * 60 / n.bpm + t * Rules.secsPerPhrase(n);
    tot += secs; longest = Math.max(longest, secs);
  }
  return { win: win / o.runs, min: tot / o.runs / 60, max: longest / 60 };
}
({ sim, npp, dials, WORLDS, Rules })`);
if (require.main === module) {
  const { sim, npp, WORLDS, Rules } = module.exports, pc = x => (Math.round(x * 100) + '%').padStart(5);
  const cols = [['gentle', [0.45, 0.6]], ['normal', [0.45, 0.6, 0.7, 0.8]], ['brave', [0.7, 0.85]]];
  console.log('battle        lv  ' + cols.map(c => c[0] + ' ' + c[1].map(a => a * 100).join('/')).join(' | ') + ' | normal, no magic 70 | min  max');
  const sum = {}; let longest = 0, count = 0;
  WORLDS.forEach((w, wi) => w.nodes.forEach((n, i) => {
    const N = npp(w, n), L = Rules.levelAt(WORLDS, wi, i), f = (a, o) => sim(w, i, L, a, Object.assign({ npp: N, runs: 200, magic: true }, o));
    let max = 0, min = 0;
    const row = cols.map(([c, A]) => A.map(a => { const r = f(a, { challenge: c }); max = Math.max(max, r.max); if (c === 'normal' && a === 0.7) min = r.min; const k = c + a; sum[k] = (sum[k] || 0) + r.win; return pc(r.win); }).join('')).join(' | ');
    longest = Math.max(longest, max); count++;
    console.log(n.id.padEnd(12), String(L).padEnd(3), row, '|', pc(f(0.7, { magic: false }).win), '|', min.toFixed(1), max.toFixed(1));
  }));
  console.log('average wins: ' + Object.keys(sum).map(k => k + ' ' + pc(sum[k] / count)).join(', ') + ' | longest fight ' + longest.toFixed(1) + ' min');
}
