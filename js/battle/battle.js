/* ==== BATTLE: one fight on the song's clock. The numbers live in rules.js ====
   The bard picks magic (or Attack) at any time; it is used for the next phrase that appears.
   Right notes make it work. Too few, and it fizzles: the gem comes back, but the turn is gone. */
'use strict';
const Battle = {
  active: false,
  start(wid, i, keep, arc) {
    const w = worldById(wid), n = arc ? arc.node : w.nodes[i], e = ENEMIES[n.enemy];
    this.w = w; this.i = i; this.n = n; this.e = e; this.active = true; this.ending = false; this.arc = arc || null;
    const tok = this.tok = (this.tok || 0) + 1;
    this.later = (fn, ms) => setTimeout(() => { if (this.tok === tok && this.active) fn(); }, ms);
    clearTimeout(this.atkT);
    const song = BAND_SONGS[n.boss ? w.songs.boss : w.songs.battle];
    this.song = song; this.bpm = arc ? arc.bpm : Math.round(n.bpm * (Store.d.tempo || 1));
    if (!keep || !this.key) this.key = pickKey(n.tier, song);
    if (!keep) {
      // how many notes a phrase here really has: write a few and count
      let sum = 0; for (let k = 0; k < 6; k++) sum += Composer.compose({ tier: n.tier, key: this.key, bars: n.bars, chords: song.solo[n.bars][k % song.solo[n.bars].length], density: n.density, style: w.style, tries: 20 }).events.length;
      this.level = arc ? Store.d.level : Rules.levelAt(WORLDS, worldIndex(w.id), i);
      this.maxHp = arc ? Math.round(sum / 6 * arc.phrases * Rules.heroAtk(this.level) * 1.05) : Rules.enemyHp(n, sum / 6, this.level);
      this.hp = this.maxHp; this.pMax = Hero.maxHp(); this.php = this.pMax;
      this.lossesHere = arc ? 0 : Store.d.losses[n.id] || 0;
      this.all = []; this.turn = 0; this.enraged = false; this.used = {}; this.missed = {};
      this.fx = { ward: 0, stun: 0, guard: 0 };
      if (!arc || arc.wave === 1) this.gems = Rules.GEMS_START;
      this.lastAcc = undefined;
    }
    this.queue = 'attack'; this.casting = null; this.combo = 0;
    Wake.req();
    UI.show(`<div class="screen battle bg-${w.areas[n.area].bg} bg-${w.areas[n.area].fb || ''}">
      <div class="topbar"><button class="btn small ghost" id="bPause">Pause</button><span class="area-name">${arc ? `Arcade · Wave ${arc.wave} · ${w.name}` : w.areas[n.area].name}</span>${UI.micChip()}</div>
      <div class="arena">
        <div class="fighter hero-side"><div class="nameplate win"><b>${esc(Store.d.name)}</b> Lv ${Store.d.level}${arc ? `<div class="hearts" id="hearts">${Arcade.heartsHtml()}</div><small id="score">${Arcade.run.score.toLocaleString()} points</small>` : `<div id="pHp">${UI.bar('hp', this.php, this.pMax)}</div><small id="pHpTxt"></small>`}<div class="auras" id="auras"></div></div>${heroSlot('spr" id="heroSpr')}${this.petHere() ? '<div class="pet" id="pet"></div>' : ''}</div>
        <div class="fx-layer" id="fx"></div>
        <div class="fighter enemy-side"><div class="nameplate win"><b>${e.name}</b><div id="eHp"></div><div class="intent" id="intent"></div></div>${monSlot(n.enemy, 'spr" id="monSpr')}</div>
      </div>
      <div class="msg win" id="bMsg" aria-live="polite"></div>
      <div class="magic" id="magic"></div>
      <div class="spell win" id="spell">${spellHead()}<div class="staff-box" id="staffBox"></div></div>
      <div class="keys-box" id="keysBox"></div>
    </div>`, 'battle');
    $('#bPause').onclick = () => Play.abort('Take a breath. The enemy waits for you.');
    this.heroS = $('#heroSpr')._spr; this.monS = $('#monSpr')._spr;
    this.pet = $('#pet') ? mountSprite($('#pet'), 'kitten', '', { scale: () => Battle.pxScale || 4 }) : null;
    if (n.boss) $('.battle').classList.add('boss-fight');
    this.sizePx(); requestAnimationFrame(() => this.sizePx()); setTimeout(() => this.sizePx(), 300); window.onresize = () => { if (UI.screen === 'battle') this.sizePx(); };
    const ar = w.areas[n.area], bgOwn = Assets.img('bg_' + ar.bg), bg = bgOwn || (ar.fb && Assets.img('bg_' + ar.fb));
    if (bg) { const sc = $('.battle'); sc.classList.add('has-bg'); sc.style.setProperty('--bg', `url("${bg}")`); sc.style.setProperty('--bgf', bgOwn ? 'none' : (ar.filter || 'none')); }
    const intro = keep ? 'The song plays on. Get ready!' : arc ? `Wave ${arc.wave}: ${e.name}${n.boss ? ', a guardian!' : '!'} ${this.bpm} beats per minute.` : n.boss ? `${e.name} blocks the way, twisted by noise!` : `${e.name} blocks the path!`;
    this.say(intro + (Mic.state !== 'on' && Store.d.keys !== 'always' ? ' Tip: tap the mic button at the top so I can hear your piano.' : ''));
    this.paint(); this.paintMagic();
    const ok = Play.start({
      def: { stage: n.stage, tier: n.tier, bars: n.bars, density: n.density, style: w.style, favour: Skill.tricky() },
      song, key: this.key, bpm: this.bpm, names: Store.d.names,
      onCast: rec => this.cast(rec),
      onJudge: (ev, g) => this.onNote(ev, g),
      onShow: rec => this.onShow(rec),
      onPhraseDone: (rec, s) => this.afterPhrase(rec, s),
      onBandStart: sp => this.enemyTurn(sp),
      onFail: msg => this.say(msg),
      onAbort: msg => this.pause(msg)
    });
    if (!ok) return;
    Play.keysVisible();
  },
  sizePx() {
    const a = $('.arena'); if (!a) return;
    const r = a.getBoundingClientRect();
    this.pxScale = Math.max(1, Math.round(Math.max(r.width / 256, r.height / 144)));
    // the shared scale follows the bard; a big guardian fits its own box (it may draw one step smaller)
    const box = $('#heroSpr') && $('#heroSpr').getBoundingClientRect(), tall = this.heroS ? this.heroS.sp.frame_h : 0;
    if (box && box.height && tall) this.pxScale = Math.max(1, Math.min(this.pxScale, Math.floor(Math.min(box.height, box.width * 1.35) / tall)));
    // a big guardian draws at the largest scale its own box allows; keep the bard a bit smaller than it
    const mb = $('#monSpr') && $('#monSpr').getBoundingClientRect(), ms = this.monS && this.monS.sp;
    if (mb && mb.height && ms && ms.frame_h > 64 && tall) {
      const sb = Math.max(1, Math.floor(Math.min(mb.height / ms.frame_h, mb.width * 1.35 / ms.frame_w)));
      this.pxScale = Math.max(1, Math.min(this.pxScale, Math.floor(0.8 * ms.frame_h * sb / tall)));
    }
    Sprite.live.forEach(sp => { sp.scale = 0; });
  },
  petHere() { return Prog.knows('heal'); },
  say(t) { const m = $('#bMsg'); if (m) m.textContent = t; },

  /* ---- what is on the name plates ---- */
  intent() { return this.fx.stun > 0 ? 'dizzy' : this.arc ? '' : Rules.intent(this.n, this.i, this.turn); },
  paint() {
    const eh = $('#eHp'); if (eh) eh.innerHTML = UI.bar('hp enemy', this.hp, this.maxHp);
    const ph = $('#pHp'); if (ph) { ph.innerHTML = UI.bar('hp' + (this.php < this.pMax * 0.35 ? ' low' : ''), this.php, this.pMax); $('#pHpTxt').textContent = this.php + ' / ' + this.pMax; }
    const it = $('#intent'), k = this.intent();
    if (it) { it.className = 'intent ' + k; it.innerHTML = k === 'big' ? pxIcon('bang') + 'BIG attack next!' : k === 'dizzy' ? pxIcon('star') + 'Dizzy' : k === 'hit' ? 'Attack next' : ''; }
    const au = $('#auras'); if (au) au.innerHTML = (this.fx.ward ? `<span>${pxIcon('shield')}Shield${this.fx.ward > 1 ? ' x' + this.fx.ward : ''}</span>` : '') + (this.fx.guard ? `<span>${pxIcon('shield')}Half hurt x${this.fx.guard}</span>` : '');
  },
  cost(id) { return this.arc && id === 'heal' ? 2 : MAGIC[id].cost; },
  paintMagic() {
    const box = $('#magic'); if (!box) return;
    const song = Prog.song(), ids = ['attack', 'heal', 'shield'].concat(song ? [song] : []);
    let gems = ''; for (let k = 0; k < Rules.GEMS_MAX; k++) gems += pxIcon(k < this.gems ? 'gem' : 'gemOff');
    box.innerHTML = `<span class="gems" aria-label="${this.gems} gems">${gems}</span>` + ids.map(id => {
      const m = MAGIC[id], open = Prog.knows(id), c = this.cost(id), can = open && this.gems >= c;
      return `<button class="mg mg-${m.icon}${this.queue === id ? ' next' : ''}${this.casting === id ? ' now' : ''}${open ? can ? '' : ' poor' : ' locked'}" data-m="${id}">${pxIcon(open ? m.icon : 'lock')}<b>${m.name}</b>${open && c ? `<span class="cost">${pxIcon('gem').repeat(c)}</span>` : ''}</button>`;
    }).join('');
    $$('.mg', box).forEach(b => b.addEventListener('pointerdown', ev => { ev.preventDefault(); this.choose(b.dataset.m); }));
  },
  choose(id) {
    if (!this.active || this.ending) return;
    const m = MAGIC[id];
    if (!Prog.knows(id)) { const o = m.open, w = worldById(o[0]), n = w.nodes.find(x => x.id === o[1]); this.say(`${m.name} is still locked. Beat ${ENEMIES[n.enemy].name} in ${w.name} to learn it.`); return; }
    if (this.gems < this.cost(id)) { this.say(`${m.name} needs ${this.cost(id)} ${this.cost(id) > 1 ? 'gems' : 'gem'}. Play an Attack with every note right to win one.`); return; }
    this.queue = this.queue === id ? 'attack' : id;
    this.paintMagic();
    this.say(this.queue === 'attack' ? 'Next: Attack.' : `Next: ${m.name}. ${m.about}`);
  },
  /* a phrase is about to appear: the chosen magic goes into it */
  cast(rec) {
    let id = this.queue; if (this.gems < this.cost(id)) id = 'attack';
    this.gems -= this.cost(id); rec.magic = id; rec.label = id === 'attack' ? '' : MAGIC[id].name;
    this.casting = id; this.queue = 'attack'; this.paintMagic();
    const sp = $('#spell'); if (sp) sp.dataset.magic = MAGIC[id].icon;
    return MAGIC[id].soft ? { soft: MAGIC[id].soft } : null;
  },
  recOf(ev) { return Play.plan.phrases.find(r => r.evs.indexOf(ev) >= 0) || {}; },
  onShow(rec) {
    const ph = rec.ph, id = rec.magic || 'attack', n = ph.events.length;
    const hands = ph.clef === 'bass' ? ', left hand' : ph.clef === 'grand' ? ', both hands' : '';
    if (Play.view === 'page') this.say(id === 'attack' ? `Your turn! ${n} notes in ${keyLabel(ph.key)}${hands}.` : `${MAGIC[id].name}! Get ${MAGIC[id].after ? `${Rules.need(n, Store.d.challenge)} of ${n} notes right to make it work` : `the ${n} notes right`}.`);
    else if (rec.idx === 0) this.say(`The staff keeps moving: play each note as it reaches the blue line. ${keyLabel(ph.key)}${hands}.`);
    // the bard plays along on the song's beat while the phrase runs
    if (this.heroS) this.heroS.play('cast', false, () => Play.beat(performance.now()));
    if (this.pet && MAGIC[id].after && MAGIC[id].after.heal) this.pet.play('cast', false, () => Play.beat(performance.now()));
  },
  onNote(ev, g) {
    this.all.push(ev); Skill.note(ev.midis, g === 'perfect' || g === 'good');
    if (g === 'miss' || g === 'wrong') ev.midis.forEach(m => { this.missed[m] = (this.missed[m] || 0) + 1; });
    const m = MAGIC[this.recOf(ev).magic || 'attack'], c = $('#combo');
    if (g === 'miss' || g === 'wrong') { this.combo = 0; if (c) c.textContent = ''; return; }
    this.combo++;
    if (this.arc) Arcade.scoreNote(g, this.combo);
    const dmg = Rules.noteHit(Store.d.level, g, this.combo, m.dmg);
    if (dmg) { this.hp = Math.max(0, this.hp - dmg); this.bolt(g, dmg); }
    else fxBurst($('#fx'), 'sparkle', $('#heroSpr'), 'twinkle');
    if (c) c.textContent = this.combo > 1 ? this.combo + ' combo!' + (this.arc && Arcade.mult(this.combo) > 1 ? ' x' + Arcade.mult(this.combo) : '') : '';
    this.checkWin();
  },
  checkWin() { if (this.hp <= 0 && !this.ending) { this.ending = true; this.later(() => this.victory(), 450); } return this.ending; },
  bolt(grade, dmg) {
    const fx = $('#fx'); if (!fx) return;
    const b = document.createElement('div'); b.className = 'bolt ' + grade;
    if (Assets.has('note_bolt')) { const sp = new Sprite('note_bolt', { anim: 'fly', maxScale: 4 }); b.classList.add('pxbolt'); b.appendChild(sp.el); } else b.textContent = '♪';
    fx.appendChild(b); setTimeout(() => b.remove(), 700);
    setTimeout(() => {
      const ms = $('#monSpr'); if (ms) { ms.classList.remove('hit'); void ms.offsetWidth; ms.classList.add('hit'); }
      if (this.monS) this.monS.play('hurt', true);
      fxBurst($('#fx'), 'fx_spell_hit', $('#monSpr'), 'burst');
      this.popup(dmg, grade, 'enemy'); this.paint();
    }, 380);
  },
  popup(txt, cls, side) {
    const fx = $('#fx'); if (!fx) return;
    const p = document.createElement('div'); p.className = 'pop ' + cls + ' ' + side; p.textContent = txt;
    p.style.top = (30 + Math.random() * 30) + '%'; fx.appendChild(p); setTimeout(() => p.remove(), 1200);
  },
  /* the magic of a phrase works or fizzles. Returns what to tell the player */
  resolve(id, s) {
    const m = MAGIC[id], a = m.after; if (!a) return '';
    if (this.pet) this.pet.play('idle');
    if (!Rules.works(s, Store.d.challenge)) {
      this.gems = Math.min(Rules.GEMS_MAX, this.gems + this.cost(id)); this.popup('Fizzle...', 'half', 'hero'); Snd.fx('miss');
      return `${m.name} fizzled: ${Math.round(s.hits)} of ${s.n} notes, it needed ${Rules.need(s.n, Store.d.challenge)}. You get ${this.cost(id) > 1 ? 'the gems' : 'the gem'} back.`;
    }
    const say = [];
    if (a.heal) {
      if (this.arc) { if (Arcade.run.hearts < 3) { Arcade.run.hearts++; const h = $('#hearts'); if (h) h.innerHTML = Arcade.heartsHtml(); say.push('a heart is back'); } else say.push('your hearts are already full'); }
      else { const hp = Math.min(this.pMax - this.php, Rules.healHp(this.pMax, a.heal, s.hits / s.n)); this.php += hp; this.popup('+' + hp + ' HP', 'heal', 'hero'); say.push(hp ? `${hp} HP back` : 'your HP was already full'); }
    }
    if (a.ward) { this.fx.ward = Math.max(this.fx.ward, a.ward); say.push(a.ward > 1 ? `the next ${a.ward} attacks cannot touch you` : 'the next attack is blocked'); }
    if (a.stun) { this.fx.stun = Math.max(this.fx.stun, a.stun); say.push(`${this.e.name} loses ${a.stun} turns`); }
    if (a.guard) { this.fx.guard = a.guard; say.push(`the next ${a.guard} attacks hurt half as much`); }
    fxBurst($('#fx'), 'sparkle', $('#heroSpr'), 'twinkle');
    const hs = $('#heroSpr'); if (hs) { hs.classList.remove('blessed'); void hs.offsetWidth; hs.classList.add('blessed'); }
    this.later(() => Snd.fx('heal'), 60);
    if (this.pet) this.pet.play('cheer', true);
    this.used[id] = (this.used[id] || 0) + 1;
    return `${m.name} works: ${say.join(', and ')}!`;
  },
  afterPhrase(rec, s) {
    if (!this.active) return;
    const id = rec.magic || 'attack';
    const prob = Play.problem(s);
    if (prob) { this.gems = Math.min(Rules.GEMS_MAX, this.gems + this.cost(id)); this.casting = null; this.paintMagic(); this.say(prob); UI.toast(prob, 7000); return; }
    this.lastAcc = s.acc;
    Skill.played(rec.ph.beats * 60 / this.bpm, s.n, s.hits); Store.save();
    const full = s.n > 0 && s.g.perfect + s.g.good === s.n;
    if (this.arc) {
      if (full) Arcade.add(50 * s.n);
      if (s.n > 0 && s.acc < 0.5 && !this.ending) { if (this.fx.ward) { this.fx.ward--; this.popup('Blocked!', 'good', 'hero'); this.say('Your shield saved a heart!'); } else Arcade.loseHeart(); }
    }
    if (this.ending) return;
    const magicSaid = this.resolve(id, s);
    let gem = false;
    if (full) {
      if (id === 'attack' && this.gems < Rules.GEMS_MAX) { this.gems++; gem = true; }
      if (MAGIC[id].dmg) { this.hp = Math.max(0, this.hp - Rules.fullBonus(Store.d.level, s.n, MAGIC[id].dmg)); this.popup('Full combo!', 'perfect', 'enemy'); }
    }
    this.casting = null; this.paint(); this.paintMagic();
    if (this.checkWin()) return;
    if (magicSaid) this.say(magicSaid);
    else if (Play.view === 'page' || gem) this.say(full ? `Every note right!${gem ? ' You win a gem.' : ''}` : `${Math.round(s.hits)} of ${s.n} notes.`);
    if (this.heroS && Play.view === 'page') this.heroS.play('idle');
    if (this.n.boss && !this.enraged && this.hp < this.maxHp / 2) { this.enraged = true; this.say(`${this.e.name} gets LOUDER! Half way there.`); }
  },
  /* the band takes the song: the enemy attacks */
  enemyTurn(sp) {
    if (!this.active || this.arc) return;
    if (sp.intro) { this.later(() => this.hint(), 1500); return; }
    clearTimeout(this.atkT);
    const kind = this.intent();
    this.atkT = this.later(() => {
      if (this.ending) return;
      if (kind === 'dizzy') { this.fx.stun--; this.say(`${this.e.name} is dizzy and misses the turn!`); this.popup('Dizzy', 'good', 'enemy'); this.paint(); return; }
      this.turn++;
      const big = kind === 'big', ms = $('#monSpr'); if (ms) { ms.classList.remove('attack'); void ms.offsetWidth; ms.classList.add('attack'); }
      if (this.monS) this.monS.play('attack', true);
      const dmg = Rules.enemyHit({ part: Rules.hitPart(this.n, this.i), level: this.level, acc: this.lastAcc, big, enraged: this.enraged, guard: this.fx.guard > 0, challenge: Store.d.challenge, losses: this.lossesHere });
      this.say(big ? `${this.e.name} lets out a HUGE blast of noise!` : `${this.e.name} attacks!`);
      this.later(() => {
        if (this.ending) return;
        if (this.fx.guard) this.fx.guard--;
        const hs = $('#heroSpr');
        if (this.fx.ward) {
          this.fx.ward--; this.popup('Blocked!', 'good', 'hero'); Snd.fx('spell'); fxBurst($('#fx'), 'sparkle', hs, 'twinkle');
          if (big) { this.fx.stun = Math.max(this.fx.stun, 1); this.say(`Your shield bounces the blast back. ${this.e.name} is dizzy!`); } else this.say('Your shield blocks it.');
          this.paint(); return;
        }
        Snd.fx('hurt'); this.php = Math.max(0, this.php - dmg);
        if (hs) { hs.classList.remove('hit'); void hs.offsetWidth; hs.classList.add('hit'); }
        if (big) { const ar = $('.arena'); ar.classList.remove('quake'); void ar.offsetWidth; ar.classList.add('quake'); }
        if (this.heroS) this.heroS.play('hurt', true);
        if (this.pet) this.pet.play('hurt', true);
        fxBurst($('#fx'), 'fx_noise_hit', hs, 'slash');
        this.popup('-' + dmg, 'hurt', 'hero'); this.paint();
        if (this.php <= 0) { this.ending = true; this.later(() => this.defeat(), 600); return; }
        this.later(() => this.hint(), 900);
      }, 500);
    }, 60000 / this.bpm * 1.5);
  },
  /* one short reminder at the moment it helps */
  hint() {
    if (this.ending || this.queue !== 'attack') return;
    if (this.php < this.pMax * 0.45 && Prog.knows('heal') && this.gems >= 1) { this.say('Your HP is low. Tap Heal, then play its notes!'); this.glow('heal'); }
    else if (this.intent() === 'big' && Prog.knows('shield') && this.gems >= 1 && !this.fx.ward) { this.say('A BIG attack is coming. Tap Shield to block it!'); this.glow('shield'); }
  },
  glow(id) { const b = $(`.mg[data-m="${id}"]`); if (b) b.classList.add('tip'); },
  halt() { this.active = false; clearTimeout(this.atkT); Play.stop(); },
  pause(msg) {
    if (!this.active) return;
    if (this.casting && this.casting !== 'attack') this.gems = Math.min(Rules.GEMS_MAX, this.gems + this.cost(this.casting));   // the phrase was cut off
    this.halt();
    if (this.ending) { if (this.hp <= 0) { this.active = true; this.victory(); } else { this.active = true; this.defeat(); } return; }
    const o = UI.overlay(`<h2>Paused</h2><p>${esc(msg || 'The battle is paused.')}</p><div class="menu mid"><button class="btn gold" id="paGo">Keep fighting</button><button class="btn" id="paMagic">How magic works</button><button class="btn ghost" id="paMap">${this.arc ? 'End run' : 'Leave the battle'}</button></div>`);
    $('#paMap', o).onclick = () => { UI.closeOverlay(); if (this.arc) Arcade.over(); else MapScreen.open(this.w.id); };
    $('#paMagic', o).onclick = () => MagicBook.open(() => { this.active = true; this.casting = null; this.pause(msg); });
    $('#paGo', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i, true, this.arc); };
  },
  /* the note missed most in this battle, in plain words */
  trickyLine() {
    const m = Object.keys(this.missed).sort((a, b) => this.missed[b] - this.missed[a])[0];
    return m && this.missed[m] >= 2 ? `The trickiest note was ${midiName(+m)}.` : '';
  },
  victory() {
    if (!this.active) return;
    this.halt();
    const w = this.w, n = this.n, d = Store.d, wd = Store.wd(w.id), first = !wd.beaten[n.id];
    const ms = $('#monSpr');
    if (this.monS && (this.monS.sp.anims || this.monS.sp.animations || {}).defeat) this.monS.play('defeat', false, null, true); else if (ms) ms.classList.add('gone');
    if (this.pet) this.pet.play('cheer');
    if (this.arc) { Arcade.cleared(); return; }
    Music.play(SONGS.win);
    const st = new Judge(1).stats(this.all), stars = st.acc >= 0.9 ? 3 : st.acc >= 0.72 ? 2 : 1;
    const xp = Rules.xpFor(n, worldIndex(w.id), first);
    wd.beaten[n.id] = true; wd.stars[n.id] = Math.max(wd.stars[n.id] || 0, stars); delete d.losses[n.id];
    const up = Hero.gain(xp), lv = up ? `<p class="lvup">Level up! ${esc(d.name)} is now level ${d.level}: more HP and stronger notes.</p>` : '';
    Store.save();
    const tok = this.tok;
    if (lv) setTimeout(() => { if (this.tok === tok) Music.play(SONGS.levelup); }, 1600);
    setTimeout(() => {
      if (this.tok !== tok) return;
      if (n.boss) {
        const sc = SCENES[w.id] && SCENES[w.id].freed, go = () => Chapter.freed(w, stars, xp, lv);
        if (sc && first) { UI.closeOverlay(); Scene.mark(w.id, 'freed'); Scene.play(sc, { w, freed: true }, go); } else go();
        return;
      }
      const o = UI.overlay(`<h2>Victory!</h2><p>${this.e.name} ${first ? 'shakes off the noise and joins your choir!' : 'stops making noise and hums along.'}</p><p>${UI.starsHtml(stars)} ${Math.round(st.acc * 100)}% · +${xp} XP</p>${stars < 3 && this.trickyLine() ? `<p class="muted">${this.trickyLine()}</p>` : ''}${lv}<div class="row-end"><button class="btn ghost" id="vAgain">Fight again</button><button class="btn gold" id="vOk">Back to the map</button></div>`, 'victory');
      $('#vOk', o).onclick = () => { UI.closeOverlay(); MapScreen.open(w.id); };
      $('#vAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(w.id, this.i); };
    }, 1300);
  },
  defeat() {
    if (!this.active) return;
    this.halt();
    const n = this.n, d = Store.d, c = this.lossesHere + 1; d.losses[n.id] = c; Store.save();
    Music.play(SONGS.lose);
    const left = Math.max(1, Math.round(100 * this.hp / this.maxHp));
    const tip = Prog.knows('heal') && !this.used.heal ? 'Next time, tap Heal when your HP gets low.' : Prog.knows('shield') && !this.used.shield && Rules.intent(n, this.i, 2) === 'big' ? 'Next time, use Shield when you see "BIG attack next!".' : this.trickyLine() || 'Playing in time hits harder than playing fast.';
    const o = UI.overlay(`<h2>${left <= 30 ? 'So close!' : 'Too much noise!'}</h2><p>${this.e.name} had only ${left}% left. You keep everything you have won.</p><p>${tip}</p>${c <= 3 ? '<p class="ok">Courage grows: this enemy will hit a little softer next time.</p>' : ''}
      <div class="row-end wrapit"><button class="btn ghost" id="dMap">Map</button><button class="btn" id="dWarm">Warm up first</button><button class="btn gold" id="dAgain">Try again</button></div>`);
    $('#dMap', o).onclick = () => { UI.closeOverlay(); MapScreen.open(this.w.id); };
    $('#dWarm', o).onclick = () => { UI.closeOverlay(); Practice.warmUp(this.w, n); };
    $('#dAgain', o).onclick = () => { UI.closeOverlay(); Battle.start(this.w.id, this.i); };
  }
};
