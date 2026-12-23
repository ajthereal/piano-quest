/* ==== PIXEL ASSETS: loads assets/manifest.json and draws sprite-sheet animations ====
   Anything missing falls back to the SVG art in art.js, so the game always has something to show. */
'use strict';
const ASSET_ALIAS = {
  hero_battle: 'bard_battle', hero_map: 'bard_overworld', map: 'world_map',
  slime: 'static_slime', beetle: 'buzz_beetle', toad: 'grumble_toad', bat: 'clatter_bat', moth: 'mute_moth',
  wolf: 'rattle_wolf', crab: 'crackle_crab', golem: 'echo_golem', wyrm: 'feedback_wyrm', king: 'noise_king',
  fx_spell_hit: 'hit_spark', fx_noise_hit: 'noise_hit', world_map: 'map'
};
const Assets = {
  ready: false, sprites: {}, images: {}, failed: [],
  async load() {
    let man;
    try {
      const r = await fetch('assets/manifest.json?v=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return false;           // no pixel art yet: SVG art is used
      man = await r.json();
    } catch (e) { return false; }
    const jobs = [];
    const img = (path, ok) => new Promise(res => {
      const im = new Image();
      im.onload = () => { ok(im); res(); };
      im.onerror = () => { this.failed.push(path); res(); };
      im.src = 'assets/' + path;
    });
    Object.entries(man.sprites || {}).forEach(([id, s]) => {
      jobs.push(img(s.file, im => { this.sprites[id] = Object.assign({}, s, { img: im, src: 'assets/' + s.file }); }));
    });
    Object.entries(Object.assign({}, man.stills || {}, man.images || {})).forEach(([id, p]) => {
      const path = typeof p === 'string' ? p : p.file;
      jobs.push(img(path, im => { this.images[id] = { img: im, src: 'assets/' + path }; }));
    });
    await Promise.all(jobs);
    // the art session's names -> the names the game asks for
    Object.entries(ASSET_ALIAS).forEach(([want, have]) => {
      if (!this.sprites[want] && this.sprites[have]) this.sprites[want] = this.sprites[have];
      if (!this.images[want] && this.images[have]) this.images[want] = this.images[have];
    });
    this.ready = true;
    if (this.failed.length && window.UI) UI.toast(`${this.failed.length} pixel art file(s) could not load, so simple drawings are shown for those.`, 6000);
    return true;
  },
  has(id) { return !!this.sprites[id]; },
  img(id) { return this.images[id] ? this.images[id].src : null; },
  /* a place for the Stage: painted layers from SCENE_ART, loaded when first needed, or else the old background.
     Never blocks: layers appear as they arrive. */
  scenes: {},
  scene(id) {
    const art = typeof SCENE_ART !== 'undefined' && SCENE_ART[id];
    const m = /^([a-z]+)(\d)$/.exec(id), world = m && worldById(m[1]);
    let sc = this.scenes[id];
    if (sc) return sc;
    if (art) {
      sc = this.scenes[id] = { id, ground: art.ground, h: 270, par: LAYERS.concat('fg').map((n, i) => art.par && art.par[i] !== undefined ? art.par[i] : [0.1, 0.3, 0.6, 1, 1.3][i]), top: art.top || '#17122b', bottom: art.bottom || '#17122b', ambient: art.ambient, layers: {} };
      (art.layers || []).forEach(name => {
        const im = new Image();
        im.onload = () => { sc.layers[name] = im; };
        im.onerror = () => console.warn('Scene picture missing: assets/scenes/' + id + '/' + name + '.png');
        im.src = `assets/scenes/${id}/${name}.png`;
      });
      return sc;
    }
    // no painting yet: the old 256x144 background, doubled
    const area = world && world.areas[+m[2] - 1];
    const old = area ? this.images['bg_' + area.bg] || this.images['bg_' + area.fb] : this.images['bg_' + id] || this.images.bg_meadow;
    sc = { ground: 236, h: 288, par: [0.8, 0.8, 0.8, 0.8, 1], top: '#241b45', bottom: '#17122b', ambient: world ? AMBIENT_OF[world.id][+m[2] - 1] : null, layers: {} };
    if (!old) { if (this.ready) console.warn('No scene for ' + id); return sc; }   // not cached: the pictures may still be loading
    const c = document.createElement('canvas'); c.width = 512; c.height = 288;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(old.img, 0, 0, 512, 288);
    const edge = y => { try { const d = g.getImageData(0, y, 512, 1).data; let r = 0, gr = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2]; } return `rgb(${r / 512 | 0},${gr / 512 | 0},${b / 512 | 0})`; } catch (e) { return '#17122b'; } };
    sc.top = edge(0); sc.bottom = edge(287); sc.layers.near = c;
    return this.scenes[id] = sc;
  },
  anim(sp, name) {
    const a = sp.anims || sp.animations || {};
    return a[name] || a.idle || a[Object.keys(a)[0]];
  }
};

/* a live sprite: an element whose background steps through the sheet */
class Sprite {
  constructor(id, opts) {
    opts = opts || {};
    this.sp = Assets.sprites[id]; this.id = id;
    this.el = document.createElement('div'); this.el.className = 'px ' + (opts.cls || '');
    this.inner = document.createElement('div'); this.inner.className = 'px-in';
    this.el.appendChild(this.inner);
    this.flip = !!opts.flip; this.maxScale = opts.maxScale || 8; this.want = opts.scale || null;
    this.play(opts.anim || 'idle'); Sprite.live.add(this);
  }
  /* name: animation; once: play one time then go back to idle; beatSync: a function giving the song's beat (frames step on half-beats) */
  play(name, once, beatSync, hold) {
    const a = Assets.anim(this.sp, name); if (!a) return this;
    this.name = name; this.a = a; this.once = !!once; this.hold = !!hold; this.beatSync = beatSync || null; this.onEnd = null;
    this.t0 = performance.now(); this.frame = -1; this.draw(true);
    return this;
  }
  frameAt(now) {
    const a = this.a, n = a.frames || 1;
    if (this.beatSync) { const b = this.beatSync(); return ((Math.floor(b * 2) % n) + n) % n; }
    const durs = a.durations_ms || Array.from({ length: n }, () => 1000 / (a.fps || 8));
    const total = durs.reduce((x, y) => x + y, 0);
    let t = now - this.t0;
    if (this.hold && t >= total) return n - 1;
    if (this.once && t >= total) { const cb = this.onEnd; this.play('idle'); if (cb) cb(); return this.frameAt(now); }
    t = t % total;
    for (let i = 0; i < n; i++) { if (t < durs[i]) return i; t -= durs[i]; }
    return n - 1;
  }
  fit() {
    const box = this.el.getBoundingClientRect(), sp = this.sp;
    if (!box.width || !box.height) return;
    let s = Math.max(1, Math.min(this.maxScale, Math.floor(Math.min(box.width * 1.35 / sp.frame_w, box.height / sp.frame_h))));   // may spill a little sideways
    if (this.want) s = Math.max(1, Math.min(s, this.want()));
    if (s === this.scale) return;
    this.scale = s;
    const st = this.inner.style;
    st.width = sp.frame_w * s + 'px'; st.height = sp.frame_h * s + 'px';
    st.backgroundImage = `url("${sp.src}")`;
    st.backgroundSize = `${sp.img.naturalWidth * s}px ${sp.img.naturalHeight * s}px`;
    st.transform = this.flip ? 'scaleX(-1)' : '';
    this.frame = -1;
  }
  draw(force) {
    if (!this.el.isConnected) { if (!force) Sprite.live.delete(this); return; }
    this.fit(); if (!this.scale) return;
    const f = this.frameAt(performance.now());
    if (f === this.frame && !force) return;
    this.frame = f;
    const row = this.a.row || 0, s = this.scale;
    this.inner.style.backgroundPosition = `${-f * this.sp.frame_w * s}px ${-row * this.sp.frame_h * s}px`;
  }
}
Sprite.live = new Set();
(function tick() { Sprite.live.forEach(s => s.draw()); requestAnimationFrame(tick); })();
window.addEventListener('resize', () => Sprite.live.forEach(s => { s.scale = 0; }));

/* put a sprite (or the SVG fallback) into a container; returns the Sprite or null */
function mountSprite(container, id, fallbackHtml, opts) {
  container.innerHTML = '';
  if (Assets.has(id)) { const s = new Sprite(id, opts); container.appendChild(s.el); return s; }
  container.innerHTML = fallbackHtml; return null;
}
