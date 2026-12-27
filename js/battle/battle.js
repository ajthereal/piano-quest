/* ==== BATTLE: one fight on the song's clock. The numbers live in rules.js ====
   The bard picks magic (or Attack) at any time; it is used for the next phrase that appears.
   Right notes make it work. Too few, and it fizzles: the gem comes back, but the turn is gone. */
'use strict';
/* the colour a guardian's second half brings over its land */
const MOODS = { meadow: '#2c0b48', bamboo: '#46082c', neon: '#14004c', coast: '#4a0a34', volcano: '#560606', frost: '#061c58', arcade: '#3c0048', castle: '#1c0030' };
const Battle = {
  active: false,
  start(wid, i, keep, arc, gentle) {
    if (!keep) this.gentle = !!gentle;   // "Try gentler": slower music, softer blows
    Play.stop();
    const w = worldById(wid), node = arc ? arc.node : w.nodes[i], e = ENEMIES[node.enemy], song = BAND_SONGS[node.boss ? w.songs.boss : w.songs.battle];
    // the node with this bard's reading dials and the song's meter
    const n = Object.assign({}, node, Reading.of(node), { meter: song.meter || 4 });
    this.w = w; this.i = i; this.n = n; this.e = e; this.active = true; this.ending = false; this.arc = arc || null;
    if (!keep) { Stats.add(this.gentle ? 'gentle' : 'start', n.id); Stats.add('input:' + (Stats.input() || 'none')); }
    const tok = this.tok = (this.tok || 0) + 1;
    this.later = (fn, ms) => setTimeout(() => { if (this.tok === tok && this.active) fn(); }, ms);
    this.song = song; this.bpm = arc ? arc.bpm : Math.round(n.bpm * (Store.d.tempo || 1) * (this.gentle ? 0.85 : 1));
    if (!keep || !this.key) this.key = pickKey(n, song);
    if (!keep) {
      // how many notes a phrase here really has: write a few and count
      let sum = 0; const form = song.form[0].chords, mode = song.mode === 'minor' ? 'minor' : 'major';
      for (let k = 0; k < 6; k++) {
        const chords = []; for (let c = 0; c < n.bars; c++) chords.push(readable(form[(k * n.bars + c) % form.length], mode));
        sum += Composer.compose({ tier: n.tier, level: n.level, hand: n.hand, meter: n.meter, key: this.key, bars: n.bars, chords, density: n.density, style: w.style, tries: 20 }).events.length;
      }
      this.level = arc ? Store.d.level : Math.min(Rules.levelAt(WORLDS, worldIndex(w.id), i), Prog.start() ? Store.d.level : Infinity);   // a bard who started further on meets foes of its own size
      this.maxHp = arc ? Math.round(sum / 6 * arc.phrases * Rules.heroAtk(this.level) * 1.05) : Rules.enemyHp(n, sum / 6, this.level);
      this.hp = this.maxHp; this.pMax = Hero.maxHp(); this.php = this.pMax;
      this.lossesHere = arc ? 0 : Store.d.losses[n.id] || 0;
      this.all = []; this.turn = 0; this.enraged = false; this.used = {}; this.missed = {};
      this.fx = { ward: 0, stun: 0, guard: 0 };
      if (!arc || arc.wave === 1) this.gems = Rules.GEMS_START;
      this.keyMem = {}; this.lastAcc = undefined; this.looked = ''; this.keyLine = ''; this.coachLine = ''; this.told = new Set(); this.read = 0; this.coachAt = -9;
    }
    this.guiding = false; this.holdUntil = this.firm = 0;
    this.queue = 'attack'; this.casting = null; this.combo = 0;
    Wake.req();
    const where = arc ? `Arcade · Wave ${arc.wave} · ${w.name}` : w.areas[n.area].name;
    UI.show(`<div class="screen battle${Stage.calm() ? ' calm' : ''}${n.boss ? ' boss-fight' : ''}${n.hand === 'A' || n.hand === 'B' ? ' two-hands' : ''}">
      <button class="btn small ghost b-pause" id="bPause" aria-label="Pause">${pxIcon('pause')}<span>Pause</span></button>
      <div class="plate b-hero"><div class="np-name"><b>${esc(Store.d.name)}</b> <small>Lv ${Store.d.level}</small></div>${arc ? `<div class="hearts" id="hearts">${Arcade.heartsHtml()}</div><div class="np-score num" id="score">${Arcade.run.score.toLocaleString()} points</div>` : '<div class="hpbar" id="pHp"><s></s><i></i></div><div class="np-sub num" id="pHpTxt"></div>'}<div class="auras" id="auras"></div></div>
      <div class="b-mid"><span class="area-name">${where}</span><div class="msg win" id="bMsg" aria-live="polite"></div></div>
      <div class="plate b-enemy"><div class="np-name"><b>${e.name}</b></div><div class="hpbar enemy" id="eHp"><s></s><i></i></div><div class="intent" id="intent"></div></div>
      ${UI.micChip()}
      <div class="arena" id="arena"></div>
      <div class="magic" id="magic"></div>
      <div class="spell win" id="spell">${spellHead()}<div class="staff-box" id="staffBox"></div></div>
      <div class="keys-box" id="keysBox"></div>
    </div>`, 'battle');
    $('#bPause').onclick = () => Play.abort('Take a breath. The enemy waits for you.');
    this.air = 0; this.held = 0; this.castAura = null; this.turnTok = 0;
    this.paint(); this.paintMagic();
    this.stage();
    if (!arc && (Lesson.replaying || !keep && this.newBard())) return this.guide();
    const news = !keep && !arc && this.cameOn && Reading.news ? Reading.news(w, i) : ''; this.cameOn = false;
    const intro = news || (this.gentle && !keep ? 'A gentler try: slower music and softer blows.' : keep ? 'The song plays on. Get ready!' : arc ? `Wave ${arc.wave}: ${e.name}${n.boss ? ', a guardian!' : '!'} ${this.bpm} beats per minute.` : n.boss ? `${e.name} blocks the way, twisted by noise!` : `${e.name} blocks the path!`);
    this.say(intro + (Mic.state !== 'on' && Store.d.keys !== 'always' && Store.d.input !== 'midi' && Store.d.input !== 'keys' ? ' Tap the mic button so I can hear your piano.' : ''));
    if (n.boss && !keep) this.enter();
    const ok = Play.start({
      def: { stage: n.stage, level: n.level, hand: n.hand, meter: n.meter, bars: n.bars, density: n.density, style: w.style, boss: n.boss, favour: Skill.tricky() },
      song, key: this.key, bpm: this.bpm, keyMem: this.keyMem, names: Store.d.names, finger: (Store.d.read || 1) <= 2 && n.level <= 2,
      onCast: rec => this.cast(rec),
      onJudge: (ev, g) => this.onNote(ev, g),
      onShow: rec => this.onShow(rec),
      onPhraseDone: (rec, s) => this.afterPhrase(rec, s),
      onBandStart: (sp, bar) => this.enemyTurn(sp, bar),
      onFail: msg => this.say(msg),
      onAbort: msg => this.pause(msg)
    });
    if (!ok) return;
    Play.keysVisible(); Stage.layout(); this.level_();
    if (!keep) this.walkIn();
  },
  walkIn() {
    const h = this.hero; if (!h) return;
    const x = h.x; h.x = Stage.worldX(0) - 30; h.moveTo(x, 900, 'walk');
  },

  /* ---- the very first fight starts with a lesson (js/learn/lesson.js) against a sleeping enemy, then the real thing ---- */
  newBard() {
    const d = Store.d;
    return !(d.seen && d.seen.fight) && !Object.keys(d.worlds || {}).some(k => Object.keys(d.worlds[k].beaten || {}).length);
  },
  guide() {
    const w = this.w, i = this.i, mon = this.mon; this.guiding = true;
    const done = () => {
      if (!this.guiding) return;
      this.guiding = false; this.active = false; Play.stop();
      if (Lesson.replaying) { Lesson.replaying = false; Practice.open('title'); return; }
      Store.d.seen = Object.assign({}, Store.d.seen, { fight: true }); Store.save(); Battle.start(w.id, i);
    };
    const snore = () => { if (!this.guiding) return; if (mon.sq < 1) FX.text('z z z', mon.x, mon.tall * mon.sq + 8, { color: 'cyan', size: 12, ms: 1500 }); this.later(snore, 1900); };
    mon.sq = 0.86;
    Lesson.begin(this, done); this.walkIn(); this.later(snore, 600);
  },

  /* ---- the picture: stage.js draws the world, this places it between the plates and the magic row ---- */
  stage() {
    const root = $('.battle'), arena = $('#arena'), w = this.w, n = this.n, e = this.e;
    const short = () => innerWidth > innerHeight && innerHeight < 560;
    this.hero = this.mon = this.pet = null;
    Stage.beat = () => Play.active && Band.playing ? Play.beat(performance.now()) : null;
    Stage.mount(root, {
      scene: w.id + Math.min(3, n.area + 1), watch: arena,
      // one scale per screen size, so the bard is the same size in every fight
      px: () => {
        const p = Math.min((short() ? arena.clientWidth : innerWidth) / 180, innerHeight / (short() ? 180 : innerHeight > innerWidth ? 300 : 270));
        // a tall guardian on a phone: a little smaller, so that no plate hides its face
        if (!this.mon || !n.boss && !this.longGrand() || !short() && !(innerHeight > innerWidth && innerWidth < 600)) return Math.max(1, p);
        const at = q => $(q).getBoundingClientRect(), a = at('#arena'), pl = at('.b-enemy'), above = short() && pl.right > a.left + a.width * 0.6 ? pl.bottom : at('#bMsg').bottom;
        const tall = ((short() ? a.bottom : Math.min(innerHeight * 0.45, this.room().most)) - above) / (this.mon.tall + 6);
        return Math.max(1, Math.min(p, tall));
      },
      centre: () => { if (!short()) return root.clientWidth / 2; const a = arena.getBoundingClientRect(); return a.left - root.getBoundingClientRect().left + a.width / 2; },   // a phone on its side: the scene is the left column
      onLayout: () => { this.sizeSheet(short()); this.place(); },
      groundAt: () => (arena.getBoundingClientRect().bottom - root.getBoundingClientRect().top - 4 * Stage.px) / root.clientHeight,
      onResize: () => { this.place(); Play.refit(); }
    });
    this.hero = Stage.actor('hero', { spr: heroBattleId(), fallback: Art.hero(), layer: 1 });
    this.mon = Stage.actor('mon', { spr: enemySpr(e), fallback: Art.monster(e.kind, e.c1, e.c2) }).noise(true); this.mon.strong = n.boss;
    this.pet = this.petHere() ? Stage.actor('pet', { spr: 'kitten' }) : null;
    this.place(); Stage.layout();
    if (this.enraged) this.phase2(true);
  },
  /* a guardian under half health: a short moment, then a second phase that lasts to the end. Calm effects: the tint and the plate only */
  phase2(again) {
    const mon = this.mon, calm = Stage.calm(), plate = $('.b-enemy'), name = plate && $('.np-name', plate);
    Stage.mood(MOODS[this.w.id] || MOODS.meadow, 0.5, again ? 0 : 1200);
    if (plate) { plate.classList.add('angry'); if (name && !$('.louder', name)) name.insertAdjacentHTML('beforeend', ' <span class="louder">Louder!</span>'); }
    if (calm) return;
    mon.quick = 1.5;
    Stage.prop('phase2', -1, g => {
      const b = Stage.b, beat = b !== null ? Math.max(0, 1 - (b % 1) * 2) : 0, cx = Stage.X(mon.x), cy = Stage.ground - Math.round(mon.tall * 0.5);
      const r = Math.round(Math.max(mon.wide, mon.tall) * 0.7) + Math.round(beat * 3) * 3;
      FX.light(g, '#ff2f7a', cx, cy, r, 0.55 + 0.45 * beat); FX.light(g, '#b03ad0', cx, cy, Math.round(r * 0.75), 0.8);
      for (let k = 0; k < 12; k++) {
        const u = (Stage.t / 2200 + k / 12) % 1, x = cx + Math.round((Actor.rnd(k + 5) - 0.5) * mon.wide * 2 + Math.sin(Stage.t / 300 + k) * 3);
        g.globalAlpha = Math.min(1, 2 * (1 - u)); g.fillStyle = RAMP.noise[k % 3]; g.fillRect(x, Stage.ground - Math.round(u * (mon.tall + 26)), 1 + (k & 1), 2);
      }
      g.globalAlpha = 1;
    });
    if (again) return;
    plate && plate.classList.add('crack');
    mon.flash('#ff4d6d', 400).hop(8, 420); Stage.shake(4, 500); FX.burst(mon); this.hero.lunge(-14, 800); this.hero.play('hurt');
    FX.add('fx', 800, (g, p) => { const c = FX.point(mon); g.globalAlpha = 1 - p; g.fillStyle = RAMP.noise[1]; FX.ring(g, Stage.X(c.x), Stage.Y(c.h), Math.round(12 + p * 190), Math.round(9 + p * 120), 3); g.fillStyle = RAMP.noise[2]; FX.ring(g, Stage.X(c.x), Stage.Y(c.h), Math.round(p * 160), Math.round(p * 100), 2); g.globalAlpha = 1; });
  },
  /* the sheet is the point of the game: as tall as the screen allows, and never under the smallest readable height.
     A tall guardian's head may go up behind the top edge to leave the music its room */
  sizeSheet(short) {
    const root = $('.battle'), box = $('#staffBox'); if (!root || !box || !this.n) return;
    const { H, keys, magic, chrome, grand, least, rest } = this.room(), phone = innerHeight > innerWidth && innerWidth < 600;
    let h;
    if (short) h = Math.max(grand ? keys > 70 ? 116 : 130 : 96, H - magic - keys - chrome - 24);   // a phone on its side: the music has its own column
    else {
      const top = $('#arena').offsetTop, hero = top + ((this.hero ? this.hero.tall : 44) + 6) * Stage.px;   // the bard never goes under a plate
      const mon = top + ((this.mon ? this.mon.tall : 64) + 8) * Stage.px;
      const floor = Math.max(hero, phone ? Math.min(mon, H * (this.n.boss ? 0.45 : 0.38)) : mon), cap = phone ? H : H * (grand ? 0.36 : 0.3);
      h = Math.min(Math.max(least, Math.min(cap, H - floor - rest)), H - hero - rest);
    }
    root.style.setProperty('--staffh', Math.round(h) + 'px');
  },
  /* four bars for two hands on an upright phone: the page breaks into two rows, and the two on the scene get smaller */
  longGrand() { const n = this.n; return innerHeight > innerWidth && innerWidth < 600 && (n.hand === 'A' || n.hand === 'B') && n.bars >= 4 && n.stage < 4; },
  /* what the parts under the scene need, the smallest readable sheet (least), and how far down the scene may reach then (most) */
  room() {
    const box = $('#staffBox'), H = $('.battle').clientHeight, chrome = $('#spell').offsetHeight - box.offsetHeight, keys = $('#keysBox').offsetHeight, magic = $('#magic').offsetHeight, grand = this.n.hand === 'A' || this.n.hand === 'B';
    // two hands on an upright phone: the reader comes first. A long line needs room for two rows of two staves
    const phone = innerHeight > innerWidth && innerWidth < 600;
    const least = grand && phone ? (this.longGrand() ? 276 : 170) : (grand ? keys ? 202 : 230 : keys ? 160 : 190) * Math.min(1, H / 820), rest = magic + keys + chrome + 34;
    return { H, keys, magic, chrome, grand, least, rest, most: H - rest - least };
  },
  /* where the two stand. No name plate may cover a face, however tall it is */
  place() {
    const a = $('#arena'); if (!a || !this.mon) return;
    const root = $('.battle').getBoundingClientRect(), r = a.getBoundingClientRect(), x0 = Stage.worldX(r.left - root.left), W = r.width / Stage.px;
    const half = this.mon.wide / 2, plate = $('.b-enemy').getBoundingClientRect(), head = r.bottom - (this.mon.tall + 4) * Stage.px;
    let mx = Math.min(W - half - 3, W * 0.75);
    if (head < plate.bottom && plate.left > r.left + r.width / 2) mx = Math.min(mx, (plate.left - r.left) / Stage.px - half - 2);
    const hx = Math.max(44, Math.min(W * 0.24, mx - half - 22));
    this.mon.x = x0 + mx; if (this.hero.mv) this.hero.mv.to = x0 + hx; else this.hero.x = x0 + hx;
    if (this.pet) this.pet.x = x0 + hx - 29;
  },
  /* a guardian: the camera finds it first, then its name */
  enter() {
    Stage.cam.x = 240 + Math.min(90, Stage.w * 0.25); Stage.pan(240, 1700);
    const c = document.createElement('div'); c.className = 'name-card'; c.innerHTML = `<small>Guardian</small><b>${this.e.name}</b>`;
    $('#arena').appendChild(c); this.after(2300, () => c.remove());
    Stage.shake(2, 500);
  },
  /* view timers: dropped when another battle starts */
  after(ms, fn) { const tok = this.tok; setTimeout(() => { if (this.tok === tok && UI.screen === 'battle') fn(); }, ms); },
  /* how busy the band plays: 0 calm, 1 normal, 2 enemy under half, 3 guardian enraged */
  level_(n) { if (Band.level) Band.level(n !== undefined ? n : this.enraged ? 3 : this.hp < this.maxHp / 2 ? 2 : 1); },
  /* a pitched sound makes the mic stop listening for a moment, so none while the player's notes are due */
  sfx(name) {
    if (Mic.state === 'on' && Play.active) { const sp = Play.plan.bars[Math.floor(Play.beat(performance.now()) / Play.meter)]; if (sp && sp.mode !== 'band') return; }
    Snd.fx(name);
  },
  petHere() { return Prog.knows('heal'); },
  /* hold: small talk waits so long. firm: everything waits, this one must be read */
  say(t, hold, firm) {
    const m = $('#bMsg'); if (!m || !firm && performance.now() < (this.firm || 0)) return;
    this.firm = firm ? performance.now() + firm : 0;
    if (hold) this.holdUntil = performance.now() + hold; else if (performance.now() < this.holdUntil && this.chatter) return;
    if (!hold) this.holdUntil = 0;
    m.textContent = t;
  },
  /* small talk: it waits while a coaching line is being read */
  chat(t) { this.chatter = true; this.say(t); this.chatter = false; },

  /* ---- what is on the name plates ---- */
  intent() { return this.fx.stun > 0 ? 'dizzy' : this.arc ? '' : Rules.intent(this.n, this.i, this.turn); },
  /* what the plate says about it: only what the player can act on or enjoy. An ordinary attack needs no words */
  intentLine(k) { return this.hp <= 0 ? '' : k === 'big' ? pxIcon('bang') + 'BIG attack next!' : k === 'dizzy' ? pxIcon('star') + 'Dizzy' : ''; },
  setBar(id, v, max) {
    const b = $('#' + id); if (!b) return;
    const w = Math.max(0, Math.min(100, 100 * v / max)) + '%';
    b.querySelector('i').style.width = w; b.querySelector('s').style.width = w;   // the white <s> follows later: a chip falling off
  },
  paint() {
    this.setBar('eHp', this.hp + (this.air || 0), this.maxHp);
    const ph = $('#pHp'); if (ph) { this.setBar('pHp', this.php, this.pMax); ph.classList.toggle('low', this.php < this.pMax * 0.35); $('#pHpTxt').textContent = this.php + ' / ' + this.pMax; }
    const it = $('#intent'), k = this.intent();
    if (it) { it.className = 'intent ' + k; it.innerHTML = this.intentLine(k); }
    const au = $('#auras'); if (au) au.innerHTML = (this.fx.ward ? `<span>${pxIcon('shield')}Shield${this.fx.ward > 1 ? ' x' + this.fx.ward : ''}</span>` : '') + (this.fx.guard ? `<span>${pxIcon('shield')}Half hurt x${this.fx.guard}</span>` : '');
    if (this.hero) this.hero.aura(this.fx.ward ? 'shield' : this.castAura);
  },
  cost(id) { return this.arc && id === 'heal' ? 2 : MAGIC[id].cost; },
  paintMagic() {
    const box = $('#magic'); if (!box) return;
    const song = Prog.song(), ids = ['attack', 'heal', 'shield'].concat(song ? [song] : []);
    const look = { note: 'green', heart: 'danger', shield: '', star: 'gold' };
    let gems = ''; for (let k = 0; k < Rules.GEMS_MAX; k++) gems += pxIcon(k < this.gems ? 'gem' : 'gemOff');
    box.innerHTML = `<span class="gems plate" aria-label="${this.gems} gems">${gems}</span>` + ids.map(id => {
      const m = MAGIC[id], open = Prog.knows(id), c = this.cost(id), can = open && this.gems >= c;
      return `<button class="btn mg ${look[m.icon]}${this.queue === id ? ' next' : ''}${this.casting === id ? ' now' : ''}${open ? can ? '' : ' poor' : ' locked'}" data-m="${id}">${pxIcon(open ? m.icon : 'lock')}<b>${m.name}</b>${open && c ? `<span class="cost">${pxIcon('gem').repeat(c)}</span>` : ''}</button>`;
    }).join('');
    $$('.mg', box).forEach(b => b.addEventListener('pointerdown', ev => { ev.preventDefault(); this.choose(b.dataset.m); }));
  },
  choose(id) {
    if (!this.active || this.ending) return;
    const m = MAGIC[id];
    if (!Prog.knows(id)) { const o = m.open, w = worldById(o[0]), n = w.nodes.find(x => x.id === o[1]); this.say(`${m.name} is still locked. Beat ${ENEMIES[n.enemy].name} in ${w.name} to learn it.`); return; }
    if (this.gems < this.cost(id)) { this.say(`${m.name} needs ${this.cost(id)} ${this.cost(id) > 1 ? 'gems' : 'gem'}. Play an Attack with every note right to win one.`); return; }
    this.queue = this.queue === id ? 'attack' : id;
    this.sfx('tap'); this.paintMagic();
    this.say(this.queue === 'attack' ? 'Next: Attack.' : `Next: ${m.name}. ${m.about}`);
  },
  /* a phrase is about to appear: the chosen magic goes into it */
  cast(rec) {
    let id = this.queue; if (this.gems < this.cost(id)) id = 'attack';
    this.gems -= this.cost(id); rec.magic = id; rec.label = id === 'attack' ? '' : MAGIC[id].name;
    this.casting = id; this.queue = 'attack'; this.paintMagic();
    this.after(0, () => Stage.layout());   // the new phrase may need a taller sheet (two staves)
    const sp = $('#spell'); if (sp) sp.dataset.magic = MAGIC[id].icon;
    return MAGIC[id].soft ? { soft: MAGIC[id].soft } : null;
  },
  recOf(ev) { return Play.plan.phrases.find(r => r.evs.indexOf(ev) >= 0) || {}; },
  onShow(rec) {
    const ph = rec.ph, id = rec.magic || 'attack', n = ph.events.length;
    const hands = ph.clef === 'bass' ? ', left hand' : ph.clef === 'grand' ? ', both hands' : '';
    const sig = ph.key + ph.clef, look = Coach.look(ph);
    if (id !== 'attack' && Play.view === 'page') this.say(`${MAGIC[id].name}! Get ${MAGIC[id].after ? `${Rules.need(n, Store.d.challenge)} of ${n} notes right to make it work` : `the ${n} notes right`}.`);
    else if (this.looked !== sig) {   // a new key or a new hand: where to start, then the key
      this.say(look.start + '.', 4000); this.keyLine = this.looked.slice(0, ph.key.length) !== ph.key && KEYS[ph.key].sig ? look.key + '.' : ''; this.looked = sig;
    } else if (this.keyLine) { this.say(this.keyLine, 4000); this.keyLine = ''; }
    else if (Play.view === 'page') this.chat(`Your turn! ${n} notes in ${keyLabel(ph.key)}${hands}.`);
    // the bard plays along on the song's beat while the phrase runs
    this.hero.play('cast', { beat: true });
    if (this.pet && MAGIC[id].after && MAGIC[id].after.heal) this.pet.play('cast', { beat: true });
    this.castAura = id === 'attack' ? null : id === 'heal' ? 'heal' : 'song';
    Stage.dim(id === 'attack' ? 0 : GREAT_SONGS.indexOf(id) >= 0 ? 0.55 : 0.3, 500);
    this.paint(); Stage.layout();
  },
  onNote(ev, g) {
    this.all.push(ev);
    if (g === 'miss' || g === 'wrong') ev.midis.forEach(m => { this.missed[m] = (this.missed[m] || 0) + 1; });
    const id = this.recOf(ev).magic || 'attack', m = MAGIC[id];
    if (g === 'miss' || g === 'wrong') { this.combo = 0; this.paintCombo(); FX.dud(this.hero); return; }
    this.combo++;
    if (this.arc) Arcade.scoreNote(g, this.combo);
    const dmg = Rules.noteHit(Store.d.level, g, this.combo, m.dmg);
    if (dmg) { this.hp = Math.max(0, this.hp - dmg); this.air += dmg; }
    if (id === 'attack') {   // fired at once
      if (dmg) FX.bolt(this.hero, this.mon, { kind: g === 'octave' ? 'half' : g, onHit: () => this.impact(dmg, g) });
      if (this.hero.anim !== 'cast') this.hero.play('cast_release');
    } else {   // magic: the notes gather and go out together at the end
      this.held += dmg; FX.gather(this.hero, id);
      FX.hit({ x: this.hero.x + 16, h: this.hero.tall * 0.5 }, 0, SONG_RAMP[id]);
    }
    this.paintCombo();
    if (g === 'octave' && ev.message) this.say(ev.message);
    if (this.combo >= 5 && this.combo % 5 === 0) { FX.text(this.combo + ' combo!', this.hero.x, this.hero.tall + 14, { color: 'gold', size: 12 }); FX.spray(this.hero.x, 24, RAMP.gold, 8 + Math.min(this.combo, 20), 90, 600, { type: 1, g: 20 }); }
    this.checkWin();
  },
  paintCombo() {
    const c = $('#combo'); if (!c) return;
    c.textContent = this.combo > 1 ? this.combo + ' combo!' + (this.arc && Arcade.mult(this.combo) > 1 ? ' x' + Arcade.mult(this.combo) : '') : '';
    c.style.setProperty('--n', Math.min(this.combo, 20));
    c.classList.remove('bump'); void c.offsetWidth; if (this.combo > 1) c.classList.add('bump');
  },
  /* a note lands on the monster */
  impact(dmg, g, size) {
    const big = g === 'perfect';
    this.air = Math.max(0, this.air - dmg); this.paint();
    Stage.freeze(size > 1 ? 90 : big ? 55 : 32); Stage.shake(size > 1 ? 4 : big ? 2 : 1, size > 1 ? 260 : 100);
    FX.hit(this.mon, size || (big ? 1 : 0), big ? 'gold' : g === 'half' || g === 'octave' ? 'orange' : 'cyan');
    this.mon.play('hurt').lunge(size > 1 ? 10 : big ? 6 : 4, 170).flash('#ffffff', big ? 55 : 35);
    this.damage(dmg, big ? 'gold' : g === 'half' || g === 'octave' ? 'orange' : 'white', size > 1 ? 18 : big ? 14 : 11);
    this.sfx(size > 1 ? 'big' : 'hit');
  },
  /* damage numbers stand beside the head, never on the face. Hits close together add up into one growing number;
     after a pause the next one takes the other side */
  damage(n, color, size) {
    const now = performance.now(), last = this.num;
    if (last && now - last.at < 400 && FX.list.indexOf(last.e) >= 0) {
      last.at = now; last.sum += n; last.e.str = last.sum; last.e.t = 90; last.e.size = Math.max(last.e.size, size, 14); if (color === 'gold') last.e.color = color;
      return;
    }
    const mon = this.mon, a = $('#arena').getBoundingClientRect(), edge = Stage.worldX(a.right - $('.battle').getBoundingClientRect().left);
    const off = mon.wide / 2 + 9, side = this.numSide = -(this.numSide || 1), x = side > 0 && mon.x + off + 14 < edge ? mon.x + off : mon.x - off;
    this.num = { at: now, sum: n, e: FX.text(n, x, Math.min(mon.tall, 84) * 0.8, { color, size, ms: 950 }) };
  },
  /* the gathered magic goes out: at the end of its phrase, or at once when it finishes the enemy off */
  release(id, worked) {
    const dmg = this.held, m = MAGIC[id], a = m.after || {}; this.held = 0; this.castAura = null;
    if (id === 'attack') return;
    this.hero.play('cast_release');
    if (!worked) {   // the notes fall; what each one already did to the enemy stays done
      FX.fizzle(this.hero, 8); FX.text('Fizzle...', this.hero.x, this.hero.tall + 8, { color: 'grey', size: 12 }); Stage.dim(0, 500);
      if (dmg) { this.air -= dmg; this.after(200, () => this.damage(dmg, 'grey', 11)); }
      return;
    }
    if (a.heal) { FX.heal(this.hero); if (!m.dmg) FX.rise(); }
    if (a.ward) FX.dome(this.hero, 800);
    let wait = 0;
    if (GREAT_SONGS.indexOf(id) >= 0) { wait = FX.song(id, this.hero, this.mon); FX.text(m.name, this.hero.x + 30, this.hero.tall + 22, { color: 'gold', size: 13, ms: 1300 }); this.sfx('spell'); }
    if (m.dmg) FX.release(this.mon, () => { if (dmg) FX.after(Math.max(0, wait - 260), () => this.impact(dmg, 'perfect', 2)); }, SONG_RAMP[id]);
    this.after(wait + 450, () => Stage.dim(0, 500));
  },
  checkWin() {
    if (this.hp <= 0 && !this.ending) { this.ending = true; if (this.casting && this.casting !== 'attack') this.release(this.casting, true); this.later(() => this.victory(), this.held || this.air ? 750 : 450); }
    return this.ending;
  },
  /* the magic of a phrase works or fizzles. Returns what to tell the player */
  resolve(id, s) {
    const m = MAGIC[id], a = m.after;
    if (this.pet) this.pet.play('idle');
    if (!a) { this.release(id, true); return ''; }
    if (!Rules.works(s, Store.d.challenge)) {
      this.gems = Math.min(Rules.GEMS_MAX, this.gems + this.cost(id)); this.release(id, false); this.sfx('miss');
      return `${m.name} fizzled: ${Math.round(s.hits)} of ${s.n} notes, it needed ${Rules.need(s.n, Store.d.challenge)}. You get ${this.cost(id) > 1 ? 'the gems' : 'the gem'} back.`;
    }
    const say = [];
    if (a.heal) {
      if (this.arc) { if (Arcade.run.hearts < 3) { Arcade.run.hearts++; const h = $('#hearts'); if (h) h.innerHTML = Arcade.heartsHtml(); say.push('a heart is back'); } else say.push('your hearts are already full'); }
      else { const hp = Math.min(this.pMax - this.php, Rules.healHp(this.pMax, a.heal, s.hits / s.n)); this.php += hp; if (hp) FX.text('+' + hp + ' HP', this.hero.x, this.hero.tall + 6, { color: 'green', size: 13, ms: 1200 }); say.push(hp ? `${hp} HP back` : 'your HP was already full'); }
    }
    if (a.ward) { this.fx.ward = Math.max(this.fx.ward, a.ward); say.push(a.ward > 1 ? `the next ${a.ward} attacks cannot touch you` : 'the next attack is blocked'); }
    if (a.stun) { this.fx.stun = Math.max(this.fx.stun, a.stun); say.push(`${this.e.name} loses ${a.stun} turns`); }
    if (a.guard) { this.fx.guard = a.guard; say.push(`the next ${a.guard} attacks hurt half as much`); }
    this.release(id, true);
    this.after(60, () => this.sfx(a.heal ? 'heal' : 'spell'));
    if (this.pet) this.pet.play('cheer', { once: true });
    this.used[id] = (this.used[id] || 0) + 1;
    return `${m.name} works: ${say.join(', and ')}!`;
  },
  afterPhrase(rec, s) {
    if (!this.active) return;
    const id = rec.magic || 'attack';
    const prob = Play.problem(s);
    if (prob) { this.gems = Math.min(Rules.GEMS_MAX, this.gems + this.cost(id)); this.casting = null; this.castAura = null; FX.drop(); Stage.dim(0, 400); this.hero.play('idle'); this.paint(); this.paintMagic(); this.say(prob, 0, 6000); return; }
    this.lastAcc = s.acc;
    const full = s.n > 0 && s.g.perfect + s.g.good === s.n;
    if (this.arc) {
      if (full) Arcade.add(50 * s.n);
      if (s.n > 0 && s.acc < 0.5 && !this.ending) { if (this.fx.ward) { this.fx.ward--; this.blocked(); this.say('Your shield saved a heart!'); } else Arcade.loseHeart(); }
    }
    if (this.ending) return;
    const magicSaid = this.resolve(id, s);
    let gem = false;
    if (full) {
      if (id === 'attack' && this.gems < Rules.GEMS_MAX) { this.gems++; gem = true; FX.text('+1 gem', this.hero.x, this.hero.tall + 6, { color: 'green', delay: 150 }); this.after(150, () => this.sfx('gem')); }
      if (MAGIC[id].dmg) {
        const bonus = Rules.fullBonus(Store.d.level, s.n, MAGIC[id].dmg); this.hp = Math.max(0, this.hp - bonus); this.air += bonus;
        FX.after(230, () => { FX.text('Full combo!', this.mon.x, Math.min(this.mon.tall, 80) + 20, { color: 'gold', size: 12, ms: 1100 }); this.impact(bonus, 'perfect', 2); }); this.after(260, () => this.sfx('star'));
      }
    }
    this.casting = null; this.paint(); this.paintMagic();
    if (this.checkWin()) return;
    // the coach: after a slip or a lovely phrase, never twice in a row and never the same line twice
    const tip = Coach.after(rec, s), k = ++this.read, worth = s.n > 0 && (!full || k % 3 === 0 || s.n >= 8);
    if (worth) this.coachLine = tip;
    if (magicSaid) this.say(magicSaid, 3000);
    else if (worth && k - this.coachAt >= 2 && !this.told.has(tip) && !(full && gem)) { this.coachAt = k; this.told.add(tip); this.say(tip, 4500); }
    else if (Play.view === 'page' || gem) this.chat(full ? `Every note right!${gem ? ' You win a gem.' : ''}` : `${Math.round(s.hits)} of ${s.n} notes.`);
    if (Play.view === 'page') this.hero.anim === 'cast' && this.hero.play('idle');
    if (this.n.boss && !this.enraged && this.hp < this.maxHp / 2) { this.enraged = true; if (Rules.intent(this.n, this.i, this.turn) !== 'big') this.turn++; this.say(`${this.e.name} gets LOUDER! Half way there.`, 3000); this.phase2(); }
    this.level_();
  },
  /* the band takes the song: the enemy attacks, and the blow lands exactly on a beat */
  enemyTurn(sp, bar) {
    if (!this.active || this.arc) return;
    if (sp.intro) { this.later(() => this.hint(), 1500); return; }
    const kind = this.intent(), big = kind === 'big', tok = this.tok, turn = ++this.turnTok;
    const meter = sp.meter || 4, hit = bar * meter + (sp.attack || 2), msb = Play.msb, fly = (big ? 400 : 300) / msb;
    const at = (beat, fn) => Play.at(beat, () => { if (this.tok === tok && this.turnTok === turn && this.active && !this.ending) fn(); });
    // wind up: a BIG one is announced as soon as the band starts
    at(big ? bar * meter : hit - 1, () => {
      if (kind === 'dizzy') { this.fx.stun--; this.say(`${this.e.name} is dizzy and misses the turn!`); FX.text('Dizzy', this.mon.x, Math.min(this.mon.tall, 90) + 6, { color: 'gold', size: 12 }); this.paint(); return; }
      this.turn++;
      this[big ? 'say' : 'chat'](big ? `Watch out! ${this.e.name} is filling up with noise...` : `${this.e.name} attacks!`);
      if (big) { const ms = (hit - Play.beat(performance.now())) * msb; FX.charge(this.mon, Math.max(200, ms - 300)); this.mon.flash('#ff4dc4', 160).hop(8, 300); FX.text('!', this.mon.x, Math.min(this.mon.tall, 90) + 6, { color: 'red', size: 20, ms: Math.max(400, ms - 200) }); }
      else this.mon.lunge(5, 320);
    });
    if (kind === 'dizzy') return;
    at(hit - fly, () => {
      this.mon.play('attack').lunge(big ? -22 : -12, 420);
      if (big) FX.wave(this.mon, this.hero, null, 400);
      else for (let i = 0; i < 3; i++) FX.bolt({ x: this.mon.x - this.mon.wide * 0.4, h: 18 + i * 9 }, this.hero, { kind: 'half', ramp: 'noise', ms: 300 - i * 25, delay: i * 25 });
    });
    at(hit, () => this.land(big));
  },
  blocked() {
    FX.dome(this.hero, 650); FX.text('Blocked!', this.hero.x, this.hero.tall + 6, { color: 'cyan', size: 13 });
    Stage.freeze(60); this.sfx('block');
  },
  land(big) {
    const dmg = Rules.enemyHit({ part: Rules.hitPart(this.n, this.i), level: this.level, acc: this.lastAcc, big, enraged: this.enraged, guard: this.fx.guard > 0, challenge: this.gentle ? 'gentle' : Store.d.challenge, losses: this.lossesHere });
    if (this.fx.guard) this.fx.guard--;
    if (this.fx.ward) {
      this.fx.ward--; this.blocked();
      if (big) { this.fx.stun = Math.max(this.fx.stun, 1); this.say(`Your shield bounces the blast back. ${this.e.name} is dizzy!`); this.mon.play('hurt').lunge(8, 260); FX.hit(this.mon, 2, 'cyan'); } else this.say('Your shield blocks it.');
      this.paint(); return;
    }
    this.php = Math.max(0, this.php - dmg);
    this.hurtHero('-' + dmg, big);
    this[big ? 'say' : 'chat'](big ? `${this.e.name} lets out a HUGE blast of noise!` : `${this.e.name} hits you!`);
    this.paint();
    if (this.php <= 0) { this.ending = true; this.later(() => this.defeat(), 600); return; }
    this.later(() => this.hint(), 900);
  },
  hurtHero(label, big) {
    Stage.freeze(big ? 110 : 55); Stage.shake(big ? 7 : 3, big ? 480 : 220);
    if (big) Stage.flash('#ff7ad9', 260);
    FX.slash(this.hero);
    this.hero.play('hurt').lunge(big ? -12 : -6, 280).flash('#ff4d6d', 110);
    if (this.pet) this.pet.play('hurt', { once: true });
    FX.text(label, this.hero.x, this.hero.tall * 0.8, { color: 'red', size: big ? 16 : 13, ms: 1100 });
    this.sfx('hurt');
  },
  /* one short reminder at the moment it helps */
  hint() {
    if (this.ending || this.queue !== 'attack') return;
    if (this.php < this.pMax * 0.45 && Prog.knows('heal') && this.gems >= 1) { this.say('Your HP is low. Tap Heal, then play its notes!'); this.glow('heal'); }
    else if (this.intent() === 'big' && Prog.knows('shield') && this.gems >= 1 && !this.fx.ward) { this.say('A BIG attack is coming. Tap Shield to block it!'); this.glow('shield'); }
  },
  glow(id) { const b = $(`.mg[data-m="${id}"]`); if (b) b.classList.add('tip'); },
  halt() { this.active = false; Play.stop(); this.level_(0); },
  pause(msg) {
    if (!this.active) return;
    if (this.casting && this.casting !== 'attack') this.gems = Math.min(Rules.GEMS_MAX, this.gems + this.cost(this.casting));   // the phrase was cut off
    this.halt();
    if (this.ending) { if (this.hp <= 0) { this.active = true; this.victory(); } else { this.active = true; this.defeat(); } return; }
    const o = UI.overlay(`<h2>Paused</h2><p>${esc(msg || 'The battle is paused.')}</p><div class="pa-vol"><label>Music</label>${Volume.slider('musicVol')}<label>Sounds</label>${Volume.slider('sfxVol')}</div><div class="menu mid"><button class="btn gold" id="paGo">Keep fighting</button><button class="btn" id="paMagic">How magic works</button><button class="btn ghost" id="paCalm">Calm effects: ${Store.d.calm ? 'on' : 'off'}</button><button class="btn ghost" id="paMap">${this.arc ? 'End run' : 'Leave the battle'}</button></div>`);
    Volume.bind(o);
    $('#paCalm', o).onclick = () => { Store.d.calm = !Store.d.calm; Store.save(); $('#paCalm', o).textContent = 'Calm effects: ' + (Store.d.calm ? 'on' : 'off'); $('.battle').classList.toggle('calm', Stage.calm()); };
    $('#paMap', o).onclick = () => { Stats.add('quit', this.n.id); Stats.send(); this.guiding = false; UI.closeOverlay(); if (Lesson.replaying) { Lesson.replaying = false; Practice.open('title'); } else if (this.arc) Arcade.over(); else MapScreen.open(this.w.id); };
    $('#paMagic', o).onclick = () => MagicBook.open(() => { this.active = true; this.casting = null; this.pause(msg); });
    $('#paGo', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i, !this.guiding, this.arc); };
  },
  /* the note missed most in this battle, in plain words */
  trickyLine() {
    const m = Object.keys(this.missed).sort((a, b) => this.missed[b] - this.missed[a])[0];
    return m && this.missed[m] >= 2 ? `The trickiest note was ${midiName(+m)}.` : '';
  },
  victory() {
    if (!this.active) return;
    this.halt();
    Stats.add('win', this.n.id); Stats.send();
    const w = this.w, n = this.n, d = Store.d, wd = Store.wd(w.id), first = !wd.beaten[n.id];
    this.freed();
    if (this.arc) { Arcade.cleared(); return; }
    Music.play(SONGS.win);
    const st = new Judge(1).stats(this.all), stars = st.acc >= 0.9 ? 3 : st.acc >= 0.72 ? 2 : 1;
    const xp = Rules.xpFor(n, worldIndex(w.id), first);
    wd.beaten[n.id] = true; wd.stars[n.id] = Math.max(wd.stars[n.id] || 0, stars); delete d.losses[n.id];
    // three fights read with ease, mostly without printed names: harder music is offered, never forced
    const clean = st.n >= 12 && (st.g.perfect + st.g.good) / st.n >= 0.93 && this.all.filter(e => e.named).length <= st.n * 0.2;
    d.easy = clean ? (d.easy || 0) + 1 : 0; const offer = d.easy >= 3 && Reading.of(n).level < 6 && Reading.level() < 6;
    const up = Hero.gain(xp), lv = up ? `<p class="lvup">Level up! ${esc(d.name)} is now level ${d.level}: more HP and stronger notes.</p>` : '';
    Store.save();
    const tok = this.tok;
    if (lv) setTimeout(() => { if (this.tok === tok) Music.play(SONGS.levelup); }, 1600);
    if (n.boss) this.after(1100, () => this.hero.play('bow', { once: true }));
    setTimeout(() => {
      if (this.tok !== tok) return;
      const right = st.g.perfect + st.g.good, inTime = Math.max(0, right - st.early - st.late);
      const slips = this.hardest(), line = !slips && this.coachLine || ['', 'You got through it. Slow and steady works.', 'Good reading. It gets easier each time.', 'That was clean reading.'][stars];
      const next = w.nodes[this.i + 1];
      const card = () => {
      const o = UI.overlay(`<h2>Victory!</h2><p>${this.e.name} ${first ? 'shakes off the noise and joins your choir!' : 'stops making noise and hums along.'}</p>
        <p class="rc-top">${UI.starsHtml(stars)} <b>+${xp} XP</b></p>
        <div class="rc-body"><div><p>You read ${st.n} notes, ${right} right, ${inTime} in time.</p><p class="rc-coach">${esc(line)}</p></div>${slips}</div>${lv}${offer ? '<div class="rc-offer"><p>Three fights read with ease. Ready for harder music?</p><button class="btn small" id="vUp">Harder music</button></div>' : ''}
        <div class="row-end mid wrapit"><button class="btn ghost" id="vOk">Road</button><button class="btn" id="vAgain">Again</button>${Share.can() ? '<button class="btn" id="vShare">Share</button>' : ''}<button class="btn gold" id="vNext">${n.boss ? 'Continue' : next ? 'Next battle' : 'Onward'}</button></div>`, 'victory result');
      const road = () => { UI.closeOverlay(); MapScreen.open(w.id); }, sh = $('#vShare', o);
      if (sh) sh.onclick = () => { Snd.fx('tap'); Share.won(w, n, stars, card); };
      this.dial('#vUp', o, 1, 'Good. The music ahead is a little harder now. Settings can change it back.');
      $('#vAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(w.id, this.i); };
      $('#vOk', o).onclick = () => { if (!n.boss) return road(); this.freedLand(w, stars, xp, lv, first); };
      $('#vNext', o).onclick = () => {
        if (n.boss) return this.freedLand(w, stars, xp, lv, first);
        // new magic and guardians have their own moment on the road
        if (!next || next.boss || Prog.newMagic().length) return road();
        UI.closeOverlay(); Store.d.at = { w: w.id, n: this.i + 1 }; Store.save(); this.cameOn = true; Battle.start(w.id, this.i + 1);
      };
      }; card();
    }, n.boss ? 2400 : 1700);
  },
  /* one step up or down in reading level, from the result card */
  dial(id, o, step, said) {
    const b = $(id, o); if (!b) return;
    b.onclick = () => { Snd.fx('tap'); Stats.add(step < 0 ? 'easier' : 'harder', this.n.id); Store.d.read = Math.max(1, Math.min(6, Reading.level() + step)); Store.d.easy = 0; Store.save(); b.parentNode.innerHTML = `<p class="ok">${said}</p>`; };
  },
  freedLand(w, stars, xp, lv, first) {
    const sc = SCENES[w.id] && SCENES[w.id].freed, go = () => Chapter.freed(w, stars, xp, lv);
    if (sc && first) { UI.closeOverlay(); Scene.mark(w.id, 'freed'); Scene.play(sc, { w, freed: true }, go); } else { UI.closeOverlay(); go(); }
  },
  /* the note that slipped most, written the way it looks in the music */
  hardest() {
    const m = Object.keys(this.missed).sort((a, b) => this.missed[b] - this.missed[a])[0];
    return m ? `<div class="rc-note">${Staff.single(+m)}<span>Look out for <b>${midiName(+m)}</b></span></div>` : '';
  },
  /* the noise bursts off, and a friend lands */
  freed() {
    const mon = this.mon;
    this.air = this.held = 0; this.castAura = null; this.paint(); this.paintCombo(); FX.drop();
    Stage.dim(0, 300); Stage.freeze(150);
    if (this.n.boss) {   // the second phase clears to daylight in one breath
      mon.quick = 0; Stage.remove('phase2'); Stage.mood('#fff0c0', Stage.calm() ? 0.12 : 0.22, 1400, 'screen');
      const p = $('.b-enemy'); if (p) { p.classList.remove('angry', 'crack'); const l = $('.louder', p); if (l) l.remove(); }
    } Stage.flash('#ffffff', 280); Stage.shake(4, 400);
    mon.noise(false).play('idle'); FX.burst(mon); this.sfx('big');
    this.hero.play('cast_release');
    this.after(200, () => { mon.hop(26, 460); FX.notes(mon, 9); });
    this.after(750, () => { mon.hop(14, 340); FX.text('Friend!', mon.x, Math.min(mon.tall, 96) + 14, { color: 'gold', size: 14, ms: 1200 }); this.sfx('star'); });
    if (this.pet) this.pet.play('cheer');
    if (this.n.boss) { FX.confetti(); this.after(700, () => FX.confetti()); }
  },
  defeat() {
    if (!this.active) return;
    this.halt();
    Stats.add('lose', this.n.id); Stats.send();
    const n = this.n, d = Store.d, c = this.lossesHere + 1; d.losses[n.id] = c; Store.save();
    Music.play(SONGS.lose);
    this.castAura = null; this.held = 0; this.fx.ward = 0; this.paint(); FX.drop();
    this.hero.play('hurt'); Stage.dim(0.55, 900);
    this.after(350, () => { this.hero.play('kneel', { hold: true }); FX.spray(this.hero.x, 3, RAMP.grey, 10, 40, 500, { g: 40 }); });
    if (this.pet) this.pet.play('hurt', { hold: true });
    const left = Math.max(1, Math.round(100 * this.hp / this.maxHp)), tok = this.tok;
    const tip = Prog.knows('heal') && !this.used.heal ? 'Next time, tap Heal when your HP gets low.' : Prog.knows('shield') && !this.used.shield && Rules.intent(n, this.i, 2) === 'big' ? 'Next time, use Shield when you see "BIG attack next!".' : this.trickyLine() || 'Playing in time hits harder than playing fast.';
    setTimeout(() => {
      if (this.tok !== tok) return;
    const o = UI.overlay(`<h2>${left <= 30 ? 'So close!' : 'Rest a moment'}</h2><p>${left < 60 ? `${this.e.name} had only ${left}% left. ` : ''}You keep everything you have won.</p><p>${tip}</p>${c <= 3 ? '<p class="ok">Courage grows: this enemy will hit a little softer next time.</p>' : ''}${c >= 2 && Reading.level() > 1 ? '<div class="rc-offer"><p>Is the music too hard for now?</p><button class="btn small" id="dDown">Easier music</button></div>' : ''}
      <div class="row-end mid wrapit"><button class="btn ghost small" id="dReport">Report a problem</button><button class="btn ghost" id="dMap">Road</button><button class="btn" id="dWarm">Warm up</button><button class="btn" id="dGentle">Try gentler</button><button class="btn gold" id="dAgain">Try again</button></div>`, 'result');
    this.dial('#dDown', o, -1, 'Good. The music is a little easier now. You can go up again in Settings.');
    $('#dGentle', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i, false, null, true); };
    $('#dMap', o).onclick = () => { UI.closeOverlay(); MapScreen.open(this.w.id); };
    $('#dReport', o).onclick = () => { Snd.fx('tap'); ProblemReport.open(n.id, () => MapScreen.open(this.w.id)); };
    $('#dWarm', o).onclick = () => { UI.closeOverlay(); Practice.warmUp(this.w, n); };
    $('#dAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i); };
    }, 1200);
  }
};
