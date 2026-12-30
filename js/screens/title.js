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
    const inApp = this.inApp(), o = UI.overlay(inApp ? `<h2>Open this in Safari</h2><p>You are inside another app, where the microphone may not work.</p>
      <ol class="hs"><li>Tap the three dots at the top.</li><li>Choose <b>Open in external browser</b> or <b>Open in Safari</b>.</li></ol><div class="row-end"><button class="btn ghost" id="hsNo">Play here anyway</button></div>`
      : this.guide(), inApp ? '' : 'hs-over');
    $('#hsNo', o).onclick = () => { Snd.fx('tap'); UI.closeOverlay(); };
  },
  /* the picture guide: drawings of what Safari shows, not buttons */
  guide() {
    const svg = (size, d, sw, label) => `<svg ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}">${d}</svg>`;
    const path = d => `<path d="${d}"/>`, SHARE = path('M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2'), icon = 'assets/icons/apple-touch-icon.png';
    const step = (n, text, cls, card) => `<section class="hs-step"><div class="hs-say"><span class="hs-n">${n}</span><p>${text}</p></div><div class="hs-card ${cls}">${card}</div></section>`;
    const act = (size, d, label, sw, cls) => `<div${cls || ''}><span>${svg(size, d, sw)}</span>${label}</div>`;
    return `<div class="hs-guide">
      <div class="hs-head"><img src="${icon}" alt="Piano Quest icon"><h2>Put Piano Quest on your Home Screen</h2></div>
      <p class="hs-first"><b>Do this before you make your bard.</b> A bard made in Safari does not move to the new icon.</p>
      <div class="hs-steps">${step(1, "Tap <b>Share</b>. Can't see it? Tap the <b>three dots</b> first.", 'hs-bar', `
          <div class="hs-tools">${svg(26, path('M15 5l-7 7 7 7'))}${svg(26, path('M9 5l7 7-7 7'))}<span class="hs-hot">${svg(30, SHARE, 2.2, 'Share')}</span>${svg(26, path('M12 6c-2-2-6-2-9-1v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14'))}${svg(26, path('M8 8h13v13H8zM16 8V3H3v13h5'))}</div>
          <hr><div class="hs-or"><span>Or this way</span><span class="hs-hot hs-dots"><svg role="img" aria-label="Three dots" width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg></span>${svg(22, path('M3 12h17M14 6l6 6-6 6'), 2.4, 'then')}<span class="hs-hot hs-word">${svg(22, SHARE, 2.2)}Share</span></div>`)}
        ${step(2, 'If you see <b>View More</b>, tap it.', 'hs-acts', act(24, path('M9 8h11v13H9zM15 8V3H4v13h5'), 'Copy')
          + act(24, path('M6 3h12v18l-6-5-6 5z'), 'Add to Bookmarks') + act(28, '<circle cx="6" cy="13" r="4"/><circle cx="18" cy="13" r="4"/>' + path('M10 12c1-1 3-1 4 0'), 'Add to Reading List')
          + act(26, path('M5 9l7 7 7-7'), 'View More', 2.6, ' class="hs-more"'))}
        ${step(3, 'Scroll down and tap <b>Add to Home Screen</b>.', 'hs-list', `<div>${svg(22, '<circle cx="10" cy="10" r="6"/>' + path('M15 15l6 6'))}Find on Page</div>
          <div class="hs-hot">${svg(24, path('M4 4h16v16H4zM12 8v8M8 12h8'), 2.2)}Add to Home Screen</div>`)}
        ${step(4, 'Keep <b>Open as Web App</b> on, then tap <b>Add</b>.', 'hs-sheet', `<div><img src="${icon}" alt=""><span>Piano Quest</span><span class="hs-hot">Add</span></div>
          <hr><div><span>Open as Web App</span><svg role="img" aria-label="Switched on" width="56" height="32" viewBox="0 0 56 32"><rect width="56" height="32" rx="16" fill="var(--good)"/><circle cx="40" cy="16" r="13" fill="#fff"/></svg></div>`)}</div>
      <div class="hs-after"><h2>Now play from the new icon</h2><p>Your level, stars and songs stay safe there. Safari can erase them if you do not play for a week.</p></div>
      <div class="row-end"><button class="btn ghost" id="hsNo">Not now</button></div></div>`;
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
