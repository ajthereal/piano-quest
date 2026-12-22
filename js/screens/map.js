'use strict';
/* ---- World select ---- */
const Worlds = {
  open() {
    if (WORLDS.filter(w => Prog.worldOpen(w)).length <= 1 && !DEV) { MapScreen.open(WORLDS[0].id); return; }
    const cards = WORLDS.map(w => {
      const open = Prog.worldOpen(w), done = Prog.worldDone(w), st = Prog.stars(w);
      return `<button class="world-card win${open ? '' : ' locked'}${done ? ' done' : ''}" data-w="${w.id}" style="--wc:${w.color}">
        <span class="wc-name">${w.name}</span><span class="wc-genre">${w.genre}</span><span class="wc-lesson">${w.lesson}</span>
        <span class="wc-prog">${open ? `${st} of ${w.nodes.length * 3} stars${done ? ' · song freed' : ''}` : 'Free the world before this one'}</span></button>`;
    }).join('');
    UI.show(`<div class="screen worlds-screen"><div class="topbar"><button class="btn small ghost" id="wBack">Title</button><span class="area-name">The lands of Melodia</span>${UI.micChip()}</div>
      <div class="world-list">${cards}</div></div>`, 'worlds');
    $('#wBack').onclick = () => Title.open();
    $$('.world-card').forEach(b => b.onclick = () => {
      const w = worldById(b.dataset.w);
      if (!Prog.worldOpen(w)) { UI.toast('Free the world before this one first.'); Snd.fx('miss'); return; }
      Snd.fx('tap'); MapScreen.open(w.id);
    });
  }
};

/* ---- Map of one world ---- */
const MapScreen = {
  open(wid) {
    const w = worldById(wid || Store.d.at.w); this.w = w;
    const sc = SCENES[w.id];
    if (sc && sc.arrive && !Scene.seen(w.id, 'arrive')) { Scene.mark(w.id, 'arrive'); Scene.play(sc.arrive, { w }, () => MapScreen.open(w.id)); return; }
    const d = Store.d, wd = Store.wd(w.id), path = w.nodes.map(n => `${n.x},${n.y}`).join(' ');
    const atN = d.at.w === w.id ? Math.min(d.at.n || 0, w.nodes.length - 1) : 0, at = w.nodes[atN];
    let nodes = '';
    w.nodes.forEach((n, i) => {
      const st = wd.beaten[n.id] ? 'done' : Prog.nodeOpen(w, i) ? 'open' : 'locked';
      const stars = wd.stars[n.id] || 0;
      nodes += `<g class="node ${st}${n.boss ? ' boss' : ''}" data-i="${i}" transform="translate(${n.x} ${n.y})"><circle class="hit" r="44"/><circle r="${n.boss ? 30 : 22}"/>${st === 'done' ? `<text y="7" text-anchor="middle" class="nstars">${'★'.repeat(stars)}</text>` : st === 'locked' ? '<rect x="-6" y="-3" width="12" height="9" rx="2" class="lock"/><path d="M-4 -3 v-3 a4 4 0 0 1 8 0 v3" class="lockarc"/>' : `<text y="6" text-anchor="middle">${n.boss ? '♛' : '!'}</text>`}</g>`;
    });
    const mapImg = Assets.img(w.map);
    const labels = w.areas.map((a, i) => { const ns = w.nodes.filter(n => n.area === i && !n.boss); const x = ns.reduce((s, n) => s + n.x, 0) / Math.max(1, ns.length); return `<text x="${x}" y="590" class="area-label" text-anchor="middle">${a.name}</text>`; }).join('');
    UI.show(`<div class="screen map-screen">
      <div class="topbar"><button class="btn small ghost" id="mBack">${WORLDS.length > 1 && (DEV || WORLDS.filter(x => Prog.worldOpen(x)).length > 1) ? 'Worlds' : 'Title'}</button>
        <div class="stats win"><b>${esc(d.name)}</b> Lv ${d.level} ${UI.bar('xp', d.xp, Hero.xpNext())}<span class="wstars">★ ${Prog.stars(w)}/${w.nodes.length * 3}</span></div>${UI.micChip()}</div>
      <div class="map-wrap" id="mapWrap"><div class="map-inner" id="mapInner"><svg class="map" viewBox="0 0 1000 600" preserveAspectRatio="none">
        <defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2f77"/><stop offset="1" stop-color="${w.color}"/></linearGradient></defs>
        <rect width="1000" height="600" fill="url(#gSky)"/>
        ${mapImg ? `<image href="${mapImg}" x="0" y="0" width="1000" height="600" preserveAspectRatio="none" class="pximg"/>` : `<polyline points="${path}" class="road"/>`}
        ${nodes}${mapImg && w.id === 'meadow' ? '' : labels}
      </svg><div class="token" id="token" style="left:${at.x / 10}%;top:${at.y / 6}%"></div>${Prog.knows('heal') ? `<div class="token pet-token" id="petTok" style="left:${at.x / 10 - 6}%;top:${at.y / 6 + 1}%"></div>` : ''}</div></div>
      <div class="map-foot"><span class="hint">${w.name} · ${w.genre}: ${w.lesson}. Tap the glowing circle to travel and fight.</span><button class="btn small" id="mMagic">Magic</button><button class="btn small" id="mPractice">Practice</button><button class="btn small ghost" id="mSettings">Settings</button></div>
    </div>`, 'map');
    $('#mBack').onclick = () => (WORLDS.filter(x => Prog.worldOpen(x)).length > 1 || DEV ? Worlds : Title).open();
    $('#mMagic').onclick = () => MagicBook.open();
    $('#mPractice').onclick = () => Practice.open();
    $('#mSettings').onclick = () => Settings.open();
    $$('.node').forEach(g => g.addEventListener('click', () => MapScreen.pick(+g.dataset.i)));
    this.tokS = mountSprite($('#token'), heroMapId(), '<svg viewBox="-20 -26 40 46" class="tok-svg"><circle r="15" fill="#f4c9a3" stroke="#fff" stroke-width="3"/><path d="M-15 -4 L0 -22 L16 -4 Z" fill="#c0392b"/></svg>', { maxScale: 4 });
    this.petS = $('#petTok') ? mountSprite($('#petTok'), 'kitten_map', '', { anim: 'idle_right', maxScale: 4 }) : null;
    this.fit(true); window.onresize = () => { if (UI.screen === 'map') this.fit(false); };
    // the world's own song on the map, played gently by the band
    const song = BAND_SONGS[w.songs.battle];
    if (song && !(Band.playing && Band.mapOf === w.id)) { Band.start({ song, key: 'C', bpm: 96 }); Band.mapOf = w.id; }
    MagicBook.news(() => { if ($('#petTok') || !Prog.knows('heal') || UI.screen !== 'map') return; MapScreen.open(w.id); });
  },
  fit(scroll) {
    const wr = $('#mapWrap'), inner = $('#mapInner'); if (!wr || !inner) return;
    const W = wr.clientWidth, H = wr.clientHeight, R = 1000 / 600;
    let h = H; if (W < h * R) h = W < 700 ? Math.min(H, 640) : W / R;
    inner.style.height = h + 'px'; inner.style.width = h * R + 'px';
    if (scroll) { const n = this.w.nodes[Store.d.at.w === this.w.id ? Math.min(Store.d.at.n || 0, this.w.nodes.length - 1) : 0]; wr.scrollLeft = Math.max(0, n.x / 1000 * h * R - W / 2); }
  },
  pick(i) {
    const w = this.w, n = w.nodes[i], e = ENEMIES[n.enemy];
    if (!Prog.nodeOpen(w, i)) { UI.toast(n.boss ? 'Beat every enemy in this land first.' : 'Beat the enemy before this one first.'); Snd.fx('miss'); return; }
    Snd.fx('tap');
    const wd = Store.wd(w.id), bpm = Math.round(n.bpm * (Store.d.tempo || 1));
    const o = UI.overlay(`<div class="pick">${monSlot(n.enemy, 'pick-art')}<div><h3>${e.name}</h3><p class="muted">${w.areas[n.area].name}${wd.beaten[n.id] ? ' · ' + UI.starsHtml(wd.stars[n.id] || 0) : ''}</p>
      <p>${STAGES[n.stage].name}: ${Composer.TIER[n.tier].name}, ${n.bars === 1 ? '1 bar' : n.bars + ' bars'} at a time, ${bpm} beats per minute.</p>
      ${n.boss && Prog.knows('shield') ? '<p class="tipline">' + pxIcon('bang') + 'Every third attack is a BIG one. Save a gem for Shield!</p>' : ''}${Store.d.losses[n.id] ? `<p class="ok">Courage: it hits ${Math.round(100 - 100 * Rules.courage(Store.d.losses[n.id]))}% softer now.</p>` : ''}
      <div class="row-end"><button class="btn ghost" id="pNo">Not yet</button><button class="btn gold" id="pGo">Travel and fight</button></div></div></div>`);
    $('#pNo', o).onclick = () => UI.closeOverlay();
    $('#pGo', o).onclick = () => {
      UI.closeOverlay(); Snd.ensure();
      const tok = $('#token'), from = w.nodes[Store.d.at.w === w.id ? Store.d.at.n || 0 : 0]; Store.d.at = { w: w.id, n: i }; Store.save();
      if (tok) {
        tok.style.transition = 'left .9s ease-in-out, top .9s ease-in-out'; tok.style.left = n.x / 10 + '%'; tok.style.top = n.y / 6 + '%';
        const pt = $('#petTok'); if (pt) { pt.style.transition = 'left 1s ease-in-out .12s, top 1s ease-in-out .12s'; pt.style.left = n.x / 10 - 6 + '%'; pt.style.top = n.y / 6 + 1 + '%'; if (this.petS) this.petS.play(n.x >= from.x ? 'walk_right' : 'walk_left'); }
        if (this.tokS) { const dx = n.x - from.x, dy = n.y - from.y; this.tokS.play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'walk_right' : 'walk_left') : (dy > 0 ? 'walk_down' : 'walk_up')); setTimeout(() => this.tokS && this.tokS.play('idle'), 950); }
      }
      Snd.fx('step'); setTimeout(() => Snd.fx('step'), 300); setTimeout(() => Snd.fx('step'), 600);
      setTimeout(() => Battle.start(w.id, i), 1000);
    };
  }
};
