/* ==== MY CHOIR: every monster you win over joins. They stand on a stage; tap one and it hops and sings ==== */
'use strict';
const Friends = {
  SHADOWS: 9,
  met() { const s = {}; WORLDS.forEach(w => w.nodes.forEach(n => { if (Store.wd(w.id).beaten[n.id]) s[n.enemy] = true; })); return s; },
  count() { return Object.keys(this.met()).length; },
  /* everyone who can join, guardians first (the back row). w: the room each needs, in scene pixels */
  items() {
    const big = [], rest = [];
    WORLDS.forEach(w => [...new Set(w.nodes.map(n => n.enemy))].forEach(id => {
      const boss = w.nodes.some(n => n.boss && n.enemy === id);
      if (!big.concat(rest).some(x => x.id === id)) (boss ? big : rest).push({ id, land: w.id, boss, open: Prog.worldOpen(w), w: id === 'king' ? 80 : boss ? 62 : 48 });
    }));
    return big.concat(rest, [{ id: 'kitten', w: 30 }]);
  },
  /* few singers get big pixels, but never so big that the front row breaks apart */
  px(items, n) {
    const box = $('#frStage'), wide = Math.max(...items.map(x => x.empty ? x.w : 0), 64), most = Math.floor(box.getBoundingClientRect().width / (wide + 36) * (window.devicePixelRatio || 1)) / (window.devicePixelRatio || 1);
    return Paint.choirPx(items, box, Math.min(n <= 5 ? 6 : n <= 14 ? 5 : 4, Math.max(1, most)));
  },
  /* who stands on the stage: won friends in colour (guardians at the back), up to 9 missing ones of the open lands as shadows, never a guardian you have not freed. The bard and the kitten stand in front */
  stage(met) {
    const all = this.items().filter(x => x.id !== 'kitten'), won = all.filter(x => met[x.id]), ghost = won.length ? all.filter(x => !met[x.id] && !x.boss && x.open).slice(0, this.SHADOWS) : [];
    const half = Math.ceil(ghost.length / 2), back = won.filter(x => x.boss).concat(ghost.slice(0, half), won.filter(x => !x.boss), ghost.slice(half));
    if (!won.length) { back.push({ id: 'riser1', w: 60, empty: true }, { id: 'riser2', w: 80, empty: true, br: true }); if (innerHeight < 520) back.pop(); }   // empty steps, waiting (a short screen has room for one)
    return back.concat({ id: 'bard', w: 34, br: true }, { id: 'kitten', w: 30 });
  },
  open() {
    Music.stop(); Band.stop();
    const met = this.met(), n = this.count(), total = this.items().length - 1, items = this.stage(met);
    const name = id => id === 'kitten' ? Pet.name() : id === 'bard' ? Store.d.name : ENEMIES[id].name.replace(/^The /, '');
    const known = id => id === 'kitten' || id === 'bard' || !!met[id];
    UI.show(`<div class="screen pq friends"><div class="topbar"><button class="btn small ghost" id="frBack">Back</button><span class="area-name">My choir${n ? ' · ' + n : ''}${n >= 10 ? ' of ' + total : ''}</span>${UI.micChip()}</div>
      <div class="fr-say plate" id="frSay" role="status">${n ? 'Tap a friend to hear it sing.' : 'Win a fight, and your first friend will stand here.'}</div>
      <div class="p-arena" id="frStage"></div>
      <div class="foot">${n ? '<button class="btn gold" id="frAll">Sing together</button>' : ''}</div></div>`, 'friends');
    $('#frBack').onclick = () => Title.open();
    let actors = {}, busy = false;
    const sing = (id, k, dur) => {
      const a = actors[id]; if (a) { a.hop(14); FX.notes(a, 2); if (id === 'kitten') a.play('cheer', { once: true }); }
      const i = items.findIndex(x => x.id === id), chord = [0, 4, 7, 12, 16, 19], big = items[i] && items[i].boss;
      const m = id === 'kitten' ? 84 : (big ? 48 : 60) + chord[(k === undefined ? i : k) % chord.length], v = id === 'kitten' ? 'flute' : id === 'bard' ? 'piano' : ['flute', 'vibes', 'strings', 'bell', 'choir', 'marimba'][i % 6];
      Snd.safe(c => Voice[v](m, c.currentTime + 0.02, dur || 0.8, 0.15, Snd.sfx));
    };
    if (n) $('#frAll').onclick = () => {
      const ids = items.map(x => x.id).filter(id => id !== 'bard' && known(id)); if (busy) return;
      busy = true; const root = Paint.root, later = (ms, fn) => setTimeout(() => { if (Stage.el === root) fn(); }, ms);
      // the chord builds up one voice at a time, then the choir sings the start of the Song of Melodia
      const some = ids.slice(0, 8);
      some.forEach((id, k) => later(k * 220, () => sing(id, k, 2.2)));
      [0, 4, 7, 12, 11, 7, 9, 7, 5, 4, 2, 0].forEach((step, n) => later(2300 + n * 330, () => { const id = ids[n % ids.length], a = actors[id]; if (a) { a.hop(9); FX.notes(a, 1); } Snd.safe(c => { Voice.flute(72 + step, c.currentTime + 0.02, 0.45, 0.14, Snd.sfx); Voice.choir(48 + [0, 4, 7][n % 3], c.currentTime + 0.02, 0.6, 0.1, Snd.sfx); }); }));
      later(6500, () => { busy = false; ids.forEach(id => actors[id] && actors[id].hop(12)); Snd.fx('song'); FX.confetti(); });
    };
    Paint.mount({   // front: the curtains would hide the singers at the sides
      scene: 'neon2', front: false, vig: 0.35, floor: '#frStage', lift: 6, px: () => this.px(items, n),
      place: () => {
        actors = {}; $$('.fr-tap, .fr-light').forEach(b => b.remove());
        const root = Paint.root, box = $('#frStage').getBoundingClientRect(), from = root.getBoundingClientRect(), spots = Paint.choirSpots(items, $('#frStage')); Paint.risers(spots);
        if (n < 10) { const light = document.createElement('div'); light.className = 'fr-light'; light.style.cssText = `left:${box.left - from.left}px;width:${box.width}px;top:${box.top - from.top}px;height:${box.height}px`; root.appendChild(light); }
        spots.filter(s => !s.it.empty).forEach(s => {
          const known_ = known(s.id);
          actors[s.id] = Paint.at(s.id, s.x, s.y, s.id === 'kitten' ? { spr: 'kitten' } : s.id === 'bard' ? { spr: heroBattleId() } : { enemy: s.id, dark: !known_ });
          const b = document.createElement('button'), w = Math.max(44, s.w), h = Math.max(44, (s.it.boss ? 56 : 38) * Stage.px);
          b.className = 'fr-tap'; b.style.cssText = `left:${s.x - w / 2}px;top:${s.y - h}px;width:${w}px;height:${h}px`;
          b.setAttribute('aria-label', known_ ? name(s.id) : 'Not in the choir yet');
          b.onclick = () => {
            if (!known_) { Snd.fx('miss'); $('#frSay').textContent = 'This one is not in the choir yet. Win its battle.'; return; }
            $('#frSay').textContent = name(s.id) + (s.it.boss ? ', a guardian' : ''); sing(s.id);
          };
          root.appendChild(b);
        });
      }
    });
  }
};
