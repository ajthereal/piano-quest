/* ==== STAGE: the world, drawn on one low-resolution canvas (see docs/DESIGN.md section 5) ====
   World units are scene pixels: x to the right, h = height above the ground line. Effects live in fx.js. */
'use strict';
const AMBIENT_OF = {
  meadow: ['petals', 'leaves', 'dust'], bamboo: ['petals', 'leaves', 'fireflies'], neon: ['rain', 'stars', 'stars'], coast: ['petals', 'confetti', 'bubbles'],
  volcano: ['embers', 'embers', 'embers'], frost: ['snow', 'dust', 'snow'], arcade: ['bits', 'bits', 'stars'], castle: ['mist', 'dust', 'embers']
};
/* kind: [count, vx, vy (scene px per second), sway, size, colours] ; vy > 0 falls */
const AMBIENT = {
  petals: [26, -9, 11, 8, 2, ['#ffd1e3', '#ff9fc2', '#fff0f6']], leaves: [18, -13, 14, 10, 2, ['#9bd66b', '#5fae4a', '#d9c34a']],
  fireflies: [22, 2, -2, 14, 1, ['#f6ff9a', '#c9f25a']], rain: [60, -40, 190, 0, 1, ['#9fc4ff', '#6d8fe0']], snow: [50, -4, 17, 9, 1, ['#ffffff', '#cfe6ff']],
  embers: [34, 3, -22, 7, 1, ['#ffcf5c', '#ff7a2a', '#ff4030']], bubbles: [16, 0, -14, 6, 2, ['#cdf3ff', '#8ad8ff']], dust: [30, 4, 3, 6, 1, ['#f3e3b3', '#c9b88a']],
  stars: [30, 0, 0, 0, 1, ['#ffffff', '#ffe9a0', '#a8d8ff']], bits: [28, 0, -16, 0, 2, ['#5fffd0', '#ff5ec4', '#ffe14d']],
  confetti: [30, -6, 24, 10, 2, ['#ff5d7d', '#ffd166', '#5fe0c0', '#6fb6ff']], mist: [12, 7, 0, 3, 14, ['#b9a0ff']]
};
const LAYERS = ['sky', 'far', 'mid', 'near'];

const Stage = {
  el: null, cv: null, g: null, px: 1, w: 1, h: 1, ground: 1, t: 0, beat: () => null,
  actors: {}, order: [], info: {},
  mount(el, opts) {
    this.unmount();
    this.el = el; this.opts = opts || {};
    const cv = this.cv = document.createElement('canvas'); cv.className = 'stage-canvas'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:0;top:0;z-index:0;image-rendering:pixelated;pointer-events:none';
    el.insertBefore(cv, el.firstChild);
    this.g = cv.getContext('2d');
    this.actors = {}; this.order = []; this.t = 0; this.cur = this.prev = null; this.amb = [];
    this.cam = { x: 240, from: 240, to: 240, t0: 0, ms: 0 }; this.zm = { z: 1, from: 1, to: 1, t0: 0, ms: 0 };
    this.dm = { v: 0, from: 0, to: 0, t0: 0, ms: 0 }; this.sh = { p: 0, t0: 0, ms: 1 }; this.fl = { c: '#fff', t0: 0, ms: 0 }; this.frozen = 0;
    this.md = { v: 0, from: 0, to: 0, t0: 0, ms: 0, c: '#000', blend: 'source-over' }; this.shift = 0;
    if (typeof FX !== 'undefined') FX.reset();
    this.layout();
    if (window.ResizeObserver) { this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(el); if (this.opts.watch) this.ro.observe(this.opts.watch); }
    this.scene(this.opts.scene || 'title', 0);
    this.last = performance.now();
    const step = now => { if (!this.cv) return; if (!this.cv.isConnected) return this.unmount(); this.raf = requestAnimationFrame(step); this.tick(now); };
    this.raf = requestAnimationFrame(step);
  },
  unmount() {
    cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect(); this.ro = null;
    if (this.cv) this.cv.remove(); this.cv = this.g = this.el = null; this.actors = {}; this.order = [];
    if (typeof FX !== 'undefined') FX.reset();
  },
  /* canvas size: one scene pixel is k device pixels, k whole */
  layout() {
    if (!this.cv) return;
    const r = this.el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, o = this.opts;
    if (!r.width || !r.height) return;
    const want = o.px ? o.px() : Math.max(1, r.height / 270, r.width / 480);
    const k = Math.max(1, Math.floor(want * dpr + 0.01)), w = Math.ceil(r.width * dpr / k), h = Math.ceil(r.height * dpr / k);
    this.px = k / dpr;
    if (o.onLayout) o.onLayout();   // the interface may resize itself first
    const at = typeof o.groundAt === 'function' ? o.groundAt() : o.groundAt === undefined ? 0.82 : o.groundAt;
    this.ground = Math.round(at * r.height / this.px);
    if (w !== this.w || h !== this.h || this.cv.width !== w) {
      this.w = this.cv.width = w; this.h = this.cv.height = h;
      this.vig = document.createElement('canvas'); this.vig.width = w; this.vig.height = h;
      const v = this.vig.getContext('2d'), R = Math.hypot(w, h) / 2, gr = v.createRadialGradient(w / 2, h * 0.36, R * 0.45, w / 2, h * 0.36, R * 1.15);
      gr.addColorStop(0, 'rgba(14,8,32,0)'); gr.addColorStop(1, 'rgba(14,8,32,.62)'); v.fillStyle = gr; v.fillRect(0, 0, w, h);
      this.seedAmbient();
    }
    this.cv.style.width = w * this.px + 'px'; this.cv.style.height = h * this.px + 'px';
    this.shift = o.centre ? Math.round(o.centre() / this.px - w / 2) : 0;   // the middle of the picture goes where the player looks
    this.g.imageSmoothingEnabled = false;
    if (o.onResize) o.onResize();
  },
  view() { return { x0: this.cam.x - this.w / 2, x1: this.cam.x + this.w / 2, w: this.w, h: this.h }; },
  /* the world x under a css position, with the camera at rest */
  worldX(cssX) { return 240 - this.w / 2 + cssX / this.px; },
  X(x) { return Math.round(x - this.cam.x + this.w / 2); },
  Y(h) { return this.ground - Math.round(h); },

  scene(id, fadeMs) {
    const sc = Assets.scene(id); this.prev = fadeMs ? this.cur : null; this.cur = sc; this.sceneT = performance.now(); this.fadeMs = fadeMs || 0;
    if (!this.ambSet) this.ambient(sc.ambient);
  },
  ambient(kind) { this.kind = AMBIENT[kind] ? kind : null; this.seedAmbient(); },
  seedAmbient() {
    const a = AMBIENT[this.kind]; this.amb = [];
    if (!a) return;
    for (let i = 0; i < a[0]; i++) this.amb.push({ x: Math.random() * this.w, y: Math.random() * (this.ground + 20), ph: Math.random() * 6.3, s: 0.6 + Math.random() * 0.8, c: a[5][i % a[5].length], front: i % 4 === 0 });
  },

  /* ---- camera and screen effects ---- */
  tween(o, key, to, ms) { o.from = o[key]; o.to = to; o.t0 = performance.now(); o.ms = ms || 0; if (!ms) o[key] = to; },
  ease(o, key, now) { if (!o.ms) return; const p = Math.min(1, (now - o.t0) / o.ms), e = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p); o[key] = o.from + (o.to - o.from) * e; if (p === 1) o.ms = 0; },
  pan(x, ms) { this.tween(this.cam, 'x', x, ms); },
  zoom(z, ms) { this.tween(this.zm, 'z', z, ms); },
  dim(v, ms) { this.tween(this.dm, 'v', v, ms); },
  /* a colour over the scenery only (never over the characters): a guardian's second half, or daylight after it */
  mood(color, alpha, ms, blend) { if (!this.cv) return; if (color !== this.md.c) this.md.v = 0; this.md.c = color; this.md.blend = blend || 'source-over'; this.tween(this.md, 'v', alpha, ms); },
  remove(id) { if (!this.actors[id]) return; this.order.splice(this.order.indexOf(this.actors[id]), 1); delete this.actors[id]; },
  calm() { return !!(typeof Store !== 'undefined' && Store.d.calm) || window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; },   // no shaking, no flashes
  shake(px, ms) { if (!this.cv || this.calm()) return; if (px >= this.sh.p * (1 - (performance.now() - this.sh.t0) / this.sh.ms)) { this.sh.p = px; this.sh.t0 = performance.now(); this.sh.ms = ms || 200; } },
  freeze(ms) { this.frozen = Math.max(this.frozen, performance.now() + ms); },
  flash(color, ms) { if (!this.cv || this.calm() || performance.now() - this.fl.t0 < 340) return; this.fl.c = color; this.fl.t0 = performance.now(); this.fl.ms = ms || 160; },

  /* ---- actors ---- */
  /* a thing that is painted by a function, among the actors (layer says who stands in front) */
  prop(id, layer, paint) {
    const p = { layer, update() {}, drawShadow() {}, draw: paint }; if (this.actors[id]) this.order.splice(this.order.indexOf(this.actors[id]), 1);
    this.actors[id] = p; this.order.push(p); this.order.sort((a, b) => a.layer - b.layer); return p;
  },
  actor(id, opts) {
    if (this.actors[id]) this.order.splice(this.order.indexOf(this.actors[id]), 1);
    const a = this.actors[id] = new Actor(opts || {});
    this.order.push(a); this.order.sort((p, q) => p.layer - q.layer);
    return a;
  },
  /* where a sprite's feet and body are inside its frame (measured once) */
  sprite(id) {
    if (this.info[id]) return this.info[id];
    const sp = Assets.sprites[id]; if (!sp) return null;
    const fw = sp.frame_w, fh = sp.frame_h; let ax = fw / 2, foot = fh, top = 0, wide = fw;
    try {
      const c = document.createElement('canvas'); c.width = fw; c.height = fh;
      const g = c.getContext('2d'); g.drawImage(sp.img, 0, 0, fw, fh, 0, 0, fw, fh);
      const d = g.getImageData(0, 0, fw, fh).data; let x0 = fw, x1 = 0, y0 = fh, y1 = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (d[(y * fw + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 >= x0) { ax = Math.round((x0 + x1 + 1) / 2); foot = y1 + 1; top = y0; wide = x1 - x0 + 1; }
    } catch (e) { console.warn('Stage could not measure ' + id + ': ' + e.message); }
    return this.info[id] = { sp, fw, fh, ax, foot, tall: foot - top, wide };
  },
  shadow(w) {
    this.shadows = this.shadows || {};
    if (this.shadows[w]) return this.shadows[w];
    const h = Math.max(3, Math.round(w / 5)), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#0d0820';
    for (let y = 0; y < h; y++) { const d = (y + 0.5) / h * 2 - 1, half = Math.round(Math.sqrt(1 - d * d) * w / 2); g.fillRect(Math.round(w / 2) - half, y, half * 2, 1); }
    return this.shadows[w] = c;
  },

  /* ---- the loop ---- */
  tick(now) {
    let dt = Math.min(50, Math.max(0, now - this.last)); this.last = now;
    if (document.hidden) return;
    if (now < this.frozen) dt = 0;
    this.t += dt;
    this.ease(this.cam, 'x', now); this.ease(this.zm, 'z', now); this.ease(this.dm, 'v', now); this.ease(this.md, 'v', now);
    const b = this.beat(); this.b = typeof b === 'number' && b >= 0 ? b : null;
    this.order.forEach(a => a.update());
    if (typeof FX !== 'undefined') FX.update(dt);
    this.render(now, dt / 1000);
  },
  drawScene(sc, now) {
    const g = this.g, w = this.w, H = this.h, top = this.ground - sc.ground;
    g.fillStyle = sc.top; g.fillRect(-8, -8, w + 16, H + 16);
    g.fillStyle = sc.bottom; g.fillRect(-8, top + sc.h - 1, w + 16, Math.max(0, H - top - sc.h + 9));
    for (let i = 0; i < LAYERS.length; i++) this.drawLayer(sc, LAYERS[i], sc.par[i], top);
    this.floor(sc);
  },
  /* the ground, too, melts into the colour below the picture */
  floor(sc) {
    const g = this.g, end = this.ground - sc.ground + sc.h; if (end >= this.h) return;
    g.save(); g.translate(0, end); g.scale(1, -1); g.fillStyle = this.melt(sc.bottom); g.fillRect(-8, 0, this.w + 16, 40); g.restore();
  },
  drawLayer(sc, name, par, top) {
    const img = sc.layers[name]; if (!img) return;
    const g = this.g, iw = img.width; let x0 = Math.round((this.w - iw) / 2 - (this.cam.x - 240) * par) + this.shift;
    if (name === 'fg' && iw > this.w + 40) x0 = Math.max(this.w - iw, Math.min(0, x0));   // the branch in front keeps touching the edge of a narrow screen
    const lid = top > 0 ? this.lid(img, sc, name) : null;
    const own = lid && lid.pic || img, pic = name === 'fg' && (top > 0 || top + sc.h < this.h) ? this.soft(own, lid && lid.melt, top + sc.h < this.h) : own;
    // on a wider screen the picture goes on as in a mirror, so no edge shows
    const put = (x, flip) => {
      if (flip) { g.save(); g.translate(2 * x + iw, 0); g.scale(-1, 1); }
      g.drawImage(pic, x, top); if (lid && lid.crown) g.drawImage(lid.crown, x, top - lid.crown.height);
      if (flip) g.restore();
    };
    put(x0);
    for (let x = x0 - iw, k = 1; x > -iw - 8; x -= iw, k ^= 1) put(x, k);
    for (let x = x0 + iw, k = 1; x < this.w + 8; x += iw, k ^= 1) put(x, k);
    if (lid && lid.melt && name !== 'fg') { g.save(); g.translate(0, top); g.fillStyle = this.melt(sc.top); g.fillRect(-8, 0, this.w + 16, 40); g.restore(); }
  },
  /* On a tall screen there is room above the picture. Leaves that are cut by its top edge grow into full crowns
     (the same leaves, mirrored); a cave, a wall or a lamp on a chain melts into the colour above, dot by dot */
  lid(img, sc, name) {
    if (img._lid) return img._lid;
    const L = { melt: false, crown: null }, W = img.width, N = 110;
    try {
      const c = document.createElement('canvas'); c.width = W; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const D = g.getImageData(0, 0, W, N), d = D.data, hex = parseInt(sc.top.slice(1), 16), T = [hex >> 16, hex >> 8 & 255, hex & 255]; let full = 0, other = 0;
      for (let x = 0; x < W; x++) if (d[x * 4 + 3] > 40) { full++; if (Math.abs(d[x * 4] - T[0]) + Math.abs(d[x * 4 + 1] - T[1]) + Math.abs(d[x * 4 + 2] - T[2]) > 36) other++; }
      if (full < 3) return img._lid = L;
      if (name === 'sky') L.melt = other > W * 0.04;
      else if (full > W * 0.5 || !/^(meadow[12]|bamboo|coast[12]|title)/.test(sc.id)) L.melt = true;
      else {
        const keep = new Uint8Array(W * N), crumbs = [];
        for (let x0 = 0; x0 < W; x0++) {
          if (keep[x0] || d[x0 * 4 + 3] <= 40) continue; const todo = [x0], all = [x0]; keep[x0] = 1;
          while (todo.length) { const i = todo.pop(), x = i % W; [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W].forEach(j => { if (j >= 0 && j < W * N && !keep[j] && d[j * 4 + 3] > 40) { keep[j] = 1; todo.push(j); all.push(j); } }); }
          if (all.length < 160) { all.forEach(i => { keep[i] = 0; }); crumbs.push(...all); }   // one lost leaf at the edge would float in the air
        }
        // the thin rim of a crown would become a spear: it goes, with a ragged end
        for (let x = 0; x < W; x++) { if (!keep[x]) continue; let n = 0; while (n < 14 && keep[n * W + x]) n++; if (n < 6 + x * 7 % 5) for (let y = 0; y < n; y++) { keep[y * W + x] = 0; crumbs.push(y * W + x); } }
        if (crumbs.length) { const k = document.createElement('canvas'); k.width = W; k.height = img.height; const q = k.getContext('2d'); q.drawImage(img, 0, 0); crumbs.forEach(i => q.clearRect(i % W, Math.floor(i / W), 1, 1)); L.pic = k; }
        for (let i = 0; i < W * N; i++) if (!keep[i]) d[i * 4 + 3] = 0;
        g.putImageData(D, 0, 0); const m = document.createElement('canvas'); m.width = W; m.height = N; const q = m.getContext('2d'); q.translate(0, N); q.scale(1, -1); q.drawImage(c, 0, 0); L.crown = m;
      }
    } catch (e) {}
    return img._lid = L;
  },
  /* the layer in front of the characters: its own edges dissolve */
  soft(img, up, down) {
    const k = 'soft' + (up ? 1 : 0) + (down ? 1 : 0); if (img[k]) return img[k];
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = this.melt('#000');
    if (up) g.fillRect(0, 0, c.width, 40);
    if (down) { g.translate(0, c.height); g.scale(1, -1); g.fillRect(0, 0, c.width, 40); }
    return img[k] = c;
  },
  melts: {},
  melt(color) {
    if (this.melts[color]) return this.melts[color];
    const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
    const c = document.createElement('canvas'); c.width = 8; c.height = 40; const g = c.getContext('2d'); g.fillStyle = color;
    for (let y = 0; y < 40; y++) for (let x = 0; x < 8; x++) if (Math.pow(1 - y / 40, 1.3) > (B[(y & 7) * 8 + x] + 0.5) / 64) g.fillRect(x, y, 1, 1);
    return this.melts[color] = this.g.createPattern(c, 'repeat-x');
  },
  drawAmbient(front, dt) {
    const a = AMBIENT[this.kind]; if (!a) return;
    const g = this.g, w = this.w, maxY = this.ground + 20, sec = this.t / 1000, mist = this.kind === 'mist', tw = this.kind === 'stars' || this.kind === 'fireflies';
    for (let i = 0; i < this.amb.length; i++) {
      const p = this.amb[i]; if (p.front !== front) continue;
      p.x += a[1] * p.s * dt; p.y += a[2] * p.s * dt;
      if (p.x < -30) p.x += w + 40; else if (p.x > w + 30) p.x -= w + 40;
      if (p.y < -8) p.y += maxY; else if (p.y > maxY) p.y -= maxY;
      const x = Math.round(p.x + Math.sin(sec * p.s + p.ph) * a[3]), y = Math.round(p.y);
      g.globalAlpha = mist ? 0.07 : tw ? 0.45 + 0.55 * Math.abs(Math.sin(sec * 1.7 * p.s + p.ph)) : 0.85;
      g.fillStyle = p.c;
      const s = a[4] + (front && !mist ? 1 : 0);
      if (mist) g.fillRect(x, Math.round(this.ground - 14 + p.ph * 3), 46, 5);
      else if (this.kind === 'rain') g.fillRect(x, y, 1, 5);
      else if (this.kind === 'bubbles') { g.fillRect(x, y - 1, s, 1); g.fillRect(x - 1, y, 1, s); g.fillRect(x + s, y, 1, s); g.fillRect(x, y + s, s, 1); }
      else if (s > 1 && this.kind !== 'bits') { const flip = Math.sin(sec * 4 + p.ph) > 0; g.fillRect(x, y, s, s - 1); g.fillRect(x + (flip ? s : -1), y + (flip ? 1 : -1), 1, 1); }
      else g.fillRect(x, y, s, s);
    }
    g.globalAlpha = 1;
  },
  render(now, dt) {
    const g = this.g, w = this.w, H = this.h, sc = this.cur; if (!sc) return;
    let sx = 0, sy = 0;
    const sh = 1 - (now - this.sh.t0) / this.sh.ms;
    if (sh > 0 && this.sh.p) { sx = Math.round(Math.sin(now / 17) * this.sh.p * sh); sy = Math.round(Math.cos(now / 13) * this.sh.p * sh * 0.7); }
    const z = this.zm.z;
    g.setTransform(z, 0, 0, z, Math.round((1 - z) * w / 2 + sx), Math.round((1 - z) * (this.ground - 30) + sy));
    const fade = this.prev ? Math.min(1, (now - this.sceneT) / this.fadeMs) : 1;
    if (fade < 1) { this.drawScene(this.prev, now); g.globalAlpha = fade; }
    this.drawScene(sc, now); g.globalAlpha = 1;
    if (this.md.v > 0.005) { g.globalCompositeOperation = this.md.blend; g.globalAlpha = this.md.v; g.fillStyle = this.md.c; g.fillRect(-8, -8, w + 16, H + 16); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (this.dm.v > 0.005) { g.globalAlpha = this.dm.v; g.fillStyle = '#0d0724'; g.fillRect(-8, -8, w + 16, H + 16); g.globalAlpha = 1; }
    this.drawAmbient(false, dt);
    for (let i = 0; i < this.order.length; i++) this.order[i].drawShadow(g);
    if (typeof FX !== 'undefined') FX.draw(g, 'back');
    for (let i = 0; i < this.order.length; i++) this.order[i].draw(g);
    if (typeof FX !== 'undefined') FX.draw(g, 'fx');
    if (this.opts.front !== false) this.drawLayer(sc, 'fg', sc.par[4], this.ground - sc.ground);
    this.drawAmbient(true, dt);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.opts.vig !== undefined) g.globalAlpha = this.opts.vig;
    g.drawImage(this.vig, 0, 0); g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, sx, sy);
    if (typeof FX !== 'undefined') FX.draw(g, 'top');
    g.setTransform(1, 0, 0, 1, 0, 0);
    const f = 1 - (now - this.fl.t0) / this.fl.ms;
    if (f > 0) { g.globalAlpha = f * 0.6; g.fillStyle = this.fl.c; g.fillRect(0, 0, w, H); g.globalAlpha = 1; }
  }
};

/* ---- a character on the stage ---- */
class Actor {
  constructor(o) {
    this.spr = o.spr; this.x = o.x === undefined ? 240 : o.x; this.h = o.h || 0; this.flip = !!o.flip; this.shade = o.shadow !== false; this.layer = o.layer || 0;
    this.dx = 0; this.dy = 0; this.alpha = 1; this.sq = 1; this.mv = null; this.lg = null; this.hp = null; this.fl = null; this.fd = null; this.noisy = false; this.au = null;
    if (o.fallback) { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(o.fallback.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="140" ')); this.fb = im; }
    this.play('idle');
  }
  get info() { return Stage.sprite(this.spr); }
  get tall() { const i = this.info; return i ? i.tall : 56; }
  get wide() { const i = this.info; return i ? i.wide : 48; }
  play(anim, o) { this.anim = anim; this.o = o || {}; this.t0 = Stage.t; return this; }
  moveTo(x, ms, anim) {
    this.mv = { from: this.x, to: x, t0: Stage.t, ms: ms || 1, walk: anim === 'walk', flip: this.mv ? this.mv.flip : this.flip };
    if (anim === 'walk') this.flip = x < this.x;   // walking left looks left
    if (anim) this.play(anim); return this;
  }
  lunge(dx, ms) { this.lg = { d: dx, t0: Stage.t, ms: ms || 300 }; return this; }
  hop(h, ms) { this.hp = { d: h, t0: Stage.t, ms: ms || 380 }; return this; }
  flash(color, ms) {   // never more than three times a second, and not at all with calm effects
    if (Stage.calm() || Stage.t - (this.flashed || -1e9) < 340) return this;
    this.flashed = Stage.t; this.fl = { c: color, until: Stage.t + (ms || 80) }; return this;
  }
  fade(to, ms) { this.fd = { from: this.alpha, to, t0: Stage.t, ms: ms || 1 }; return this; }
  /* under the spell: dull violet and static. Freed (false, after it was seen noisy): the true colours come back from the feet up */
  noise(on) { this.freeing = !on && this.noisy && this.seen ? Stage.t + 200 : null; this.noisy = !!on; return this; }
  aura(name) { this.au = name || null; return this; }
  update() {
    const p = o => Math.min(1, (Stage.t - o.t0) / o.ms);
    if (this.mv) {
      const m = this.mv, k = p(m); this.x = m.from + (m.to - m.from) * k;
      if (k === 1) { this.mv = null; if (m.walk) { this.flip = m.flip; if (this.anim === 'walk') this.play('idle'); } }
    }
    if (this.fd) { const k = p(this.fd); this.alpha = this.fd.from + (this.fd.to - this.fd.from) * k; if (k === 1) this.fd = null; }
    this.dx = 0; this.dy = 0;
    if (this.lg) { const k = p(this.lg); this.dx = Math.round(this.lg.d * Math.sin(Math.PI * Math.sqrt(k))); if (k === 1) this.lg = null; }
    if (this.hp) { const k = p(this.hp); this.dy = Math.round(this.hp.d * Math.sin(Math.PI * k)); if (k === 1) this.hp = null; }
  }
  /* which frame of the sheet: [column, row] */
  frame(sp) {
    let a = Assets.anim(sp, this.anim); const n = a.frames || 1, row = a.row || 0, b = Stage.b;
    if (this.o.beat && b !== null) return [Math.floor(b * 2) % n, row];
    if (this.anim === 'idle' && b !== null) { const q = b * (this.quick || 1); return [n === 4 ? [0, 0, 1, 1, 2, 2, 1, 3][Math.floor(q * 2) % 8] : Math.floor(q) % n, row]; }
    const d = a.durations_ms, first = (this.anim === 'hurt' && n > 1) ? 1 : 0;   // the first hurt frame is a white cut-out: the flash is ours
    let t = Stage.t - this.t0, total = 0;
    for (let i = first; i < n; i++) total += d ? d[i] : 1000 / (a.fps || 8);
    if (t >= total) {
      if (this.o.hold) return [n - 1, row];
      if (this.o.once || this.anim === 'hurt' || this.anim === 'attack' || this.anim === 'cast_release') { const cb = this.o.done; this.play('idle'); if (cb) cb(); return [0, 0]; }
      t %= total;
    }
    for (let i = first; i < n; i++) { const u = d ? d[i] : 1000 / (a.fps || 8); if (t < u) return [i, row]; t -= u; }
    return [n - 1, row];
  }
  drawShadow(g) {
    if (!this.shade || this.alpha <= 0) return;
    const w = Math.max(10, Math.round(this.wide * (this.h + this.dy > 6 ? 0.55 : 0.8)) & ~1), s = Stage.shadow(w);
    g.globalAlpha = 0.38 * this.alpha; g.drawImage(s, Stage.X(this.x + this.dx) - w / 2, Stage.ground - Math.ceil(s.height / 2)); g.globalAlpha = 1;
  }
  draw(g) {
    if (this.alpha <= 0) return;
    const i = this.info, cx = Stage.X(this.x + this.dx);
    const bob = Stage.b !== null && this.anim === 'idle' && Stage.b % 1 < 0.2 ? 1 : 0, feet = Stage.ground - Math.round(this.h + this.dy) + bob;
    if (!i) { if (this.fb && this.fb.complete && this.fb.naturalWidth) g.drawImage(this.fb, cx - 26, feet - 58, 52, 60); return; }
    const [f, row] = this.frame(i.sp), fw = i.fw, fh = i.fh, dh = Math.round(fh * this.sq);
    const x = cx - i.ax, y = feet - Math.round(i.foot * this.sq);
    if (this.au === 'shield' && typeof FX !== 'undefined') FX.auraBack(g, this, cx, feet);
    g.globalAlpha = this.alpha;
    if (this.flip) { g.save(); g.translate(cx * 2, 0); g.scale(-1, 1); }
    this.seen = true;
    g.drawImage(i.sp.img, f * fw, row * fh, fw, fh, x, y, fw, dh);
    if (this.noisy || this.freeing !== null) this.drawSpell(g, i, f, row, x, y, dh);
    if (this.fl) {
      if (Stage.t >= this.fl.until) this.fl = null;
      else { const s = this.painted(i, f, row, dh, this.fl.c); g.globalAlpha = 0.7 * this.alpha; g.drawImage(s, 0, 0, fw, dh, x, y, fw, dh); g.globalAlpha = this.alpha; }
    }
    if (this.noisy) this.drawNoise(g, i, f, row, x, y);
    if (this.flip) g.restore();
    g.globalAlpha = 1;
    if (this.au && typeof FX !== 'undefined') FX.auraFront(g, this, cx, feet);
  }
  /* one frame of the sprite in one colour, the sprite's own pixels only */
  painted(i, f, row, dh, color) {
    const fw = i.fw, fh = i.fh, s = Actor.scratch || (Actor.scratch = document.createElement('canvas')), c = s.getContext('2d');
    if (s.width < fw || s.height < dh) { s.width = Math.max(128, fw); s.height = Math.max(128, dh); }
    c.clearRect(0, 0, s.width, s.height); c.imageSmoothingEnabled = false;
    c.drawImage(i.sp.img, f * fw, row * fh, fw, fh, 0, 0, fw, dh);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = color; c.fillRect(0, 0, fw, dh); c.globalCompositeOperation = 'source-over';
    return s;
  }
  /* the dull tint of the spell; while it melts away only the part above the sparkling edge still has it */
  drawSpell(g, i, f, row, x, y, dh) {
    let cut = dh, k = 0;
    if (!this.noisy) {
      k = Math.max(0, (Stage.t - this.freeing) / 700); if (k >= 1) { this.freeing = null; return; }
      cut = Math.max(0, Math.round((i.foot - i.tall * k) * this.sq));
    }
    if (cut > 0) g.drawImage(this.painted(i, f, row, dh, 'rgba(52, 14, 112, .42)'), 0, 0, i.fw, cut, x, y, i.fw, cut);
    if (this.noisy || !k) return;
    const left = x + i.ax - i.wide / 2, tick = Stage.t / 60 | 0;
    for (let n = 0; n < 16; n++) {
      const px = Math.round(left + Actor.rnd(tick * 7 + n) * i.wide), py = y + cut + Math.round((Actor.rnd(tick + n * 13) - 0.5) * 5);
      g.fillStyle = n % 3 ? '#fff7d6' : '#ffcf5c';
      if (n % 4) g.fillRect(px, py, 2, 1); else { g.fillRect(px - 2, py, 5, 1); g.fillRect(px, py - 2, 1, 5); }
    }
  }
  /* the spell of noise: a light static crawling over the monster */
  drawNoise(g, i, f, row, x, y) {
    const step = Math.floor(Stage.t / 90), w = i.wide + 8, h = i.tall, left = x + i.ax - w / 2, top = y + i.foot - h;
    if (step % 9 === 0) { const gy = Math.floor(Actor.rnd(step) * (h - 3)) + i.foot - h; g.drawImage(i.sp.img, f * i.fw, row * i.fh + gy, i.fw, 2, x + (step % 2 ? 3 : -3), y + gy, i.fw, 2); }
    for (let k = 0; k < (this.strong ? 18 : 9); k++) {
      const r = Actor.rnd(step * 31 + k), r2 = Actor.rnd(step * 17 + k * 7);
      g.fillStyle = k % 3 === 0 ? '#ff7ad9' : k % 3 === 1 ? '#c9a0ff' : '#f4ecff';
      g.fillRect(Math.round(left + r * w), Math.round(top + r2 * h), 1 + (k % 4), 1);
    }
  }
  static rnd(n) { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
}
