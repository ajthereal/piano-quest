/* ==== CHAPTER: a guardian is freed, and the ending ==== */
'use strict';
const SONG_OF = { meadow: ['order', 'The Song of Order'], bamboo: ['wind', 'The Song of Wind'], neon: ['swing', 'The Song of Swing'], coast: ['rhythm', 'The Song of Rhythm'],
  volcano: ['fire', 'The Song of Fire'], frost: ['depth', 'The Song of Depth'], arcade: ['harmony', 'The Song of Harmony'], castle: ['finale', 'The last part'] };
/* a little pixel picture in the middle of each song's crystal */
const EMBLEM_MARK = {
  meadow: '...,xxx,x.x,xxx,.x.', bamboo: '...,xxx,..x,xxx,x..', neon: '.xx,.x.,.x.,xx.,xx.', coast: 'x.x,x.x,xxx,x.x,x.x',
  volcano: '.x.,.x.,xx.,xxx,xxx', frost: 'x.x,.x.,xxx,.x.,x.x', arcade: 'x.x,x.x,...,x.x,x.x', castle: '.x.,xxx,.x.,x.x,...'
};
function emblemHtml(land, cls) {
  const img = Assets.img('emblem_' + SONG_OF[land][0]);
  if (img) return `<img class="emblem ${cls || ''}" src="${img}" alt="">`;
  const c = worldById(land).color, rows = ['......aa......', '.....abba.....', '....abccba....', '...abcccbba...', '..abccccbbba..', '.abccccccbbba.', 'abccccccccbbba', 'abccccccccbbba', '.abccccccbbba.', '..abccccbbba..', '...abccbbba...', '....abbbba....', '.....abba.....', '......aa......'];
  let s = '';
  const px = (x, y, f, o) => { s += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${f}"${o ? ` opacity="${o}"` : ''}/>`; };
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'a') px(x, y, '#17122b'); else if (ch !== '.') { px(x, y, c); if (ch === 'c' && x < 7) px(x, y, '#fff', 0.38); if (ch === 'b' && x > 6) px(x, y, '#17122b', 0.25); } }));
  EMBLEM_MARK[land].split(',').forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'x') { px(x + 6.3, y + 5.3, '#17122b', 0.6); px(x + 5.8, y + 4.6, '#fff'); } }));
  return `<svg class="emblem ${cls || ''}" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}

const Chapter = {
  freed(w, stars, xp, lv) {
    const last = WORLDS.indexOf(w) === WORLDS.length - 1, g = w.nodes.find(n => n.boss), spell = w.guardian && w.guardian.spell, song = SONG_OF[w.id][1];
    const concert = typeof Songbook !== 'undefined' && typeof Play.concert === 'function';
    UI.show(`<div class="screen pq chapter"><div class="topbar"><span></span><span class="area-name">${esc(w.name)} is free!</span>${UI.micChip()}</div>
      <div class="p-arena"><div class="rise">${emblemHtml(w.id, 'big')}</div><div class="spot sp-bard"></div><div class="spot sp-guard"></div></div>
      <div class="win panel center"><h2>${song}</h2><p>${esc(Store.d.name)} brought it home${spell ? ` and learned new magic: <b>${spell}</b>` : ''}.</p>
        <p class="gain">${UI.starsHtml(stars)} <span>+${xp} XP</span></p>${lv || ''}
        <div class="row-end mid">${last ? '<button class="btn gold big" id="cOk">The end of the story</button>'
          : `<button class="btn ghost" id="cLater">Later</button><button class="btn gold" id="cOk">${concert ? 'Perform it now' : 'Listen to it'}</button>`}</div></div></div>`, 'chapter');
    let hero, guard;
    const onward = () => { Music.stop(); Worlds.open(); };
    $('#cOk').onclick = () => {
      Snd.fx('tap');
      if (last) return Ending.open();
      if (concert) { Music.stop(); return Songbook.perform ? Songbook.perform(w.id) : Songbook.open(w.id); }
      Music.play({ score: 'free_' + w.id });
      $('#cOk').textContent = 'Onward'; $('#cOk').onclick = onward; $('#cLater').hidden = true;
      Paint.every(500, () => { guard && guard.hop(5); hero && FX.notes(hero, 1); });
    };
    const later = $('#cLater'); if (later) later.onclick = () => { Snd.fx('tap'); onward(); };
    Paint.mount({
      scene: w.id + '3', span: 200, cover: true, place: () => {
        hero = Paint.stand('hero', $('.sp-bard'), { spr: heroBattleId() });
        guard = Paint.stand('guard', $('.sp-guard'), { enemy: g.enemy });
      }
    });
    FX.after(350, () => { if (guard) { FX.burst(guard); guard.hop(14); } FX.confetti(); });
  }
};

/* ---- the ending: everyone sings, and the seven parts come in one by one ---- */
const Ending = {
  /* which parts join in each section of 8 bars (see BAND_SONGS.ending) */
  JOIN: [['meadow', 'frost'], ['bamboo', 'arcade'], ['coast'], ['neon'], ['volcano'], ['castle']],
  /* the choir is drawn small, so the painting repeats at the sides: take the edge tree out, or it shows cut in half */
  noTree() {
    const s = Stage.cur, near = s && s.layers && s.layers.near;
    if (!near || s.noTree || Stage.w <= near.width) return;
    const c = document.createElement('canvas'); c.width = near.width; c.height = near.height;
    const g = c.getContext('2d'); g.drawImage(near, 0, 0); g.clearRect(0, 0, 116, 192);
    Stage.cur = Object.assign({}, s, { noTree: true, layers: Object.assign({}, s.layers, { near: c }) });
  },
  open() {
    Store.d.won = true; Store.save();
    const met = Friends.met(), items = Friends.items().filter(i => i.id !== 'kitten' && (met[i.id] || DEV));
    const credits = ['The Song of Melodia', 'sung by everyone', ...WORLDS.slice(0, -1).map(w => `${SONG_OF[w.id][1]}<br><small>${esc(w.name)}</small>`), 'The last part<br><small>played by the first bard, wrong note and all</small>', `And every note<br><small>read and played by ${esc(Store.d.name)}</small>`];
    UI.show(`<div class="screen pq ending"><div class="dawn"></div><div class="topbar"><button class="btn small ghost" id="eMap">Back to Melodia</button><span></span>${UI.micChip()}</div>
      <div class="e-songs">${Object.keys(SONG_OF).map(k => `<span data-e="${k}">${emblemHtml(k)}</span>`).join('')}</div>
      <div class="e-roll"><div class="roll-in">${credits.map(c => `<p>${c}</p>`).join('')}</div><h2 class="thanks" hidden>Thank you, ${esc(Store.d.name)}</h2></div>
      <div class="e-choir"></div></div>`, 'ending');
    let actors = [], lit = -1;
    $('#eMap').onclick = () => { Snd.fx('tap'); Music.stop(); Worlds.open(); };
    const box = () => $('.e-choir');
    Paint.mount({
      scene: 'title', vig: 0.35, floor: '.e-choir', lift: 6, px: () => Paint.choirPx(items, box(), 2.6),
      place: () => {
        this.noTree();
        const spots = Paint.choirSpots(items, box()); Paint.risers(spots);
        actors = spots.map(s => { const a = Paint.at(s.id, s.x, s.y, { enemy: s.id }); a.land = s.it.land; return a; });
        const b = box().getBoundingClientRect(), r = Paint.root.getBoundingClientRect();
        actors.hero = Paint.at('hero', b.left - r.left + b.width / 2, b.bottom - r.top + 4, { spr: heroBattleId() });
      }
    });
    Music.play(SONGS.ending);
    Paint.every(250, () => {
      const beat = Band.playing ? Band.nowBeat() : -1; if (beat < 0) return;
      const sec = Math.min(5, Math.floor(beat / 32));
      while (lit < sec) {
        lit++; this.JOIN[lit].forEach(land => {
          const e = $(`[data-e="${land}"]`); if (e) e.classList.add('on');
          actors.forEach(a => { if (a.land === land) { a.hop(16); FX.notes(a, 2); } });
          Stage.flash('#fff2c0', 250); FX.confetti();
        });
      }
      if (beat >= 176) { const t = $('.thanks'); if (t && t.hidden) { t.hidden = false; $('.roll-in').hidden = true; FX.confetti(); } }
      const a = actors[(Math.random() * actors.length) | 0]; if (a) { a.hop(5); if (Math.random() < 0.3) FX.notes(a, 1); }
    });
    // if the sound never starts, the thanks still arrive
    setTimeout(() => { const t = $('.ending .thanks'); if (t && !Band.playing) { t.hidden = false; $('.roll-in').hidden = true; $$('.e-songs span').forEach(e => e.classList.add('on')); UI.toast('The music could not start, but the songs are free all the same.'); } }, 6000);
  }
};
