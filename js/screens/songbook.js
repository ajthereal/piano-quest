'use strict';
/* ==== SONGBOOK: the Great Songs that came home. Listen to them, or play one from beginning to end with the band ====
   New save field: Store.d.perf[land] = { stars, right, time } (best stars, last notes right and in time, in percent). */
const Songbook = {
  /* the Song of Order is there from the start */
  won: w => w.id === 'meadow' || DEV || Prog.worldDone(w),
  songs() { return WORLDS.slice(0, 7); },
  from: '',   // the screen the Songbook was opened from: Back goes there
  open() {
    if (UI.screen !== 'songbook' && UI.screen !== 'concert') this.from = UI.screen;
    Music.stop(); Play.stop(); Stage.unmount();
    const perf = Store.d.perf || {};
    const pages = this.songs().map(w => {
      const have = this.won(w), p = perf[w.id];
      const d = this.dials(w);
      return `<article class="sb-page win paper${have ? '' : ' locked'}" data-w="${w.id}">
        ${Road.emblem(w, have)}<div class="sb-info"><h3>${have ? Road.songName(w) : 'A lost song'}</h3>
        <p class="sb-land">${have ? `${w.name} · ${d}` : `Free the guardian of ${w.name}`}</p>
        <p class="sb-stars">${have ? (p ? UI.starsHtml(p.stars) + ` <span>${p.right}% right, ${p.time}% in time</span>` : '<span>Not performed yet</span>') : ''}</p></div>
        ${have ? `<div class="sb-btns"><button class="btn small" data-listen="${w.id}">Listen</button><button class="btn small gold" data-perform="${w.id}">Perform</button></div>` : `<div class="sb-btns">${pxIcon('lock')}</div>`}</article>`;
    }).join('');
    UI.show(`<div class="screen sb safe night"><div class="topbar"><button class="btn small ghost" id="sbBack">${pxIcon('back')}Back</button><h1>Songbook</h1>${UI.micChip()}</div>
      <p class="sb-lead">Every freed song is a real little piece. Listen first, then play it all the way through.</p>
      <div class="sb-list">${pages}</div></div>`, 'songbook');
    let on = null;
    $('#sbBack').onclick = () => { Music.stop(); this.back(); };
    $$('[data-listen]').forEach(b => b.onclick = () => {
      const was = on === b;
      if (on) on.textContent = 'Listen';
      Music.stop(); on = null;
      if (was) return;
      Snd.ensure(); on = b; b.textContent = 'Stop';
      Music.play({ score: 'free_' + b.dataset.listen }, { onEnd: () => { b.textContent = 'Listen'; } });
      setTimeout(() => { if (on === b && !Music.playing) { b.textContent = 'Listen'; on = null; UI.toast('Sound could not start. Tap again.'); } }, 2800);
    });
    $$('[data-perform]').forEach(b => b.onclick = () => this.perform(b.dataset.perform));
  },
  back() { if (this.from === 'title') Title.open(); else Worlds.open(true); },
  /* what the player will really get: asked from the same code that writes the concert */
  dials(w) { const ph = concertScript(w.id).parts[0].ph; return `Level ${ph.level} · ${Road.handName(ph.hand)}`; },
  /* the stage: the bard in the middle, friends in the front, the music large at the bottom */
  perform(id) {
    if (UI.screen !== 'songbook' && UI.screen !== 'concert') this.from = '';   // straight from the story
    const w = worldById(id);
    Music.stop(); Play.stop(); Snd.ensure();
    UI.show(`<div class="screen sb-stage">
      <div class="sb-top topbar"><button class="btn small ghost" id="coBack">${pxIcon('back')}Back</button><h1>${Road.songName(w)}</h1>${UI.micChip()}</div>
      <p class="sb-say plate" id="coSay" aria-live="polite">Your friends are here. Press Start when you are ready.</p>
      <div class="sb-arena" id="coArena"></div>
      <div class="sb-sheet win spell" id="spell">${spellHead()}<div class="staff-box" id="staffBox"><button class="btn gold big" id="coGo">Start the concert</button></div></div>
      <div class="keys-box" id="keysBox"></div></div>`, 'concert');
    const root = $('.sb-stage'), arena = $('#coArena');
    Stage.beat = () => Band.playing ? Band.nowBeat() : null;
    Stage.mount(root, {
      scene: id === 'neon' || id === 'meadow' ? 'neon2' : id + '3', watch: arena,
      px: () => Math.max(1, Math.min(root.clientWidth / 200, root.clientHeight / (root.clientHeight > root.clientWidth ? 320 : 270))),
      groundAt: () => (arena.getBoundingClientRect().bottom - 6) / root.clientHeight,
      onResize: () => this.seat()
    });
    const bard = Road.bard(240, 2);
    if (Assets.sprites[bard.spr] && (Assets.sprites[bard.spr].anims || {}).play_front) bard.play('play_front');
    this.friends = w.nodes.filter(n => !n.boss).map(n => ENEMIES[n.enemy]).filter((e, i, a) => a.indexOf(e) === i).slice(0, 4)
      .map((e, i) => Stage.actor('f' + i, { spr: enemySpr(e), fallback: Art.monster(e.kind, e.c1, e.c2), layer: 1, flip: false }));
    if (Prog.knows('heal')) this.friends.push(Stage.actor('pet', { spr: 'kitten', layer: 3 }));
    this.seat();
    Play.clef = null; Play.keysVisible();
    $('#coBack').onclick = () => { Play.stop(); Stage.unmount(); this.open(); };
    $('#coGo').onclick = () => this.start(w);
  },
  seat() {
    if (!this.friends) return;
    const half = Math.min(Stage.w / 2 - 34, 190), spots = [-1, 1, -0.55, 0.55, -0.22];
    this.friends.forEach((a, i) => { a.x = 240 + spots[i % 5] * half; });
  },
  start(w) {
    const say = t => { const el = $('#coSay'); if (el) el.textContent = t; };
    if (typeof Play.concert !== 'function') { say('Performing is not ready in this version yet. You can listen to the song in the Songbook.'); return; }
    $('#coGo').remove(); Snd.ensure(); say('Two bars to get ready, then the song is yours.');
    const bard = Stage.actors.hero, alive = () => UI.screen === 'concert';
    const ok = Play.concert(w.id, {
      names: Store.d.names,
      onShow: () => { bard.play('cast', { beat: true }); },
      onJudge: (ev, g) => { if (alive() && (g === 'perfect' || g === 'good')) { FX.notes(bard, 1); } },
      onReprise: () => { if (!alive()) return; say('Listen: the whole band plays your song.'); bard.play('idle'); this.friends.forEach((a, i) => setTimeout(() => alive() && a.hop(14, 380), i * 150)); FX.confetti(); },
      onEnd: stats => { if (alive()) this.end(w, stats); },
      onFail: m => say(m),
      onAbort: m => say(m || 'The concert was paused. Go back and start again.')
    });
    if (ok === false) say('Sound could not start, so the concert cannot play. Tap the screen and try again.');
    Play.keysVisible();
  },
  end(w, s) {
    const g = s.g || {}, n = s.n || 0;
    const right = n ? Math.round(100 * Math.min(1, s.hits / n)) : 0;
    const played = (g.perfect || 0) + (g.good || 0), off = (s.early || 0) + (s.late || 0);
    const time = played ? Math.round(100 * Math.max(0, (s.early === undefined ? g.perfect : played - off) / played)) : 0;
    const stars = right >= 90 ? 3 : right >= 70 ? 2 : 1;
    const perf = Store.d.perf = Store.d.perf || {}, old = perf[w.id];
    perf[w.id] = { stars: Math.max(stars, old ? old.stars : 0), right, time }; Store.save();
    const bard = Stage.actors.hero;
    if (bard) { bard.play(Assets.sprites[bard.spr] && (Assets.sprites[bard.spr].anims || {}).bow ? 'bow' : 'cast_release'); }
    FX.confetti(); Snd.fx('star');
    const o = UI.overlay(`<h2>Bravo!</h2><p class="sb-big">${UI.starsHtml(stars)}</p><p>${right}% of the notes right. ${time}% of them in time.</p>
      <p class="muted">${right >= 90 ? 'That was a real performance.' : 'Listen once more, then play it again.'}</p>
      <div class="row-end"><button class="btn ghost" id="coAgain">Play it again</button>${Share.can() ? '<button class="btn" id="coShare">Share</button>' : ''}<button class="btn gold" id="coOk">Songbook</button></div>`, 'sb-bravo');
    $('#coAgain', o).onclick = () => { UI.closeOverlay(); this.perform(w.id); };
    const sh = $('#coShare', o); if (sh) sh.onclick = () => { Snd.fx('tap'); Play.stop(); Stage.unmount(); Share.song(w, stars); };
    $('#coOk', o).onclick = () => { UI.closeOverlay(); Play.stop(); Stage.unmount(); this.open(); };
  }
};
