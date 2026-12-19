/* ==== PIXEL ASSETS: loads assets/manifest.json and draws sprite-sheet animations ====
   Anything missing falls back to the SVG art in art.js, so the game always has something to show. */
'use strict';
const Assets = {
  ready: false, sprites: {}, images: {}, failed: [],
  async load() {
    let man;
    try {
      const r = await fetch('assets/manifest.json', { cache: 'no-cache' });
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
    Object.entries(man.images || {}).forEach(([id, p]) => {
      const path = typeof p === 'string' ? p : p.file;
      jobs.push(img(path, im => { this.images[id] = { img: im, src: 'assets/' + path }; }));
    });
    await Promise.all(jobs);
    this.ready = true;
    if (this.failed.length && window.UI) UI.toast(`${this.failed.length} pixel art file(s) could not load, so simple drawings are shown for those.`, 6000);
    return true;
  },
  has(id) { return !!this.sprites[id]; },
  img(id) { return this.images[id] ? this.images[id].src : null; },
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
    this.flip = !!opts.flip; this.maxScale = opts.maxScale || 8;
    this.play('idle'); Sprite.live.add(this);
  }
  /* name: animation; once: play one time then go back to idle; beatSync: a function giving the song's beat (frames step on half-beats) */
  play(name, once, beatSync) {
    const a = Assets.anim(this.sp, name); if (!a) return this;
    this.name = name; this.a = a; this.once = !!once; this.beatSync = beatSync || null;
    this.t0 = performance.now(); this.frame = -1; this.draw(true);
    return this;
  }
  frameAt(now) {
    const a = this.a, n = a.frames || 1;
    if (this.beatSync) { const b = this.beatSync(); return ((Math.floor(b * 2) % n) + n) % n; }
    const durs = a.durations_ms || Array.from({ length: n }, () => 1000 / (a.fps || 8));
    const total = durs.reduce((x, y) => x + y, 0);
    let t = now - this.t0;
    if (this.once && t >= total) { this.play('idle'); return 0; }
    t = t % total;
    for (let i = 0; i < n; i++) { if (t < durs[i]) return i; t -= durs[i]; }
    return n - 1;
  }
  fit() {
    const box = this.el.getBoundingClientRect(), sp = this.sp;
    if (!box.width || !box.height) return;
    const s = Math.max(1, Math.min(this.maxScale, Math.floor(Math.min(box.width / sp.frame_w, box.height / sp.frame_h))));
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
