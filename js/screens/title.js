'use strict';
/* a painted backdrop for the calm screens */
function sceneBg(sel, id) { const src = Assets.img(id), el = $(sel); if (src && el) { el.classList.add('has-scene'); el.style.setProperty('--bg', `url("${src}")`); } }
const LOGO = cls => `<div class="logo ${cls || ''}"><span class="l1">Piano</span><span class="l2">Quest</span></div>`;

/* ---- Who is playing? ---- */
const Select = {
  open() {
    const list = Profiles.list();
    if (!list.length) { this.create(); return; }
    const card = h => {
      const p = Store.peek(h.id), started = p.level > 1 || Object.keys(p.worlds || {}).some(k => Object.keys(p.worlds[k].beaten || {}).length);
      const freed = WORLDS.filter(w => { const n = w.nodes.find(x => x.boss); return p.worlds[w.id] && p.worlds[w.id].beaten[n.id]; }).length;
      return `<button class="hero-card win" data-who="${h.id}">${heroSlot('hero-art', h.hero === 'girl' ? 'hero2_battle' : 'hero_battle')}<span class="hc-name">${esc(p.name)}</span>
        <span class="hc-info">${started ? `Level ${p.level} · ${freed} of ${WORLDS.length} Great Songs` : 'New quest'}</span></button>`;
    };
    UI.show(`<div class="screen select-screen"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="select-main">${LOGO('small')}<h2>Who is playing?</h2>
      <div class="hero-cards">${list.map(card).join('')}</div>${list.length < Profiles.MAX ? '<button class="btn small" id="slNew">Add a new bard</button>' : ''}</div></div>`, 'select');
    sceneBg('.select-screen', 'bg_meadow');
    const add = $('#slNew'); if (add) add.onclick = () => { Snd.fx('tap'); this.create(); };
    $$('.hero-card').forEach(b => b.onclick = () => {
      Snd.fx('tap'); const sp = $('.slot', b)._spr; if (sp) sp.play('cast'); b.classList.add('chosen');
      setTimeout(() => { Store.load(b.dataset.who); Title.open(); }, 450);
    });
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  },
  create() {
    let hero = 'boy', start = 'new';
    UI.show(`<div class="screen select-screen"><div class="topbar">${Profiles.list().length ? '<button class="btn small ghost" id="crBack">Back</button>' : '<span></span>'}${UI.micChip()}</div>
      <div class="select-main"><h2>Make your bard</h2>
      <div class="hero-cards"><button class="hero-card win chosen" data-h="boy">${heroSlot('hero-art', 'hero_battle')}</button><button class="hero-card win" data-h="girl">${heroSlot('hero-art', 'hero2_battle')}</button></div>
      <div class="win create"><label class="row">Name <input type="text" id="crName" maxlength="14" placeholder="Bard" autocomplete="off"></label>
        <p class="small">How well do you read music?</p>
        <div class="seg row"><button class="btn small gold" data-s="new">I am just starting</button><button class="btn small" data-s="reader">I can read some notes</button></div>
        <p class="muted small" id="crInfo"></p>
        <div class="row-end"><button class="btn gold" id="crGo">Start</button></div></div></div></div>`, 'create');
    sceneBg('.select-screen', 'bg_meadow');
    const info = () => { $('#crInfo').textContent = start === 'new' ? 'Slower music, note names under the notes, and gentle enemies. You can change this any time in Settings.' : 'Normal speed, no note names. You can change this any time in Settings.'; };
    info();
    $$('[data-h]').forEach(b => b.onclick = () => { hero = b.dataset.h; $$('[data-h]').forEach(x => x.classList.toggle('chosen', x === b)); Snd.fx('tap'); });
    $$('[data-s]').forEach(b => b.onclick = () => { start = b.dataset.s; $$('[data-s]').forEach(x => x.classList.toggle('gold', x === b)); info(); Snd.fx('tap'); });
    const back = $('#crBack'); if (back) back.onclick = () => this.open();
    $('#crGo').onclick = () => {
      const p = Profiles.add(($('#crName').value || '').trim().slice(0, 14) || 'Bard', hero, start);
      if (!p) { UI.toast('This bard could not be saved. The device may be full or in private mode.'); return; }
      Store.load(p.id); Store.save(); Snd.fx('heal'); Title.open();
    };
  }
};

/* ---- Title ---- */
const Title = {
  open() {
    const cont = Store.d.seenIntro, n = Friends.count(), arc = Arcade.unlocked(), high = Store.d.arcade && Store.d.arcade.high;
    // the bard, the kitten and the last few friends stand in the meadow
    const pals = Object.keys(Friends.met()).filter(id => !WORLDS.some(w => w.nodes.some(x => x.boss && x.enemy === id))).slice(-3);
    UI.show(`<div class="screen title-screen"><div class="topbar"><button class="btn small ghost" id="tSwitch">${esc(Store.d.name)} · switch</button>${UI.micChip()}</div>
      <div class="title-main">${LOGO()}<div class="sub">The Stolen Songs</div>
        <div class="menu">
          <button class="btn big gold" id="tStart">${cont ? 'Continue the quest' : 'Start the quest'}</button>
          <div class="menu-grid">
            <button class="btn" id="tFriends">My choir${n ? ` · ${n}` : ''}</button>
            <button class="btn${arc ? '' : ' locked'}" id="tArcade">Arcade${high ? ` · ${high.toLocaleString()}` : ''}</button>
            <button class="btn" id="tPractice">Practice Room</button>
            <button class="btn" id="tProgress">Progress</button>
          </div>
          <button class="btn small ghost" id="tSettings">Settings and help</button>
        </div></div>
      <div class="title-cast">${pals.map(id => monSlot(id, 'cast-mon')).join('')}<div class="slot cast-pet" data-spr="kitten"></div>${heroSlot('cast-hero')}</div></div>`, 'title');
    sceneBg('.title-screen', 'bg_meadow');
    const go = (id, fn) => { $(id).onclick = () => { Snd.fx('tap'); fn(); }; };
    go('#tStart', () => { if (!Store.d.seenIntro) Story.open(); else Worlds.open(); });
    go('#tFriends', () => Friends.open()); go('#tArcade', () => Arcade.open()); go('#tPractice', () => Practice.open());
    go('#tProgress', () => Report.open()); go('#tSettings', () => Settings.open()); go('#tSwitch', () => Select.open());
    if (!Music.playing || Music.song !== SONGS.title) Music.play(SONGS.title);
  }
};

/* ---- Story (the opening) ---- */
const Story = {
  pages: () => [
    { t: 'The land of Melodia', p: 'Long ago, every bird, river and village in Melodia sang all day long, held together by the Great Songs.' },
    { t: 'The Noise King', p: 'Then the Noise King came. He stole the Great Songs and turned each land\'s guardian into a creature of noise. Now there is only buzzing, clanking and static.' },
    { t: 'A young bard', p: `Only one bard can bring the music back: ${esc(Store.d.name)}! Read the notes on the staff and play them on your piano, in time with the band. Your music turns into magic.` },
    { t: 'How to fight', p: 'Watch the four lights above the staff. Blue means read, gold counts you in, green means play. Play each note right on its beat. Right notes on time hit hardest!' }
  ],
  open(i) {
    i = i || 0; const pg = Story.pages(), p = pg[i];
    UI.show(`<div class="screen story bg-meadow"><div class="topbar"><span></span>${UI.micChip()}</div>
      <div class="story-box win"><h2>${p.t}</h2><p>${p.p}</p>
      <div class="row-end"><span class="dots">${pg.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span><button class="btn gold" id="sNext">${i < pg.length - 1 ? 'Next' : 'Begin!'}</button></div></div>
      <div class="story-art">${i === 1 ? monSlot('king') : heroSlot()}</div></div>`, 'story');
    $('#sNext').onclick = () => { Snd.fx('tap'); if (i < pg.length - 1) Story.open(i + 1); else { Store.d.seenIntro = true; Store.save(); Worlds.open(); } };
  }
};
