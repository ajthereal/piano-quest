'use strict';
/* ---- Arcade: endless waves, 3 hearts, the tempo creeps up ---- */
const Arcade = {
  run: { score: 0, hearts: 3, wave: 0 },
  unlocked() { return DEV || Prog.worldDone(WORLDS[0]); },
  heartsHtml() { let h = ''; for (let i = 0; i < 3; i++) h += `<i class="${i < this.run.hearts ? 'on' : 'off'}">♥</i>`; return h; },
  mult(combo) { return Math.min(4, 1 + Math.floor(combo / 8)); },
  add(pts) { this.run.score += pts; const el = $('#score'); if (el) el.textContent = this.run.score.toLocaleString() + ' points'; },
  scoreNote(g, combo) { this.run.best = Math.max(this.run.best || 0, combo); this.add(({ perfect: 100, good: 60, half: 30 }[g] || 0) * this.mult(combo)); },
  open() {
    if (!this.unlocked()) { UI.toast('Free Melody Meadow first to open the Arcade.'); Snd.fx('miss'); return; }
    const a = Store.d.arcade || { high: 0, best: {} };
    const o = UI.overlay(`<h2>Arcade</h2><p>Enemies keep coming from every land you have freed. Each wave the band plays a little faster.</p>
      <p>You have <b>3 hearts</b>. Miss half the notes of a spell or more and you lose a heart. Heal brings one back for 2 gems. Long combos multiply your points.</p>
      <p class="muted">${a.high ? `Best: ${a.high.toLocaleString()} points, wave ${a.best.wave || 1}.` : 'No high score yet.'}</p>
      <div class="row-end"><button class="btn ghost" id="arBack">Back</button><button class="btn gold" id="arGo">Start</button></div>`);
    $('#arBack', o).onclick = () => UI.closeOverlay();
    $('#arGo', o).onclick = () => { UI.closeOverlay(); Snd.fx('tap'); this.start(); };
  },
  start() { this.run = { score: 0, hearts: 3, wave: 0, best: 0 }; this.next(); },
  /* wave n: two waves in each freed land in turn, a guardian every 5th wave, a little faster each time */
  plan(wave) {
    const open = WORLDS.filter(w => Prog.worldOpen(w));
    const w = open[Math.floor((wave - 1) / 2) % open.length], boss = wave % 5 === 0;
    const pool = w.nodes.filter(x => !x.boss), base = boss ? w.nodes.find(x => x.boss) : pool[Math.floor(Math.random() * pool.length)];
    const node = Object.assign({}, base, { id: 'arcade' + wave });
    const speed = Math.min(1.45, 1 + 0.03 * (wave - 1));
    return { w, wave, node, bpm: Math.round(node.bpm * (Store.d.tempo || 1) * speed), phrases: (boss ? 5 : 3) + Math.floor(wave / 8) };
  },
  next() {
    this.run.wave++;
    const p = this.plan(this.run.wave);
    const o = UI.overlay(`<h2>Wave ${p.wave}</h2><p>${p.node.boss ? 'A guardian appears!' : ENEMIES[p.node.enemy].name + ' from ' + p.w.name}</p><p class="muted">${p.bpm} beats per minute · ${this.run.score.toLocaleString()} points</p>`, 'wave');
    const run = this.run;
    setTimeout(() => { if (this.run !== run || run.hearts <= 0) return; UI.closeOverlay(); Battle.start(p.w.id, null, false, p); }, 1600);
  },
  loseHeart() {
    const run = this.run; run.hearts = Math.max(0, run.hearts - 1);
    const h = $('#hearts'); if (h) h.innerHTML = this.heartsHtml();
    Snd.fx('hurt');
    const hs = $('#heroSpr'); if (hs) { hs.classList.remove('hit'); void hs.offsetWidth; hs.classList.add('hit'); }
    if (Battle.heroS) Battle.heroS.play('hurt', true);
    fxBurst($('#fx'), 'fx_noise_hit', $('#heroSpr'), 'slash');
    Battle.popup(run.hearts ? 'Heart lost' : 'No hearts left', 'hurt', 'hero');
    Battle.say(run.hearts ? `Too many notes got away: ${run.hearts} ${run.hearts === 1 ? 'heart' : 'hearts'} left.` : 'That was the last heart!');
    if (!run.hearts) { Battle.ending = true; Battle.later(() => this.over(), 900); }
  },
  cleared() {
    const n = Battle.n; this.add((n.boss ? 750 : 250) * this.run.wave);
    Snd.fx('heal');
    const run = this.run;
    setTimeout(() => { if (this.run === run) this.next(); }, 1200);
  },
  over() {
    Battle.halt();
    const run = this.run, d = Store.d, a = d.arcade = d.arcade || { high: 0, best: {} };
    const isHigh = run.score > (a.high || 0);
    if (isHigh) { a.high = run.score; a.best = { wave: run.wave, combo: run.best || 0 }; }
    const xp = Math.round(run.score / 60);
    const lv = Hero.gain(xp) ? `<p class="lvup">Level up! ${esc(d.name)} is now level ${d.level}.</p>` : '';
    Store.save();
    run.hearts = 0; this.run = Object.assign({}, run);
    Music.play(isHigh ? SONGS.win : SONGS.lose);
    const o = UI.overlay(`<h2>${isHigh ? 'New high score!' : 'Run over'}</h2><p><b>${run.score.toLocaleString()}</b> points · reached wave ${run.wave} · best combo ${run.best || 0}</p>
      <p class="muted">${isHigh ? 'That is the best Arcade run yet.' : `High score: ${a.high.toLocaleString()} points.`} +${xp} XP</p>${lv}
      <div class="row-end"><button class="btn ghost" id="aoTitle">Title</button><button class="btn gold" id="aoAgain">Play again</button></div>`, 'victory');
    $('#aoTitle', o).onclick = () => { UI.closeOverlay(); Title.open(); };
    $('#aoAgain', o).onclick = () => { UI.closeOverlay(); this.start(); };
  }
};
