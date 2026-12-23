/* ==== MY CHOIR: every monster you win over joins. They stand on a stage; tap one and it hops and sings ==== */
'use strict';
const Friends = {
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
  open() {
    Music.stop(); Band.stop();
    const met = this.met(), items = this.items(), total = items.length - 1, name = id => id === 'kitten' ? Pet.name() : ENEMIES[id].name.replace(/^The /, '');
    UI.show(`<div class="screen pq friends"><div class="topbar"><button class="btn small ghost" id="frBack">Back</button><span class="area-name">My choir · ${this.count()} of ${total}</span>${UI.micChip()}</div>
      <div class="fr-say plate" id="frSay" role="status">${this.count() ? 'Tap a friend to hear it sing.' : 'Win battles, and friends will stand here.'}</div>
      <div class="p-arena" id="frStage"></div>
      <div class="foot"><button class="btn gold" id="frAll">Sing together</button></div></div>`, 'friends');
    $('#frBack').onclick = () => Title.open();
    const known = id => id === 'kitten' || !!met[id];
    let actors = {};
    const sing = (id, k, dur) => {
      const a = actors[id]; if (a) { a.hop(14); FX.notes(a, 2); if (id === 'kitten') a.play('cheer', { once: true }); }
      const i = items.findIndex(x => x.id === id), chord = [0, 4, 7, 12, 16, 19], big = items[i] && items[i].boss;
      const m = id === 'kitten' ? 84 : (big ? 48 : 60) + chord[(k === undefined ? i : k) % chord.length], v = ['flute', 'vibes', 'strings', 'bell', 'choir', 'marimba'][i % 6];
      Snd.safe(c => Voice[id === 'kitten' ? 'flute' : v](m, c.currentTime + 0.02, dur || 0.8, 0.15, Snd.sfx));
    };
    let busy = false;
    $('#frAll').onclick = () => {
      const ids = items.map(x => x.id).filter(known); if (busy) return;
      busy = true; const root = Paint.root, later = (ms, fn) => setTimeout(() => { if (Stage.el === root) fn(); }, ms);
      // the chord builds up one voice at a time, then the choir sings the start of the Song of Melodia
      const some = ids.slice(0, 8);
      some.forEach((id, k) => later(k * 220, () => sing(id, k, 2.2)));
      [0, 4, 7, 12, 11, 7, 9, 7, 5, 4, 2, 0].forEach((step, n) => later(2300 + n * 330, () => { const id = ids[n % ids.length], a = actors[id]; if (a) { a.hop(9); FX.notes(a, 1); } Snd.safe(c => { Voice.flute(72 + step, c.currentTime + 0.02, 0.45, 0.14, Snd.sfx); Voice.choir(48 + [0, 4, 7][n % 3], c.currentTime + 0.02, 0.6, 0.1, Snd.sfx); }); }));
      later(6500, () => { busy = false; ids.forEach(id => actors[id] && actors[id].hop(12)); Snd.fx('song'); FX.confetti(); });
    };
    Paint.mount({
      scene: 'neon2', floor: '#frStage', lift: 6, px: () => Paint.choirPx(items, $('#frStage'), 4),
      place: () => {
        actors = {}; $$('.fr-tap').forEach(b => b.remove());
        // the curtains in front would hide the singers at the sides
        if (Stage.cur && Stage.cur.layers && Stage.cur.layers.fg) Stage.cur = Object.assign({}, Stage.cur, { layers: Object.assign({}, Stage.cur.layers, { fg: null }) });
        const root = Paint.root;
        Paint.choirSpots(items, $('#frStage')).forEach(s => {
          const known_ = known(s.id);
          actors[s.id] = Paint.at(s.id, s.x, s.y, s.id === 'kitten' ? { spr: 'kitten' } : { enemy: s.id, dark: !known_ });
          const b = document.createElement('button'), w = Math.max(44, s.w), h = Math.max(44, (s.it.boss ? 56 : 38) * Stage.px);
          b.className = 'fr-tap'; b.style.cssText = `left:${s.x - w / 2}px;top:${s.y - h}px;width:${w}px;height:${h}px`;
          b.setAttribute('aria-label', known_ ? name(s.id) : 'Not in the choir yet');
          b.onclick = () => {
            if (!known_) { Snd.fx('miss'); $('#frSay').textContent = s.it.open ? 'This one is not in the choir yet. Win its battle.' : `This one lives in ${worldById(s.it.land).name}.`; return; }
            $('#frSay').textContent = name(s.id) + (s.it.boss ? ', a guardian' : ''); sing(s.id);
          };
          root.appendChild(b);
        });
      }
    });
  }
};
