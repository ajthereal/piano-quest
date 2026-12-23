/* ==== STORY: the painted-screen helper, the hold-to-confirm dialog, the opening and the talks on each land ====
   Words are in js/data/story.js. Every small screen (title, setup, choir ...) paints itself with Paint. */
'use strict';

/* ---- a full screen painted by the Stage: scenery behind, characters standing where the HTML says ---- */
const Paint = {
  assets: null,   // the promise of the pixel art (set in main.js)
  /* o: scene, floor (selector: characters stand on the bottom of this element), span (least scene pixels across),
        cover (the painting reaches the top of a tall screen), front (false: without the layer in front), vig (how dark the corners are, 0 to 1), room (scene pixels that must fit above the floor), px() (css px per scene pixel, instead of span), place() (make the actors; called again after a re-layout) */
  mount(o) {
    const root = $('#app .screen'), box = () => $(o.floor || '.p-arena', root), P = this;
    Stage.beat = () => Band.playing ? Band.nowBeat() : null;
    const floorY = () => box().getBoundingClientRect().bottom - root.getBoundingClientRect().top - (o.lift === undefined ? 10 : o.lift);
    P.root = root; P.place = null;
    Stage.mount(root, {
      scene: o.scene, watch: box(), front: o.front, vig: o.vig,
      px: o.px || (() => {
        const r = root.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        // the title painting on an upright screen: as big as in a battle, and the land takes most of the height
        if (o.scene === 'title' && r.height > r.width) {
          const px = Math.floor(Math.min(r.width / 180, r.height / 300) * dpr + 0.01) / dpr;
          if (!o.floor) { const b = box(); b.style.marginBottom = ''; const over = floorY() - (r.height * 0.38 + 124 * px); if (over > 0) b.style.marginBottom = over + 'px'; }   // 124: hill tops to ground
          return px;
        }
        let want = Math.max(r.width / 480, Math.min(r.height / 270, r.width / (o.span || 220)));
        if (o.cover) want = Math.max(want, Math.min(floorY() / ((SCENE_ART[o.scene] || {}).ground || 208), r.width / 180));
        if (o.room) want = Math.min(want, floorY() / o.room);
        // never wider than the painting, or its edges show twice
        return Math.max(Math.floor(want * dpr + 0.01), Math.ceil(r.width * dpr / 480 - 0.01)) / dpr;
      }),
      groundAt: () => floorY() / root.getBoundingClientRect().height,
      onResize: () => { if (P.place && P.root === root) P.place(); }
    });
    P.place = () => { if (Stage.el !== root) return; Stage.actors = {}; Stage.order = []; if (o.place) o.place(); };
    P.place();
    const again = () => { if (Stage.el === root) { Stage.layout(); P.place(); } };
    if (P.assets) P.assets.then(again);
    if (document.fonts) document.fonts.ready.then(again);
  },
  /* an actor whose feet are at a css point of the screen. o: spr | enemy, flip, noise, dark, id */
  at(id, cssX, cssY, o) {
    o = o || {};
    const e = o.enemy && ENEMIES[o.enemy], h = Math.round(Stage.ground - cssY / Stage.px);
    const a = Stage.actor(id, { spr: e ? enemySpr(e) : o.spr, fallback: e ? Art.monster(e.kind, e.c1, e.c2) : o.spr === 'kitten' ? null : Art.hero(), x: Stage.worldX(cssX), h, flip: o.flip, layer: -h });
    if (h) a.drawShadow = function (g) { const w = Math.max(10, Math.round(this.wide * 0.8) & ~1), s = Stage.shadow(w); g.globalAlpha = 0.38 * this.alpha; g.drawImage(s, Stage.X(this.x) - w / 2, Stage.ground - Math.round(this.h) - Math.ceil(s.height / 2)); g.globalAlpha = 1; };
    if (o.noise) a.noise(true);
    if (o.dark) a.flash('#140c2c', 1e12);
    return a;
  },
  /* feet at the bottom middle of an element */
  stand(id, el, o) {
    if (!el) return null;
    const b = el.getBoundingClientRect(), r = this.root.getBoundingClientRect();
    return this.at(id, b.left - r.left + b.width / 2, b.bottom - r.top, o);
  },
  has(spr, anim) { const s = Assets.sprites[spr]; return !!(s && s.anims && s.anims[anim]); },
  /* a slow look left and right, so the far scenery drifts */
  drift(amp) {
    const root = this.root; let dir = 1;
    const go = () => { if (Stage.el !== root) return; if (!Stage.calm()) Stage.pan(240 + dir * amp, 11000); dir = -dir; setTimeout(go, 11000); };
    go();
  },
  /* repeat something while this screen is up */
  every(ms, fn) { const root = this.root, t = setInterval(() => { if (Stage.el !== root) clearInterval(t); else fn(); }, ms); return t; },

  /* ---- a choir in rows, not a grid. items: [{ id, w (scene pixels) }] ---- */
  rows(items, unitsWide) {
    const rows = [[]]; let used = 0;
    items.forEach(it => { if ((it.br || used + it.w > unitsWide) && rows[rows.length - 1].length) { rows.push([]); used = 0; } rows[rows.length - 1].push(it); used += it.w; });
    return rows;
  },
  /* the biggest pixel size at which everyone fits into the box */
  choirPx(items, box, max) {
    const dpr = window.devicePixelRatio || 1, r = box.getBoundingClientRect();
    let k = Math.max(1, Math.floor((max || 4) * dpr));
    for (; k > 1; k--) { const px = k / dpr, n = this.rows(items, r.width / px - 36).length; if (r.height < 260 ? 78 + (n - 1) * 30 <= r.height / px : 86 + (n - 1) * 40 <= r.height / px) break; }   // room for the tall back row, and every face shows (short phones overlap more, so nobody gets tiny)
    return k / dpr;
  },
  /* wooden steps under every row but the front one. spots: what choirSpots gave */
  risers(spots) {
    const rows = {}; spots.forEach(s => { (rows[Math.round(s.y)] = rows[Math.round(s.y)] || []).push(s); });
    const ys = Object.keys(rows).map(Number).sort((a, b) => a - b), px = Stage.px;
    ys.slice(0, -1).forEach((y, i) => {
      const x0 = Stage.worldX(Math.min(...rows[y].map(s => s.x - s.w / 2))) - 5, x1 = Stage.worldX(Math.max(...rows[y].map(s => s.x + s.w / 2))) + 5, h = Math.round(Stage.ground - y / px), deep = Math.round((ys[i + 1] - y) / px);
      Stage.prop('riser' + i, -h - 0.5, g => {
        const a = Stage.X(x0), w = Stage.X(x1) - a, t = Stage.Y(h) - 3;
        g.fillStyle = '#2a1430'; for (let k = 0; k <= Math.round(w / 64); k++) { const n = Math.max(1, Math.round(w / 64)), x = Math.round(a + 3 + k * (w - 10) / n); g.fillRect(x, t + 10, 4, deep - 6); g.fillStyle = '#4a2440'; g.fillRect(x, t + 10, 1, deep - 6); g.fillStyle = '#2a1430'; }
        g.fillStyle = '#1d0f26'; g.fillRect(a - 1, t - 1, w + 2, 12); g.fillStyle = '#7c4238'; g.fillRect(a, t, w, 10); g.fillStyle = '#c98a55'; g.fillRect(a, t, w, 2); g.fillStyle = '#96553f'; g.fillRect(a, t + 2, w, 3); g.fillStyle = '#5a2c33'; g.fillRect(a, t + 8, w, 2);
        for (let x = a + 22; x < a + w - 4; x += 31) { g.fillRect(x, t + 1, 1, 8); }
      });
    });
  },
  /* css positions { id, x, y, w } inside the screen: the back row first */
  choirSpots(items, box) {
    const r = box.getBoundingClientRect(), o = this.root.getBoundingClientRect(), px = Stage.px, rows = this.rows(items, r.width / px - 36), n = rows.length;
    const step = n > 1 ? Math.min(54 * px, (r.height - (r.height < 260 ? 76 : 84) * px) / (n - 1)) : 0, out = [];
    rows.forEach((row, i) => {
      const total = row.reduce((s, it) => s + it.w, 0) * px, gap = Math.min(14 * px, Math.max(0, r.width - total) / (row.length + 1));
      let x = r.left - o.left + (r.width - total - gap * (row.length - 1)) / 2;
      row.forEach(it => { out.push({ id: it.id, it, x: x + it.w * px / 2, y: r.bottom - o.top - 6 - (n - 1 - i) * step, w: it.w * px }); x += it.w * px + gap; });
    });
    return out;
  }
};

/* ---- our own "are you sure": the button must be held ---- */
const Ask = {
  hold(title, text, yes, onYes) {
    const o = UI.overlay(`<h2>${title}</h2><p>${text}</p><p class="muted">Hold the red button to do it.</p>
      <div class="row-end"><button class="btn gold" id="akNo">Keep it</button><button class="btn danger hold" id="akYes"><i></i><span>${yes}</span></button></div>`);
    const b = $('#akYes', o); let t = 0;
    const stop = () => { clearTimeout(t); b.classList.remove('holding'); };
    const start = e => { if (e.repeat) return; stop(); b.classList.add('holding'); t = setTimeout(() => { UI.closeOverlay(); onYes(); }, 1600); };
    b.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel', 'keyup'].forEach(n => b.addEventListener(n, stop));
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') start(e); });
    b.addEventListener('contextmenu', e => e.preventDefault());
    $('#akNo', o).onclick = () => UI.closeOverlay();
  }
};

/* ---- letters that appear one by one; a second call to the returned function shows them all ---- */
function typeOn(el, text) {
  let n = 0; el.setAttribute('aria-label', text); el.textContent = '';
  const full = () => { clearInterval(t); el.innerHTML = esc(text); n = text.length; };
  // the unseen rest keeps its place, so the box never jumps
  const t = setInterval(() => { n += 2; if (n >= text.length || !el.isConnected) return full(); el.innerHTML = esc(text.slice(0, n)) + `<span class="unseen">${esc(text.slice(n))}</span>`; }, 22);
  return () => { if (n >= text.length) return false; full(); return true; };
}

/* ---- the opening: five staged scenes ---- */
const Story = {
  open(i) {
    i = i || 0;
    const pg = OPENING[i], last = i === OPENING.length - 1, name = Store.d.name;
    UI.show(`<div class="screen pq story-scr">
      <div class="topbar"><button class="btn small ghost" id="sSkip">Skip</button><span class="dots">${OPENING.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</span>${UI.micChip()}</div>
      <div class="p-arena"></div>
      <div class="talk-box win"><h2>${pg.title}</h2>${pg.lines.map(() => '<p></p>').join('')}<div class="row-end"><button class="btn gold" id="sNext">${last ? 'Begin!' : 'Next'}</button></div></div>
    </div>`, 'story');
    const ps = $$('.talk-box p'), texts = pg.lines.map(l => l.replace(/\{name\}/g, name));
    let line = 0, hurry = typeOn(ps[0], texts[0]);
    ps.slice(1).forEach((p, j) => { p.innerHTML = `<span class="unseen">${esc(texts[j + 1])}</span>`; });
    const finish = () => { Store.d.seenIntro = true; Store.save(); Music.stop(); Worlds.open(); };
    const next = () => {
      if (hurry()) return;
      if (++line < texts.length) { hurry = typeOn(ps[line], texts[line]); return; }
      Snd.fx('page'); if (last) finish(); else Story.open(i + 1);
    };
    $('#app .screen').onclick = e => { if (!e.target.closest('button')) next(); };
    $('#sNext').onclick = next;
    $('#sSkip').onclick = () => { Snd.fx('tap'); finish(); };
    Paint.mount({ scene: pg.scene, span: 230, cover: pg.scene !== 'title', room: 118, place: () => this.stage(pg.act) });
    if (!Music.playing || Music.song !== SONGS.story) Music.play(SONGS.story);
  },
  /* who stands on the stage, and what happens */
  stage(act) {
    const b = $('.p-arena').getBoundingClientRect(), o = Paint.root.getBoundingClientRect(), y = b.bottom - o.top - 10, X = f => b.left - o.left + b.width * f, U = b.height / Stage.px;
    if (act === 'sing') {
      const friends = [Paint.at('p1', X(0.2), y, { enemy: 'toad', flip: true }), Paint.at('p2', X(0.5), y, { enemy: 'kitsune' }), Paint.at('p3', X(0.8), y, { enemy: 'owl' })];
      Paint.every(900, () => { const a = friends[(Math.random() * 3) | 0]; a.hop(8); FX.notes(a, 2); });
    } else if (act === 'birds') {
      const birds = [0, 1, 2].map(k => { const a = Paint.at('b' + k, X(0.2 + k * 0.3), y, { enemy: 'pigeon', flip: k === 0 }); a.h = Math.min(U - 50, 34 + (k % 2) * 30); a.shade = false; a.drawShadow = () => {}; return a; });
      Paint.every(1000, () => { const a = birds[(Math.random() * 3) | 0]; a.hop(9); FX.notes(a, 1, 'gold'); });
    } else if (act === 'king') {
      Stage.dim(0.35, 800);
      const k = Paint.at('king', X(0.5), y, { enemy: 'king', noise: true });
      Paint.every(1100, () => { Stage.shake(2, 500); k.hop(5); FX.spray(k.x, k.tall * 0.6, RAMP.noise, 18, 90, 700, { type: 3 }); });
      FX.after(500, () => Stage.flash('#b03ad0', 300));
    } else if (act === 'stolen') {
      Stage.dim(0.3, 500);
      const k = Paint.at('king', X(0.5), y, { enemy: 'king', noise: true });
      const fly = () => this.lights(k.x, Math.min(k.tall * 0.55, 60));
      fly(); Paint.every(2600, fly);
    } else {
      const hero = Paint.at('hero', X(0.46), y, { spr: heroBattleId() });
      Paint.at('pet', X(0.46) + 34 * Stage.px, y, { spr: 'kitten' });
      Paint.every(1700, () => { hero.play('cast', { once: true }); FX.notes(hero, 3); });
    }
  },
  /* seven coloured lights torn away into the sky */
  lights(x, h) {
    ['gold', 'green', 'purple', 'red', 'orange', 'cyan', 'white'].forEach((r, i) => {
      const col = RAMP[r], an = 0.2 + i * (Math.PI - 0.4) / 6;
      FX.add('fx', 1900, (g, p) => {
        const d = 24 + p * p * Math.max(Stage.w, 200) * 0.75 + p * 26, sx = Stage.X(x + Math.cos(an) * d + Math.sin(p * 9 + i) * 5 * p), sy = Stage.Y(h + Math.sin(an) * d);
        FX.light(g, col[2], sx, sy, 8); g.fillStyle = col[1]; FX.disc(g, sx, sy, 3); g.fillStyle = col[0]; FX.disc(g, sx, sy, 1);
        FX.part(x + Math.cos(an) * d, h + Math.sin(an) * d, 0, -8, 30, 420, col[1], 0, 1);
      }, null, i * 90);
    });
  }
};

/* ---- a talk on a land: both speakers stand there ---- */
const Scene = {
  /* lines: [[who, text]]; opts: { w (land), freed (the guardian is free of noise) }; done: what comes after */
  play(lines, opts, done) {
    if (!lines || !lines.length) { done && done(); return; }
    const w = opts.w, g = w.nodes.find(n => n.boss), gid = g && g.enemy, gname = (ENEMIES[gid] || {}).name || '';
    UI.show(`<div class="screen pq scene-scr${opts.freed ? ' freed' : ''}">
      <div class="topbar"><button class="btn small ghost" id="scSkip">Skip</button><span class="area-name">${esc(w.name)}</span>${UI.micChip()}</div>
      <div class="p-arena"><div class="spot sp-bard"></div><div class="spot sp-guard"></div></div>
      <div class="talk-box win" id="scBox"><div class="talk-name" id="scName"></div><p id="scText"></p><div class="row-end"><span class="dots" id="scDots"></span><button class="btn gold" id="scNext">Next</button></div></div>
    </div>`, 'scene');
    const name = { n: '', b: Store.d.name, g: gname.replace(/^The /, '') };
    let i = 0, hurry, ended = false, hero, guard;
    const finish = () => { if (ended) return; ended = true; done && done(); };
    const talk = () => {
      const who = lines[i][0];
      if (who === 'b' && hero) { hero.hop(6); hero.play('cast', { once: true }); }
      if (who === 'g' && guard) guard.hop(8);
    };
    const show = () => {
      const [who, text] = lines[i];
      $('#scName').textContent = name[who]; $('#scName').style.visibility = who === 'n' ? 'hidden' : '';
      $('#scBox').className = 'talk-box win who-' + who;
      hurry = typeOn($('#scText'), text.replace(/\{name\}/g, Store.d.name));
      $('#scDots').innerHTML = lines.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
      $('#scNext').textContent = i < lines.length - 1 ? 'Next' : 'Go on';
      talk();
    };
    const next = () => { if (hurry()) return; Snd.fx('tap'); if (i < lines.length - 1) { i++; show(); } else finish(); };
    $('#app .screen').onclick = e => { if (!e.target.closest('button')) next(); };
    $('#scNext').onclick = next;
    $('#scSkip').onclick = () => { Snd.fx('tap'); finish(); };
    Paint.mount({
      scene: w.id + (opts.freed ? 3 : 1), span: 200, cover: true, room: 112, place: () => {
        hero = Paint.stand('hero', $('.sp-bard'), { spr: heroBattleId() });
        if (Prog.knows('heal')) { const p = $('.sp-bard').getBoundingClientRect(); Paint.at('pet', p.left + p.width / 2 + 32 * Stage.px, p.bottom - Paint.root.getBoundingClientRect().top, { spr: 'kitten' }); }
        if (gid) guard = Paint.stand('guard', $('.sp-guard'), { enemy: gid, noise: !opts.freed });
      }
    });
    show();
  },
  seen(wid, part) { const c = Store.d.chapters = Store.d.chapters || {}; return !!(c[wid] && c[wid][part]); },
  mark(wid, part) { const c = Store.d.chapters = Store.d.chapters || {}; c[wid] = Object.assign({}, c[wid], { [part]: true }); Store.save(); }
};
