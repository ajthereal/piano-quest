'use strict';
/* ==== ROAD: small helpers shared by the lands, the road, practice, the songbook and progress ====
   The new reading engine is used when it is there; until then these fall back to the old dials. */
const Road = {
  LEVELS: ['First five notes', 'New positions', 'One octave', 'Dots, rests, minor keys', 'Off-beats, more keys', 'Fast notes, all keys'],
  HANDS: { R: 'Right hand', L: 'Left hand', A: 'Hands take turns', B: 'Hands together' },
  levelName(l) { const c = typeof Composer !== 'undefined' && Composer.LEVELS; return (c && c[l] && c[l].name) || this.LEVELS[l - 1]; },
  handName(h) { const c = typeof Composer !== 'undefined' && Composer.HANDS; return (c && c[h] && c[h].name) || this.HANDS[h]; },
  /* the old composer only knows tiers 1..6 */
  tierOf(level, hand) { return hand === 'L' ? 5 : hand === 'A' || hand === 'B' ? 6 : Math.min(4, level <= 1 ? 1 : level + 0); },
  dials(n) {
    if (typeof Reading !== 'undefined' && Reading.of && n.level) return Reading.of(n);
    const old = { 1: [1, 'R'], 2: [3, 'R'], 3: [3, 'R'], 4: [4, 'R'], 5: [3, 'L'], 6: [3, 'B'] }[n.tier || 1];
    return { level: n.level || old[0], hand: n.hand || old[1], meter: n.meter || 4, stage: n.stage, bars: n.bars, density: n.density };
  },
  title(d) { return typeof Reading !== 'undefined' && Reading.title ? Reading.title(d) : `Level ${d.level} · ${this.handName(d.hand)}`; },
  chips(d, key) {
    if (typeof Reading !== 'undefined' && Reading.chips) return Reading.chips(d, key);
    const c = [{ R: 'Treble clef', L: 'Bass clef', A: 'Two staves', B: 'Both hands' }[d.hand]];
    if (key) c.push(keyLabel(key));
    if (d.level >= 2) c.push('Eighth notes');
    c.push((d.meter || 4) + ' beats in a bar');
    return c;
  },
  news(w, i) { if (typeof Reading !== 'undefined' && Reading.news) return Reading.news(w, i) || ''; return i === 0 ? w.lesson + '.' : ''; },
  keyFor(level, tier, song) {
    if (typeof Composer.keysFor === 'function') { const k = Composer.keysFor(level, song.mode || 'major'); if (k && k.length) return k[Math.floor(Math.random() * k.length)]; }
    return pickKey(tier, song);
  },
  /* a phrase for these dials: given to Play as its def, or written once for an example */
  def(d, style, extra) { return Object.assign({ stage: d.stage || 1, tier: this.tierOf(d.level, d.hand), level: d.level, hand: d.hand, meter: d.meter || 4, bars: d.bars || 1, density: d.density || 0.45, style }, extra || {}); },
  example(d, style, song) {
    const tier = this.tierOf(d.level, d.hand), key = this.keyFor(d.level, tier, song);
    const ph = Composer.compose({ tier, level: d.level, hand: d.hand, meter: d.meter || 4, key, bars: 1, style, density: d.density || 0.45, chords: ['I'] });
    return ph;
  },
  staff(ph, o) { return Staff.render({ key: ph.key, clef: ph.clef, bars: ph.bars, rh: ph.rh, lh: ph.lh, swing: ph.swing }, Object.assign({ perRow: ph.bars }, o)).svg; },
  tempoWord: bpm => bpm < 66 ? 'slow' : bpm < 88 ? 'calm' : bpm < 104 ? 'steady' : bpm < 120 ? 'lively' : 'fast',
  cap: s => s.charAt(0).toUpperCase() + s.slice(1),
  songName(w) { return this.cap(w.guardian.song.replace(/^the /, '')); },
  songId: w => ['order', 'wind', 'swing', 'rhythm', 'fire', 'depth', 'harmony', 'finale'][worldIndex(w.id)],
  /* the emblem of a Great Song: the painted one when it exists, else a little note crystal */
  emblem(w, lit) {
    const id = this.songId(w), art = Assets.img('emblem_' + id) || Assets.img('song_' + id) || (Assets.has('emblem_' + id) && Assets.sprites['emblem_' + id].src);
    if (art) return `<img class="emb${lit ? ' lit' : ''}" src="${art}" alt="">`;
    const c = lit ? w.color : '#4a4470';
    return `<svg class="emb${lit ? ' lit' : ''}" style="--ec:${w.color}" viewBox="0 0 16 18" shape-rendering="crispEdges" aria-hidden="true">
      <path fill="#17122b" d="M6 0h4v1h2v2h2v2h1v8h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V5h1V3h2V1h2z"/>
      <path fill="${c}" d="M6 1h4v1h2v2h2v9h-2v2h-2v2H6v-2H4v-2H2V4h2V2h2z"/>
      <path fill="#fff" opacity="${lit ? '.45' : '.12'}" d="M6 2h3v1H6v1H4v5H3V5h1V4h1V3h1z"/>
      <path fill="${lit ? '#fff6cc' : '#8d86b8'}" d="M7 5h4v2H8v6H5v-1H4v-2h1V9h2z"/></svg>`;
  },
  /* a painted scene behind a screen of panels. dim 0..1; bard: show the bard standing there */
  backdrop(el, scene, o) {
    o = o || {};
    Stage.beat = () => Band.playing ? Band.nowBeat() : null;
    Stage.mount(el, {
      scene, px: () => Math.max(1, el.clientHeight / 270, el.clientWidth / 480),
      groundAt: () => Math.min(0.96, 208 * Stage.px / el.clientHeight),
      onResize: () => { if (o.onResize) o.onResize(); }
    });
    if (o.dim) Stage.dim(o.dim);
  },
  bard(x, layer) {
    return Stage.actor('hero', { spr: heroBattleId(), fallback: Art.hero(), layer: layer === undefined ? 2 : layer, x });
  },
  /* walk on the ground line. Uses the side walk when the sprites have one, else little steps */
  walk(a, x, ms) {
    const id = a.spr, sp = Assets.sprites[id], own = id === heroBattleId() ? (id === 'hero2_battle' ? 'hero2_walk' : 'hero_walk') : id === 'kitten' ? 'kitten_walk' : '';
    const dir = x < a.x;
    let anim = sp && (sp.anims || sp.animations || {}).walk ? 'walk' : null;
    if (!anim && own && Assets.has(own)) { a.home = a.home || id; a.spr = own; anim = 'walk'; }
    a.flip = dir; a.moveTo(x, ms, anim || 'idle');
    const tok = a.walkTok = (a.walkTok || 0) + 1;
    if (!anim) for (let t = 0; t < ms; t += 190) setTimeout(() => { if (a.walkTok === tok) a.hop(3, 180); }, t);
    setTimeout(() => { if (a.walkTok !== tok) return; if (a.home) a.spr = a.home; a.flip = false; a.play('idle'); }, ms + 30);
  }
};

/* ==== THE LANDS OF MELODIA: eight postcards on a night table ==== */
const Worlds = {
  /* list: show the table even when only one land is open */
  open(list) {
    if (!list && !DEV && WORLDS.filter(w => Prog.worldOpen(w)).length <= 1) { MapScreen.open(WORLDS[0].id); return; }
    Stage.unmount(); Band.stop();
    const next = Prog.road().find(w => Prog.worldOpen(w) && !Prog.worldDone(w));
    const cards = WORLDS.map((w, i) => {
      const open = Prog.worldOpen(w), done = Prog.worldDone(w), st = Prog.stars(w);
      const art = ['sky', 'far', 'mid', 'near', 'fg'].map(l => `<img src="assets/scenes/${w.id}1/${l}.png" alt="" onerror="this.remove()">`).join('');
      return `<button class="wl-card${open ? '' : ' locked'}${done ? ' done' : ''}${next === w ? ' next' : ''}" data-w="${w.id}" style="--wc:${w.color}">
        <span class="wl-art">${art}${next === w ? '<span class="wl-ribbon">Play next</span>' : ''}${open ? '' : `<span class="wl-lock">${pxIcon('lock')}</span>`}</span>
        <span class="wl-emb">${Road.emblem(w, done)}</span>
        <span class="wl-text"><span class="wl-name">${w.name}</span><span class="wl-genre">${w.genre}</span>
        <span class="wl-lesson">${open ? w.lesson : `Free ${WORLDS[i - 1].name.replace(/^(Bamboo)/, 'the $1')} first`}</span>
        <span class="wl-stars">${open ? `★ ${st} of ${w.nodes.length * 3}${done ? ' · Song freed' : ''}` : ''}</span></span></button>`;
    }).join('');
    const freed = WORLDS.slice(0, 7).filter(w => Prog.worldDone(w)).length;
    const crystals = WORLDS.slice(0, 7).map(w => Road.emblem(w, Prog.worldDone(w))).join('');
    UI.show(`<div class="screen wl safe">
      <div class="topbar"><button class="btn small ghost" id="wBack">Title</button><h1 class="wl-title">The lands of Melodia</h1><span class="rd-right"><button class="btn small" id="wBook">${pxIcon('book')}Songbook</button>${UI.micChip()}</span></div>
      <div class="wl-grid">${cards}</div>
      <button class="wl-songs" id="wSongs"><span class="wl-crystals">${crystals}</span><span>${freed} of 7 Great Songs are home</span></button></div>`, 'worlds');
    $('#wBack').onclick = () => Title.open();
    $('#wBook').onclick = $('#wSongs').onclick = () => Songbook.open();
    $$('.wl-card').forEach(b => b.onclick = () => {
      const w = worldById(b.dataset.w), i = worldIndex(w.id);
      if (!Prog.worldOpen(w)) { UI.toast(`Free ${WORLDS[i - 1].name} first.`); Snd.fx('miss'); return; }
      Snd.fx('tap'); MapScreen.open(w.id);
    });
    const n = $('.wl-card.next'), g = $('.wl-grid'); if (n && g.scrollWidth > g.clientWidth) g.scrollLeft = n.offsetLeft - (g.clientWidth - n.offsetWidth) / 2;
  }
};

/* ==== THE ROAD: the land itself is the map. Three painted scenes, one screen wide each ==== */
const AREA_X = [[130, 250, 370], [130, 250, 370], [105, 185, 262]], GUARD_X = 385;
const MapScreen = {
  before: null,   // what this bard had when a fight began, to cheer what was won
  open(wid) {
    const w = worldById(wid || Store.d.at.w); this.w = w;
    const sc = SCENES[w.id];
    if (sc && sc.arrive && !Scene.seen(w.id, 'arrive')) { Scene.mark(w.id, 'arrive'); Scene.play(sc.arrive, { w }, () => MapScreen.open(w.id)); return; }
    UI.closeOverlay();
    const wd = Store.wd(w.id), b = this.before;
    const won = b && b.who === Store.who && b.w === w.id && wd.beaten[w.nodes[b.i].id] && (!b.beaten || wd.stars[w.nodes[b.i].id] > b.stars) ? b.i : null;
    this.before = null; this.won = won === null ? null : { i: won, first: !b.beaten };
    // the node the bard stands at
    const firstOpen = w.nodes.findIndex((n, i) => !wd.beaten[n.id] && Prog.nodeOpen(w, i));
    let at = Store.d.at.w === w.id ? Math.min(Store.d.at.n || 0, w.nodes.length - 1) : Math.max(0, firstOpen);
    if (won !== null) at = won;
    else if (wd.beaten[w.nodes[at].id] && firstOpen >= 0) at = firstOpen;
    this.at = at; this.sel = null; this.area = w.nodes[at].area; this.busy = false; this.tok = (this.tok || 0) + 1;
    const out = w.nodes.filter(n => !n.boss && wd.beaten[n.id]).length, home = Prog.worldDone(w);
    const bar = w.areas.map((a, k) => `<span class="rd-group"><span class="rd-gname">${a.name}</span><span class="rd-stops">${w.nodes.map((n, i) => n.area === k ? `<button class="rd-stop${n.boss ? ' boss' : ''}" data-i="${i}"></button>` : '').join('')}</span></span>`).join('');
    UI.show(`<div class="screen rd-map">
      <div class="rd-pad" id="rdPad"></div><div class="rd-labels" id="rdLabels"></div>
      <div class="rd-top"><button class="btn small ghost" id="mBack">${pxIcon('back')}<span>Lands</span></button>
        <div class="rd-head"><h2>${w.name}</h2><p id="rdSong">${Road.songName(w)}: ${home ? 'home again' : `${out} of 9 friends freed`}</p></div>
        <div class="rd-hero plate"><b>${esc(Store.d.name)}</b> <span>Lv ${Store.d.level}</span>${UI.bar('xp', Store.d.xp, Hero.xpNext())}</div>
        <button class="btn small" id="mMagic">${pxIcon('book')}<span>Magic</span></button><button class="btn small" id="mPractice">${pxIcon('note')}<span>Practice</span></button>${UI.micChip()}</div>
      <button class="rd-edge l" id="rdL" aria-label="Back to the area before"></button><button class="rd-edge r" id="rdR" aria-label="On to the next area"></button>
      <div class="rd-card win" id="rdCard" hidden></div>
      <div class="rd-bar plate">${bar}</div>
      <div class="rd-curtain" id="rdCurtain"><b></b></div>
    </div>`, 'map');
    const root = $('.rd-map'); this.root = root;
    $('#mBack').onclick = () => Worlds.open(true);
    $('#mMagic').onclick = () => MagicBook.open();
    $('#mPractice').onclick = () => Practice.open();
    $('#rdL').onclick = () => this.go(this.area - 1);
    $('#rdR').onclick = () => this.go(this.area + 1);
    $$('.rd-stop', root).forEach(s => s.onclick = () => this.pick(+s.dataset.i));
    this.drag();
    Stage.beat = () => Band.playing ? Band.nowBeat() : null;
    Stage.mount(root, {
      scene: w.id + (this.area + 1),
      px: () => { const W = root.clientWidth, H = root.clientHeight; return Math.max(1, W > H ? Math.max(H / 270, W / 480) : W < 600 ? W / 190 : H / 290); },
      groundAt: () => this.groundAt(),
      onResize: () => { if (this.hero) this.look(this.lookX, 0); }
    });
    this.cast();
    this.look(this.home(this.stand), 0);
    this.paintBar(); this.follow(this.tok);
    const song = (home ? 'free_' : 'lost_') + w.id;
    if (!(Band.playing && Music.playing && Music.song && Music.song.score === song)) Music.play({ score: song });
    const after = () => MagicBook.news(() => { if (UI.screen === 'map' && Prog.knows('heal') && !this.pet) MapScreen.open(w.id); });
    if (this.won) this.cheer(after); else after();
  },
  groundAt() {
    const r = this.root, W = r.clientWidth, H = r.clientHeight, bar = $('.rd-bar', r);
    // portrait with the card open: the characters stand just above it
    if (this.sel !== null && H > W) { const top = $('#rdCard', r).offsetTop; return Math.min(208 * Stage.px, top - Math.max(40, 22 * Stage.px)) / H; }
    const room = H - (bar ? bar.offsetHeight : 80) - 14 - 8 * Stage.px;
    return (H > W ? Math.min(room, H * 0.68) : Math.min(208 * Stage.px, room)) / H;
  },
  /* where the camera can go: never past the painted picture */
  clamp(x, extra) { const e = extra || 0, lo = Stage.w / 2 - e, hi = 480 - Stage.w / 2 + e; return lo > hi ? 240 : Math.max(lo, Math.min(hi, x)); },
  /* the middle of the picture when the bard is in it, else the bard */
  home(x) { return Math.abs(x - 240) < Stage.w / 2 - 22 ? 240 : x + 40; },
  look(x, ms) { this.lookX = x; Stage.pan(this.clamp(x, this.sel !== null ? 90 : 0), ms); },
  spot(i) { const n = this.w.nodes[i]; return n.boss ? GUARD_X : AREA_X[n.area][this.w.nodes.filter((m, k) => m.area === n.area && k < i).length]; },
  here() { return this.w.nodes.map((n, i) => i).filter(i => this.w.nodes[i].area === this.area); },
  state(i) { const n = this.w.nodes[i]; return Store.wd(this.w.id).beaten[n.id] ? 'done' : Prog.nodeOpen(this.w, i) ? 'open' : 'locked'; },
  /* put the friends, the monsters and the bard of this area on the stage */
  cast(enterFrom) {
    const w = this.w;
    Object.keys(Stage.actors).forEach(id => { const a = Stage.actors[id]; Stage.order.splice(Stage.order.indexOf(a), 1); delete Stage.actors[id]; });
    this.mons = {};
    this.here().forEach(i => {
      const n = w.nodes[i], e = ENEMIES[n.enemy], hide = this.won && this.won.first && this.won.i === i;
      const st = hide ? 'open' : this.state(i);
      const a = Stage.actor('n' + i, { spr: enemySpr(e), fallback: Art.monster(e.kind, e.c1, e.c2), x: this.spot(i), layer: 1 });
      this.mons[i] = a; this.dress(i, st);
    });
    const cur = w.nodes[this.at].area === this.area, first = this.here().find(i => this.state(i) !== 'done');
    const stand = cur ? this.spot(this.at) - this.gap(this.at) : first !== undefined ? this.spot(first) - this.gap(first) : 55;
    this.stand = Math.max(60, stand);
    this.pet = Prog.knows('heal') ? Stage.actor('pet', { spr: 'kitten', layer: 3, x: this.stand - 27 }) : null;
    this.hero = Road.bard(this.stand, 2);
    if (enterFrom) {
      const from = enterFrom < 0 ? this.stand - 90 : this.stand + 90;
      this.hero.x = from; Road.walk(this.hero, this.stand, 800);
      if (this.pet) { this.pet.x = from - 27; Road.walk(this.pet, this.stand - 27, 880); }
    }
    this.labels();
    $('#rdL').hidden = this.area === 0; $('#rdR').hidden = this.area === 2;
    $('#rdL').innerHTML = this.area ? `<i>‹</i><span>${w.areas[this.area - 1].name}</span>` : '';
    $('#rdR').innerHTML = this.area < 2 ? `<i>›</i><span>${w.areas[this.area + 1].name}</span>` : '';
  },
  gap(i) { return this.w.nodes[i].boss ? 56 : 44; },
  dress(i, st) {
    const a = this.mons[i], n = this.w.nodes[i]; if (!a) return;
    const shade = st === 'locked' ? { c: n.boss ? '#1b0b2e' : '#150d2e', until: Infinity } : n.boss && st !== 'done' ? { c: '#2a0f45', until: Infinity } : null;
    a.noise(st !== 'done' && (st === 'open' || n.boss)); a.strong = n.boss; a.fl = shade;
    a.st = st;
  },
  /* one tap target over every character, with its stars or what it needs */
  labels() {
    const w = this.w, wd = Store.wd(w.id), box = $('#rdLabels');
    box.innerHTML = this.here().map(i => {
      const n = w.nodes[i], a = this.mons[i], st = a.st;
      const tag = st === 'done' ? UI.starsHtml(wd.stars[n.id] || 1) : st === 'locked' ? pxIcon('lock') : `<em>${n.boss ? 'Guardian' : 'Fight!'}</em>`;
      return `<button class="rd-mon ${st}" data-i="${i}" aria-label="${ENEMIES[n.enemy].name}, ${st === 'done' ? 'a friend' : st}"><span class="rd-tag">${tag}</span></button>`;
    }).join('');
    $$('.rd-mon', box).forEach(b => b.onclick = () => this.pick(+b.dataset.i));
    this.place();
  },
  place() {
    const k = Stage.px;
    $$('#rdLabels .rd-mon').forEach(b => {
      const a = this.mons[+b.dataset.i]; if (!a) return;
      const wd = Math.max(56, a.wide * k), ht = Math.max(60, a.tall * k);
      b.style.width = wd + 'px'; b.style.height = ht + 'px';
      b.style.transform = `translate(${Math.round(Stage.X(a.x) * k - wd / 2)}px, ${Math.round(Stage.ground * k - ht)}px)`;
    });
  },
  /* keeps the tags over their owners, and lets freed friends dance */
  follow(tok) {
    let beat = -1, t = 0;
    const step = now => {
      if (this.tok !== tok || UI.screen !== 'map' || !this.root.isConnected) return;
      requestAnimationFrame(step);
      if (!Stage.cv) return;
      this.place();
      const b = Stage.b !== null ? Math.floor(Stage.b) : null;
      const tick = b !== null ? b !== beat : now - t > 900;
      if (!tick) return;
      beat = b; t = now;
      const home = Prog.worldDone(this.w), done = this.here().filter(i => this.mons[i] && this.mons[i].st === 'done');
      if (home) done.forEach((i, k) => { if (((b || 0) + k) % 2 === 0) this.mons[i].hop(9, 320); });
      else if (done.length && Math.random() < 0.3) this.mons[done[Math.floor(Math.random() * done.length)]].hop(8, 300);
    };
    requestAnimationFrame(step);
  },
  paintBar() {
    const w = this.w, wd = Store.wd(w.id);
    const next = w.nodes.findIndex((n, i) => !wd.beaten[n.id] && Prog.nodeOpen(w, i));
    $$('.rd-stop', this.root).forEach(s => {
      const i = +s.dataset.i, n = w.nodes[i], st = this.state(i), stars = wd.stars[n.id] || 0;
      s.className = `rd-stop ${st}${n.boss ? ' boss' : ''}${i === next ? ' now' : ''}${i === this.at ? ' at' : ''}`;
      s.innerHTML = `<span class="rd-num">${n.boss ? pxIcon('crown') : st === 'locked' ? pxIcon('lock') : i + 1}</span><span class="rd-st">${st === 'done' ? '★'.repeat(stars) : ''}</span>`;
      s.setAttribute('aria-label', `${ENEMIES[n.enemy].name}, ${st === 'done' ? stars + ' stars' : st}`);
    });
    $$('.rd-group', this.root).forEach((g, k) => g.classList.toggle('on', k === this.area));
  },
  /* walk on to another area, behind a curtain */
  go(area, then) {
    if (area < 0 || area > 2 || this.busy || area === this.area) { if (then && area === this.area) then(); return; }
    const dir = area > this.area ? 1 : -1, tok = this.tok;
    this.busy = true; this.closeCard(); Snd.fx('step');
    Road.walk(this.hero, this.hero.x + dir * 45, 420);
    const c = $('#rdCurtain'); c.firstChild.textContent = this.w.areas[area].name; c.classList.add('on');
    setTimeout(() => {
      if (this.tok !== tok || UI.screen !== 'map') return;
      this.area = area;
      Stage.scene(this.w.id + (area + 1), 0); this.cast(-dir); this.paintBar();
      this.look(dir > 0 ? 0 : 480, 0); this.look(this.home(this.stand), 900);
      setTimeout(() => { c.classList.remove('on'); this.busy = false; if (then) setTimeout(() => { if (this.tok === tok) then(); }, 250); }, 260);
    }, 430);
  },
  /* drag to look around; a long swipe at the edge goes to the next area */
  drag() {
    const pad = $('#rdPad'); let x0 = null, cam0 = 0, moved = 0;
    pad.addEventListener('pointerdown', e => { x0 = e.clientX; cam0 = Stage.cam.x; moved = 0; try { pad.setPointerCapture(e.pointerId); } catch (x) {} });
    pad.addEventListener('pointermove', e => { if (x0 === null || this.busy) return; moved = e.clientX - x0; if (Math.abs(moved) > 8) { this.lookX = this.clamp(cam0 - moved / Stage.px); Stage.pan(this.lookX, 0); } });
    const up = () => {
      if (x0 === null) return; x0 = null;
      const edge = moved < 0 ? cam0 >= this.clamp(999) - 4 : cam0 <= this.clamp(-999) + 4;
      if (Math.abs(moved) > 70 && edge) this.go(this.area + (moved < 0 ? 1 : -1));
      else if (Math.abs(moved) < 8) this.closeCard();
    };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', () => { x0 = null; });
  },
  /* walk to a place and open its card */
  pick(i) {
    const w = this.w, n = w.nodes[i];
    if (this.busy) return;
    if (n.area !== this.area) { this.go(n.area, () => this.pick(i)); return; }
    if (this.state(i) === 'locked') {
      const need = w.nodes[i - 1];
      UI.toast(n.boss ? 'Beat every friend in this land first.' : `Beat ${ENEMIES[need.enemy].name} first.`, 2500); Snd.fx('miss'); this.mons[i].hop(5, 240); this.closeCard(); return;
    }
    Snd.fx('tap'); this.closeCard();
    const to = this.spot(i) - this.gap(i), ms = Math.min(1100, Math.max(1, Math.abs(to - this.hero.x) * 9)), tok = this.tok, seq = this.seq = (this.seq || 0) + 1;
    this.at = i; this.stand = to; this.paintBar();
    if (Math.abs(to - this.hero.x) > 2) {
      Road.walk(this.hero, to, ms); if (this.pet) Road.walk(this.pet, to - 27, ms + 90);
      for (let t = 0; t < ms; t += 260) setTimeout(() => { if (this.tok === tok && this.seq === seq) Snd.fx('step'); }, t);
    }
    this.look((to + this.spot(i)) / 2, ms);
    setTimeout(() => { if (this.tok === tok && this.seq === seq && UI.screen === 'map') this.card(i); }, ms);
  },
  closeCard() {
    const c = $('#rdCard'); if (!c) return;
    const was = this.sel; this.sel = null; this.seq = (this.seq || 0) + 1;
    if (was === null) return;
    c.hidden = true; this.root.classList.remove('carding'); Stage.layout();
  },
  /* the promise of the battle: what you will read */
  card(i) {
    const w = this.w, n = w.nodes[i], e = ENEMIES[n.enemy], wd = Store.wd(w.id), c = $('#rdCard');
    const d = Road.dials(n), bpm = Math.round(n.bpm * (Store.d.tempo || 1)), song = BAND_SONGS[n.boss ? w.songs.boss : w.songs.battle];
    const news = Road.news(w, i), fresh = !wd.beaten[n.id];
    let staff = '', key = '';
    try { const ph = Road.example(d, w.style, song); key = ph.key; staff = Road.staff(ph, { beat: 52 }); } catch (err) { console.warn('example', err); staff = '<p class="muted small">No example bar this time.</p>'; }
    const stars = wd.stars[n.id] || 0, soft = Store.d.losses[n.id];
    c.innerHTML = `<button class="rd-x" id="rdX" aria-label="Close">×</button><div class="rd-scroll">
      <h3>${e.name}</h3><p class="rd-sub">${n.boss ? 'Guardian of this land' : w.areas[n.area].name} ${wd.beaten[n.id] ? UI.starsHtml(stars) : ''}</p>
      <p class="rd-read">You will read</p><p class="rd-title">${Road.title(d)}</p>
      <div class="rd-chips">${Road.chips(d, key).map(t => `<span>${t}</span>`).join('')}</div>
      <div class="rd-mini">${staff}</div>
      ${news ? `<p class="rd-news${fresh ? ' fresh' : ''}">${fresh ? '<b>New</b> ' : ''}${news.replace(/^New: /, '').replace(/^New land: /, 'Welcome to ').replace(/^./, c => c.toUpperCase())}</p>` : ''}
      <p class="rd-tempo">${d.bars === 1 ? '1 bar' : d.bars + ' bars'} at a time, ${Road.tempoWord(bpm)}: ${bpm} beats a minute</p>
      ${n.boss && Prog.knows('shield') ? `<p class="rd-hint">${pxIcon('bang')}Every third attack is a BIG one. Save a gem for Shield.</p>` : ''}
      ${soft ? `<p class="ok small">Courage: it hits ${Math.round(100 - 100 * Rules.courage(soft))}% softer now.</p>` : ''}</div>
      <div class="rd-go"><button class="btn small" id="rdWarm">Warm up</button><button class="btn gold big" id="rdPlay">Play</button></div>`;
    this.sel = i; this.root.classList.add('carding'); c.hidden = false;
    Stage.layout();
    const root = this.root, landscape = root.clientWidth > root.clientHeight;
    if (landscape) {
      // the card takes one side, the two characters stand in the other
      const share = c.offsetWidth / root.clientWidth, left = this.spot(i) > 300;
      c.classList.toggle('left', left); root.classList.toggle('cardleft', left);
      const mid = (this.spot(i) + this.stand) / 2, want = mid + (left ? -share : share) * Stage.w / 2;
      this.lookX = want; Stage.pan(this.clamp(want, 150), 500);
    } else { c.classList.remove('left'); this.look((this.stand + this.spot(i)) / 2, 300); }
    $('#rdX').onclick = () => { this.closeCard(); this.look(this.home(this.stand), 400); };
    $('#rdWarm').onclick = () => { Store.d.at = { w: w.id, n: i }; Store.save(); Practice.warmUp(w, n); };
    $('#rdPlay').onclick = () => this.fight(i);
  },
  fight(i) {
    if (this.busy) return; this.busy = true;
    const w = this.w, n = w.nodes[i], wd = Store.wd(w.id);
    Snd.ensure();
    this.before = { who: Store.who, w: w.id, i, beaten: !!wd.beaten[n.id], stars: wd.stars[n.id] || 0 };
    Store.d.at = { w: w.id, n: i }; Store.save();
    $('#rdCard').hidden = true; this.root.classList.add('going');
    Stage.dim(0.45, 350); Snd.fx('spell');
    this.mons[i].fl = null; this.mons[i].flash('#ffffff', 90).hop(18, 360).lunge(-22, 420);
    Stage.shake(3, 300);
    const tok = this.tok;
    setTimeout(() => { if (this.tok !== tok || UI.screen !== 'map') return; $('#rdCurtain').firstChild.textContent = ''; $('#rdCurtain').classList.add('on'); }, 380);
    setTimeout(() => { if (this.tok !== tok || UI.screen !== 'map') return; Music.stop(); Battle.start(w.id, i); }, 640);
  },
  /* something was just won: the friend cheers, stars fly in, the next one wakes */
  cheer(done) {
    const w = this.w, i = this.won.i, first = this.won.first, tok = this.tok, wd = Store.wd(w.id), n = w.nodes[i];
    const later = (ms, fn) => setTimeout(() => { if (this.tok === tok && UI.screen === 'map') fn(); }, ms);
    const next = w.nodes.findIndex((m, k) => !wd.beaten[m.id] && Prog.nodeOpen(w, k));
    this.busy = true;
    this.look(this.spot(i) - 30, 0);
    const tag = () => $(`#rdLabels .rd-mon[data-i="${i}"]`);
    if (tag()) tag().classList.add('wait');
    later(450, () => {
      const a = this.mons[i];
      this.won = null; this.dress(i, 'done'); this.labels(); if (tag()) tag().classList.add('wait');
      if (first) { Stage.flash('#ffffff', 260); Stage.shake(3, 300); FX.burst(a); }
      a.hop(24, 460); FX.notes(a, 8); Snd.fx('big');
      this.hero.play('cast_release'); if (this.pet) this.pet.play('cheer');
      FX.text(first ? 'Friend!' : 'Better!', a.x, Math.min(a.tall, 96) + 30, { color: 'gold', size: 14, ms: 1300 });
    });
    later(950, () => this.flyStars(tag(), wd.stars[n.id] || 1));
    later(2100, () => {
      this.mons[i] && this.mons[i].hop(14, 340);
      const go = () => {
        this.busy = false;
        if (n.boss) { this.homecoming(); done(); return; }
        if (first && next >= 0 && w.nodes[next].area === this.area) {
          const m = this.mons[next];
          this.dress(next, 'open'); m.noise(false); Snd.fx('miss');
          later(120, () => { m.noise(true); m.flash('#ff7ad9', 220).hop(16, 380); Stage.shake(2, 260); FX.text('!', m.x, Math.min(m.tall, 96) + 8, { color: 'red', size: 20, ms: 900 }); });
          this.labels(); this.paintBar();
        }
        later(700, done);
      };
      if (first && next >= 0 && !n.boss && w.nodes[next].area !== this.area) {
        this.busy = false; this.go(w.nodes[next].area, () => { const m = this.mons[next]; m.flash('#ff7ad9', 220).hop(16, 380); done(); });
      } else go();
    });
  },
  flyStars(to, n) {
    if (!to) return;
    const r = $('.rd-tag', to).getBoundingClientRect(), W = this.root.clientWidth, H = this.root.clientHeight;
    to.classList.add('flying');
    for (let k = 0; k < n; k++) setTimeout(() => {
      if (!this.root.isConnected) return;
      const s = document.createElement('i'); s.className = 'rd-fly'; s.textContent = '★';
      s.style.left = W / 2 + (k - 1) * 90 + 'px'; s.style.top = H * 0.28 + 'px';
      this.root.appendChild(s); Snd.fx('star');
      requestAnimationFrame(() => requestAnimationFrame(() => { s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px'; s.classList.add('go'); }));
      setTimeout(() => { s.remove(); if (k === n - 1) to.classList.remove('wait', 'flying'); }, 800);
    }, k * 220);
  },
  /* the guardian is free: the whole land dances */
  homecoming() {
    const w = this.w;
    FX.confetti(); setTimeout(() => this.root.isConnected && FX.confetti(), 700);
    const d = document.createElement('div'); d.className = 'rd-home win';
    d.innerHTML = `${Road.emblem(w, true)}<h2>${Road.songName(w)} is home!</h2><p>Your friends are dancing.</p><div class="row-end"><button class="btn small ghost" id="hOk">Stay here</button><button class="btn gold" id="hBook">Perform it</button></div>`;
    this.root.appendChild(d);
    $('#hOk', d).onclick = () => d.remove();
    $('#hBook', d).onclick = () => Songbook.open();
  }
};
