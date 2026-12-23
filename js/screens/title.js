/* ==== TITLE: the title screen, who is playing, and making a bard ==== */
'use strict';
const LOGO = cls => `<div class="logo ${cls || ''}" role="img" aria-label="Piano Quest"><span class="l1">Piano</span><span class="l2">Quest</span></div>`;
/* the painted logo, when the art has it; the lettering above until then */
function paintLogo() {
  const el = $('.logo'); if (!el) return;
  const narrow = innerWidth < 600 || innerHeight < 520, im = new Image();
  im.onload = () => { if (!el.isConnected) return; el.innerHTML = ''; el.appendChild(im); el.classList.add('art'); };
  im.alt = ''; im.src = 'assets/ui/' + (narrow ? 'logo_small.png' : 'logo.png');
}
const GEAR = () => `<button class="btn small ghost icon" id="gear" aria-label="Settings">${pxIcon('gear')}</button>`;

/* ---- "Put it on your Home Screen": shown before the first bard is made, because an app on the Home Screen keeps its own saves ---- */
const HomeScreen = {
  ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1,
  /* opened inside Instagram, Facebook and the like: no Home Screen there, and often no microphone */
  inApp: () => /Instagram|FBAN|FBAV|Line\/|TikTok|musical_ly/i.test(navigator.userAgent),
  installed: () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches,
  offer() { return !CONFIG.native && this.ios() && !this.installed(); },
  open() {
    const share = '<svg class="hs-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    const o = UI.overlay(this.inApp() ? `<h2>Open this in Safari</h2><p>You are inside another app, where the microphone may not work.</p>
      <ol class="hs"><li>Tap the three dots at the top.</li><li>Choose <b>Open in external browser</b> or <b>Open in Safari</b>.</li></ol><div class="row-end"><button class="btn ghost" id="hsNo">Play here anyway</button></div>`
      : `<h2>Put Piano Quest on your Home Screen</h2><p><b>This keeps your progress safe.</b> Your level, stars and songs are saved in the app on your Home Screen. In Safari they can be erased if you do not play for a week.</p>
      <ol class="hs"><li>Tap Share ${share} in Safari. On some iPhones it is behind the three dots.</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open the game from the new icon and make your bard there.</li></ol>
      <p class="muted small">Do this first: a bard made here in Safari does not move to the new icon.</p><div class="row-end"><button class="btn gold" id="hsNo">Not now</button></div>`);
    $('#hsNo', o).onclick = () => { Snd.fx('tap'); UI.closeOverlay(); };
  }
};

/* ---- Who is playing? ---- */
const Select = {
  open() {
    const list = Profiles.list();
    if (!list.length) { this.create(); if (HomeScreen.offer()) HomeScreen.open(); return; }
    const info = h => {
      const p = Store.peek(h.id), started = p.level > 1 || Object.keys(p.worlds || {}).some(k => Object.keys(p.worlds[k].beaten || {}).length);
      const freed = WORLDS.filter(w => { const n = w.nodes.find(x => x.boss); return p.worlds[w.id] && p.worlds[w.id].beaten[n.id]; }).length;
      return started ? `Level ${p.level} · ${freed} of ${WORLDS.length} lands` : 'New quest';
    };
    UI.show(`<div class="screen pq who"><div class="topbar"><span></span><h2 class="bar-title">Who is playing?</h2>${UI.micChip()}</div>
      <div class="p-arena"><div class="who-row n${list.length}">${list.map(h => `<button class="who-spot" data-who="${h.id}"><span class="who-stand"></span><span class="plate who-name"><b>${esc(h.name)}</b><small>${info(h)}</small></span></button>`).join('')}</div></div>
      <div class="foot">${list.length < Profiles.MAX ? '<button class="btn" id="slNew">Add a bard</button>' : '<span class="plate">The choir of bards is full.</span>'}</div></div>`, 'select');
    const actors = {};
    const add = $('#slNew'); if (add) add.onclick = () => { Snd.fx('tap'); this.create(); };
    let chosen = false;
    $$('.who-spot').forEach(b => b.onclick = () => {
      if (chosen) return; chosen = true;
      Snd.fx('star'); b.classList.add('chosen');
      const a = actors[b.dataset.who];
      if (a) { a.hop(14); a.play('cast', { once: true }); FX.notes(a, 4); a.h -= 8; }
      setTimeout(() => { Store.load(b.dataset.who); Title.open(); }, 620);
    });
    Paint.mount({
      scene: 'title', floor: '.who-stand', lift: 0, span: 210, place: () => {
        $$('.who-spot').forEach(b => { const h = Profiles.get(b.dataset.who); actors[h.id] = Paint.stand(h.id, $('.who-stand', b), { spr: h.hero === 'girl' ? 'hero2_battle' : 'hero_battle' }); });
      }
    });
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  },

  create() {
    let hero = 'boy', start = 'new';
    const START = [['new', 'I am just starting', 'Slow and gentle. Note names fade away as you learn them.'],
      ['reader', 'I know some notes', 'Normal speed, no note names.'],
      ['check', 'Let me show you', 'Read a few short lines. About two minutes.']];
    UI.show(`<div class="screen pq create"><div class="topbar">${Profiles.list().length ? '<button class="btn small ghost" id="crBack">Back</button>' : '<span></span>'}<h2 class="bar-title">Make your bard</h2>${UI.micChip()}</div>
      <div class="two"><div class="p-arena"><div class="pick-row">
          <button class="pick-spot chosen" data-h="boy" aria-label="Bard with a red cap" aria-pressed="true"></button><button class="pick-spot" data-h="girl" aria-label="Bard with a flower" aria-pressed="false"></button></div></div>
        <div class="win panel">
          <label class="row name-row">Your name <input type="text" id="crName" maxlength="14" placeholder="Bard" autocomplete="off"></label>
          <h3>How well do you read music?</h3>
          <div class="choices">${START.map(s => `<button class="choice${s[0] === start ? ' on' : ''}" data-s="${s[0]}" aria-pressed="${s[0] === start}"><b>${s[1]}</b><small>${s[2]}</small></button>`).join('')}</div>
          <div class="row-end"><button class="btn gold big" id="crGo">That is me!</button></div>
        </div></div></div>`, 'create');
    const actors = {};
    $$('[data-h]').forEach(b => b.onclick = () => {
      hero = b.dataset.h; $$('[data-h]').forEach(x => { x.classList.toggle('chosen', x === b); x.setAttribute('aria-pressed', x === b); }); Snd.fx('tap');
      const a = actors[hero]; if (a) { a.hop(10); a.play('cast', { once: true }); FX.notes(a, 3); }
    });
    $$('[data-s]').forEach(b => b.onclick = () => { start = b.dataset.s; $$('[data-s]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); Snd.fx('tap'); });
    const back = $('#crBack'); if (back) back.onclick = () => this.open();
    $('#crGo').onclick = () => {
      const p = Profiles.add(($('#crName').value || '').trim().slice(0, 14) || 'Bard', hero, start === 'new' ? 'new' : 'reader');
      if (!p) { UI.toast('This bard could not be saved. The device may be full or in private mode.'); return; }
      Store.load(p.id);
      Store.d.read = start === 'reader' ? 2 : 1; if (start === 'new') Store.d.names = 'auto';
      Store.save(); Snd.fx('heal');
      Setup.open({ first: true, next: () => start === 'check' ? Check.open({ next: () => Title.open() }) : Title.open() });
    };
    Paint.mount({
      scene: 'meadow1', lift: 8, span: 190, cover: true, place: () => {
        $$('.pick-spot').forEach(b => { actors[b.dataset.h] = Paint.stand(b.dataset.h, b, { spr: b.dataset.h === 'girl' ? 'hero2_battle' : 'hero_battle' }); });
      }
    });
  }
};

/* ---- Title ---- */
const Title = {
  /* where the quest goes on: the first battle not yet won */
  next() {
    for (const w of Prog.road()) {
      const i = w.nodes.findIndex(n => !Store.wd(w.id).beaten[n.id]);
      if (i >= 0 && Prog.worldOpen(w)) return { w, text: `${w.areas[w.nodes[i].area].name}, ${w.nodes[i].boss ? 'the guardian' : 'battle ' + (i + 1)}` };
    }
    return null;
  },
  open() {
    const cont = Store.d.seenIntro, step = this.next(), n = Friends.count(), arc = Arcade.unlocked();
    const btn = (id, icon, label, cls) => `<button class="btn tile-btn${cls || ''}" id="${id}">${pxIcon(icon)}<span>${label}</span></button>`;
    UI.show(`<div class="screen pq title-screen">
      <div class="topbar"><button class="btn small ghost who-btn" id="tSwitch" aria-label="Change bard">${heroSlot('face')}<span>${esc(Store.d.name)}</span></button><span class="grow"></span>${UI.micChip()}${Share.can() ? `<button class="btn small ghost icon" id="tShare" aria-label="Tell a teacher or a friend">${pxIcon('heart')}</button>` : ''}${GEAR()}</div>
      <div class="t-head">${LOGO()}<div class="sub">The Stolen Songs</div></div>
      <div class="p-arena"></div>
      <div class="t-menu">
        <button class="btn big gold" id="tStart">${cont ? 'Continue' : 'Start the quest'}</button>
        <div class="t-where">${!cont ? 'A story is waiting' : step ? step.text : 'Melodia is free. Play anywhere.'}</div>
        <div class="t-row">${btn('tPractice', 'hand', 'Practice')}${btn('tSongs', 'book', 'Songbook')}${btn('tFriends', 'note', n ? `My choir · ${n}` : 'My choir')}${btn('tArcade', arc ? 'star' : 'lock', 'Arcade', arc ? '' : ' locked')}${btn('tProgress', 'crown', 'Progress')}</div>
      </div></div>`, 'title');
    paintLogo();
    const go = (id, fn) => { $(id).onclick = () => { Snd.fx('tap'); fn(); }; };
    go('#tStart', () => { if (!Store.d.seenIntro) Story.open(); else if (step) MapScreen.open(step.w.id); else Worlds.open(); });
    go('#tPractice', () => Practice.open());
    go('#tSongs', () => { if (typeof Songbook !== 'undefined') Songbook.open(); else UI.toast('The Songbook is not ready yet.'); });
    go('#tFriends', () => Friends.open()); go('#tArcade', () => Arcade.open()); go('#tProgress', () => Report.open());
    go('#gear', () => Settings.open()); if ($('#tShare')) go('#tShare', () => Share.invite()); go('#tSwitch', () => Select.open());
    Paint.mount({ scene: 'title', span: 200, place: () => this.cast() });
    Paint.drift(10);
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  },
  /* the bard plays on the path, with the kitten and the newest friends */
  cast() {
    const b = $('.p-arena').getBoundingClientRect(), o = Paint.root.getBoundingClientRect(), y = b.bottom - o.top - 10, X = f => b.left - o.left + b.width * f, units = b.width / Stage.px;
    const bosses = WORLDS.map(w => w.nodes.find(x => x.boss).enemy);
    const pals = Object.keys(Friends.met()).filter(id => bosses.indexOf(id) < 0).slice(-Math.max(1, Math.min(3, Math.floor((units - 110) / 58))));
    const n = pals.length, narrow = units < 260;
    const hero = Paint.at('hero', X(n ? (narrow ? 0.2 : 0.2) : 0.44), y, { spr: heroBattleId() });
    const pet = Paint.at('pet', X(n ? (narrow ? 0.2 : 0.2) : 0.44) + 32 * Stage.px, y, { spr: 'kitten' });
    const friends = pals.map((id, i) => Paint.at('pal' + i, X(n === 1 ? 0.76 : 0.56 + i * (n === 2 ? 0.24 : 0.16)), y, { enemy: id }));
    const tune = heroBattleId(), plays = Paint.has(tune, 'play_front');
    if (plays) hero.play('play_front');
    Paint.every(1500, () => {
      if (!plays && hero.anim === 'idle') hero.play('cast', { once: true });
      FX.notes(hero, 2);
      const a = friends[(Math.random() * friends.length) | 0]; if (a) a.hop(6); else if (Math.random() < 0.4) pet.play('cheer', { once: true });
    });
  }
};
