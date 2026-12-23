/* ==== FX: every effect is pixel art plotted on the Stage canvas, at the scene's own resolution ====
   Positions are world x and h (height above the ground). An actor can be given wherever a point is wanted. */
'use strict';
const RAMP = {
  gold: ['#fff7d6', '#ffe08a', '#ffb938', '#b9661a'], cyan: ['#f0fdff', '#a8ecff', '#4cc2ff', '#2a68c8'], green: ['#f0ffe8', '#b6ffb0', '#4ade80', '#178a4a'],
  red: ['#fff0f0', '#ffb0a8', '#ff5a66', '#a3202e'], purple: ['#f7ecff', '#d2a8ff', '#9d5cf0', '#4a2496'], noise: ['#ffe6f8', '#ff7ad9', '#b03ad0', '#4a1a6a'],
  grey: ['#e8e6f0', '#b4b0c4', '#7d7894', '#4a4660'], white: ['#ffffff', '#f4ecff', '#c9c0ee', '#6b679e'], orange: ['#fff0d0', '#ffc46a', '#ff7a2a', '#a8380e']
};
const SONG_RAMP = { heal: 'green', shield: 'cyan', steady: 'gold', breeze: 'green', swing: 'purple', splash: 'red', power: 'orange', bassline: 'purple', chord: 'cyan', finale: 'gold' };
const NOTE_SHAPES = {
  one: ['...##..', '...###.', '...#.##', '...#..#', '...#...', '.###...', '####...', '.##....'],
  two: ['..######', '..######', '..#....#', '..#....#', '..#....#', '###..###', '###..###'],
  big: ['...########', '...########', '...#......#', '...#......#', '...#......#', '...#......#', '.###....###', '####...####', '####...####', '.##.....##.']
};

/* a 5x7 pixel alphabet of our own, so words and numbers stay sharp at the scene's resolution */
const PIXFONT = {
  A: '.###. #...# #...# ##### #...# #...# #...#', B: '####. #...# #...# ####. #...# #...# ####.', C: '.###. #...# #.... #.... #.... #...# .###.', D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####', F: '##### #.... #.... ####. #.... #.... #....', G: '.###. #...# #.... #.### #...# #...# .###.', H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '### .#. .#. .#. .#. .#. ###', J: '..### ...#. ...#. ...#. ...#. #..#. .##..', K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#', L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#', N: '#...# ##..# ##..# #.#.# #..## #..## #...#', O: '.###. #...# #...# #...# #...# #...# .###.', P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#', R: '####. #...# #...# ####. #.#.. #..#. #...#', S: '.#### #.... #.... .###. ....# ....# ####.', T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.', V: '#...# #...# #...# #...# #...# .#.#. ..#..', W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.', X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.', 1: '.#. ##. .#. .#. .#. .#. ###', 2: '.###. #...# ....# ...#. ..#.. .#... #####', 3: '####. ....# ....# .###. ....# ....# ####.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.', 5: '##### #.... ####. ....# ....# #...# .###.', 6: '..##. .#... #.... ####. #...# #...# .###.', 7: '##### ....# ...#. ..#.. .#... .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.', 9: '.###. #...# #...# .#### ....# ...#. .##..',
  ' ': '... ... ... ... ... ... ...', '!': '# # # # # . #', '?': '.###. #...# ....# ...#. ..#.. ..... ..#..', '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....', '-': '.... .... .... #### .... .... ....',
  '.': '. . . . . . #', ':': '. . # . . # .', ',': '.. .. .. .. .. .# #.', "'": '# # . . . . .', '%': '##..# ##.#. ...#. ..#.. .#... .#.## #..##'
};
const FX = {
  list: [], held: [], parts: Array.from({ length: 170 }, () => ({ life: 0, max: 1, x: 0, h: 0, vx: 0, vh: 0, g: 0, c: '#fff', type: 0, s: 1, sp: null })), next: 0,
  texts: new Map(), cache: new Map(),
  reset() { this.list = []; this.held = []; this.parts.forEach(p => { p.life = 0; }); },
  add(layer, dur, draw, end, delay) { const e = { layer, dur, draw, end, t: -(delay || 0) }; this.list.push(e); return e; },
  after(ms, fn) { return this.add('fx', 1, null, fn, ms); },
  part(x, h, vx, vh, g, life, color, type, s, sprite) {
    const p = this.parts[this.next]; this.next = (this.next + 1) % this.parts.length;
    p.x = x; p.h = h; p.vx = vx; p.vh = vh; p.g = g; p.life = p.max = life; p.c = color; p.type = type || 0; p.s = s || 1; p.sp = sprite || null;
  },
  spray(x, h, ramp, n, speed, life, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.65);
      this.part(x, h, Math.cos(a) * v, Math.sin(a) * v + (o.up || 0), o.g === undefined ? 160 : o.g, life * (0.6 + Math.random() * 0.4), ramp[i % 3], o.type || 0, o.s || 1 + (i % 3 === 0));
    }
  },
  point(o) { return o instanceof Actor ? { x: o.x, h: o.h + Math.min(o.tall * 0.55, 56) } : o; },

  update(dt) {
    if (!dt) return;
    const s = dt / 1000;
    for (let i = 0; i < this.parts.length; i++) { const p = this.parts[i]; if (p.life <= 0) continue; p.life -= dt; p.vh -= p.g * s; p.x += p.vx * s; p.h += p.vh * s; }
    let done = null;
    for (let i = 0; i < this.list.length; i++) { const e = this.list[i]; e.t += dt; if (e.t >= e.dur) (done || (done = [])).push(e); }
    if (done) { this.list = this.list.filter(e => e.t < e.dur); done.forEach(e => { if (e.end) e.end(); }); }
    for (let i = 0; i < this.held.length; i++) this.held[i].t += dt;
  },
  draw(g, layer) {
    for (let i = 0; i < this.list.length; i++) { const e = this.list[i]; if (e.layer === layer && e.draw && e.t >= 0) e.draw(g, Math.min(1, e.t / e.dur), e); }
    g.globalAlpha = 1;
    if (layer !== 'fx') return;
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i]; if (p.life <= 0) continue;
      const x = Stage.X(p.x), y = Stage.Y(p.h), k = p.life / p.max;
      g.globalAlpha = k < 0.35 ? k / 0.35 : 1; g.fillStyle = p.c;
      if (p.type === 1) { g.fillRect(x - p.s, y, p.s * 2 + 1, 1); g.fillRect(x, y - p.s, 1, p.s * 2 + 1); }
      else if (p.type === 2) g.drawImage(p.sp, x - (p.sp.width >> 1), y - (p.sp.height >> 1));
      else if (p.type === 3) g.fillRect(x, y, p.s + 1 + (x & 1), 1);
      else if (p.type === 4) { const f = (p.life / 90 | 0) & 1; g.fillRect(x, y, f ? 3 : 1, f ? 1 : 3); }
      else g.fillRect(x, y, p.s, p.s);
    }
    g.globalAlpha = 1;
    this.drawHeld(g);
  },

  /* ---- small pictures, made once ---- */
  note(ramp, shape) {
    const key = 'n' + ramp + shape; let c = this.cache.get(key); if (c) return c;
    const rows = NOTE_SHAPES[shape || 'two'], w = Math.max(...rows.map(r => r.length)) + 2, h = rows.length + 2, col = RAMP[ramp];
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), on = (x, y) => (rows[y] || '')[x] === '#';
    for (let y = -1; y <= rows.length; y++) for (let x = -1; x < w - 1; x++) {
      if (on(x, y)) g.fillStyle = y < rows.length * 0.3 ? col[0] : y < rows.length * 0.65 ? col[1] : col[2];
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) g.fillStyle = '#17122b';
      else continue;
      g.fillRect(x + 1, y + 1, 1, 1);
    }
    this.cache.set(key, c); return c;
  },
  glow(color, r) {
    const key = 'g' + color + r; let c = this.cache.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = r * 2;
    const g = c.getContext('2d'); g.fillStyle = color;
    [1, 0.66, 0.36].forEach(k => { g.globalAlpha = 0.16; this.disc(g, r, r, Math.round(r * k)); });
    this.cache.set(key, c); return c;
  },
  light(g, color, x, y, r, a) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a === undefined ? 1 : a; g.drawImage(this.glow(color, r), x - r, y - r); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; },
  disc(g, x, y, r) { for (let dy = -r; dy < r; dy++) { const half = Math.round(Math.sqrt(r * r - (dy + 0.5) * (dy + 0.5))); g.fillRect(x - half, y + dy, half * 2, 1); } },
  ring(g, x, y, rx, ry, t) { const step = 1 / Math.max(4, rx, ry); for (let a = 0; a < 6.283; a += step) g.fillRect(x + Math.round(Math.cos(a) * rx), y + Math.round(Math.sin(a) * ry), t || 1, t || 1); },
  line(g, x0, y0, x1, y1, t) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n) - (t >> 1), Math.round(y0 + (y1 - y0) * i / n) - (t >> 1), t, t); },
  diamond(g, x, y, r) { for (let dy = -r; dy <= r; dy++) { const half = r - Math.abs(dy); g.fillRect(x - half, y + dy, half * 2 + 1, 1); } },

  /* ---- a note fired at someone ---- */
  bolt(from, to, o) {
    o = o || {};
    const a = this.point(from), b = this.point(to), kind = o.kind || 'good';
    const ramp = o.ramp || { perfect: 'gold', good: 'cyan', half: 'orange', grey: 'grey' }[kind], big = kind === 'perfect';
    const img = this.note(ramp, big ? 'big' : o.shape || 'two'), col = RAMP[ramp], arc = 14 + Math.random() * 22;
    this.add('fx', o.ms || (big ? 170 : 150), (g, p) => {
      const q = p * p * 0.5 + p * 0.5, x = a.x + 14 + (b.x - a.x - 14) * q, h = a.h + (b.h - a.h) * q + Math.sin(Math.PI * q) * arc;
      const sx = Stage.X(x), sy = Stage.Y(h);
      this.light(g, col[2], sx, sy, big ? 14 : 9);
      g.drawImage(img, sx - (img.width >> 1), sy - (img.height >> 1));
      this.part(x - 5, h + (Math.random() - 0.5) * 6, -20, 0, 0, big ? 190 : 110, col[big ? (Math.random() * 3) | 0 : 2], big ? 1 : 0, 1);
    }, o.onHit, o.delay);
  },
  /* the spark where it lands: power 0 small .. 3 huge */
  hit(actor, power, ramp) {
    const c = this.point(actor), col = RAMP[ramp || (power ? 'gold' : 'cyan')], R = [7, 10, 14, 20][power || 0];
    const x = c.x + (Math.random() - 0.5) * 10, h = c.h + (Math.random() - 0.5) * 12;
    this.spray(x, h, col, 5 + power * 5, 60 + power * 25, 360, { type: power > 1 ? 1 : 0 });
    this.add('fx', 170 + power * 40, (g, p) => {
      const sx = Stage.X(x), sy = Stage.Y(h);
      this.light(g, col[2], sx, sy, R + 6, 1 - p);
      if (p < 0.3) { g.fillStyle = col[1]; this.diamond(g, sx, sy, Math.round(R * 0.55)); g.fillStyle = col[0]; this.diamond(g, sx, sy, Math.round(R * 0.3)); return; }
      const r0 = Math.round(R * p), r1 = Math.round(R * (0.5 + p)), t = p < 0.65 ? 2 : 1;
      g.fillStyle = p < 0.65 ? col[1] : col[2];
      this.line(g, sx - r1, sy, sx - r0, sy, t); this.line(g, sx + r0, sy, sx + r1, sy, t); this.line(g, sx, sy - r1, sx, sy - r0, t); this.line(g, sx, sy + r0, sx, sy + r1, t);
      const d0 = Math.round(r0 * 0.7), d1 = Math.round(r1 * 0.55);
      g.fillStyle = col[2];
      for (let k = 0; k < 4; k++) { const u = k & 1 ? 1 : -1, v = k & 2 ? 1 : -1; this.line(g, sx + u * d0, sy + v * d0, sx + u * d1, sy + v * d1, 1); }
      if (power > 1) { g.fillStyle = col[3]; this.ring(g, sx, sy, r1 + 2, r1 + 2); }
    });
  },
  /* the noise hits the bard */
  slash(actor) {
    const c = this.point(actor), col = RAMP.noise, sp = Assets.sprites.noise_hit || Assets.sprites.fx_noise_hit;
    this.spray(c.x, c.h, col, 14, 90, 400, { type: 3 });
    this.add('fx', 260, (g, p) => {
      const sx = Stage.X(c.x), sy = Stage.Y(c.h);
      if (sp) g.drawImage(sp.img, Math.min(3, p * 4 | 0) * sp.frame_w, 0, sp.frame_w, sp.frame_h, sx - sp.frame_w / 2, sy - sp.frame_h / 2, sp.frame_w, sp.frame_h);
      g.fillStyle = p < 0.4 ? col[0] : col[1]; g.globalAlpha = 1 - p;
      for (let k = -1; k <= 1; k++) this.line(g, sx + 14 + k * 3, sy - 16 + k * 8, sx - 14 + k * 3, sy + 14 + k * 8, 2);
      g.globalAlpha = 1;
    });
  },
  /* a wall of noise rolling across the whole stage; onHit when it arrives */
  wave(from, to, onHit, ms) {
    const a = this.point(from), b = this.point(to), col = RAMP.noise, dir = b.x < a.x ? -1 : 1, end = b.x + dir * 90;
    let arrived = false; const dur = ms || 420, reach = Math.abs(b.x - a.x) / Math.abs(end - a.x);
    this.add('fx', dur / Math.max(0.3, reach), (g, p) => {
      const front = a.x + (end - a.x) * p, tick = Stage.t / 50 | 0;
      for (let c = 0; c < 9; c++) {
        const x = front - dir * c * 7, H = Math.round((62 - c * 4) * (0.75 + 0.25 * Math.sin(c * 2 + Stage.t / 60))), sx = Stage.X(x);
        g.globalAlpha = (1 - c / 11) * (p > 0.85 ? (1 - p) / 0.15 : 1);
        for (let y = 0; y < H; y += 3) { const r = Actor.rnd(tick * 13 + c * 101 + y); g.fillStyle = col[c === 0 ? (r > 0.5 ? 0 : 1) : r > 0.6 ? 1 : r > 0.25 ? 2 : 3]; g.fillRect(sx + Math.round((r - 0.5) * 9), Stage.ground - y - 2, 4 + (r * 4 | 0), 2); }
      }
      g.globalAlpha = 1;
      if (!arrived && p >= reach) { arrived = true; if (onHit) onHit(); }
    }, () => { if (!arrived && onHit) onHit(); });
  },
  /* the monster gathers noise before it strikes */
  charge(actor, ms) {
    const col = RAMP.noise;
    this.add('fx', ms, (g, p) => {
      const c = this.point(actor), sx = Stage.X(c.x), sy = Stage.Y(c.h), tick = Stage.t / 40 | 0;
      this.light(g, col[2], sx, sy, 24, 0.4 + p);
      for (let k = 0; k < 14; k++) {
        const an = k * 0.449 * 3 + tick * 0.05, d = 46 * (1 - ((Stage.t / 320 + k / 14) % 1));
        g.fillStyle = col[k % 3]; g.fillRect(sx + Math.round(Math.cos(an) * d), sy + Math.round(Math.sin(an) * d * 0.8), 2 + (k & 1), 2);
      }
      g.fillStyle = col[tick % 6 < 3 ? 1 : 2]; this.ring(g, sx, Stage.ground, Math.round(20 + 22 * p), Math.round(4 + 5 * p));
    });
  },

  /* ---- the bard's magic ---- */
  domeImg(rx, ry) {
    const key = 'd' + rx + '_' + ry; let c = this.cache.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = rx * 2 + 1; c.height = ry + 2;
    const g = c.getContext('2d'), col = RAMP.cyan;
    for (let y = 0; y <= ry; y++) for (let x = 0; x <= rx * 2; x++) {
      const dx = (x - rx) / rx, dy = (ry - y) / ry, d = dx * dx + dy * dy;
      if (d > 1) continue;
      const lit = dx < -0.2 && dy > 0.45;
      if (d > 0.9) { g.globalAlpha = 0.95; g.fillStyle = lit ? col[0] : col[2]; }
      else if (d > 0.76) { g.globalAlpha = 0.42; g.fillStyle = lit ? col[1] : col[2]; if ((x + y) % 2) continue; }
      else { g.globalAlpha = 0.14; g.fillStyle = col[2]; if ((x % 6 === 0 && y % 3 === 0) || ((x + 3) % 6 === 0 && y % 3 === 1)) g.globalAlpha = 0.5; }
      g.fillRect(x, y, 1, 1);
    }
    this.cache.set(key, c); return c;
  },
  drawDome(g, actor, cx, feet, p, a) {
    const rx = Math.max(24, Math.round(actor.wide * 0.85)), ry = Math.round(actor.tall * 1.18), img = this.domeImg(rx, ry), h = Math.round(img.height * p);
    if (h < 1) return;
    g.globalAlpha = a; g.drawImage(img, 0, img.height - h, img.width, h, cx - rx, feet - h + 1, img.width, h); g.globalAlpha = 1;
  },
  dome(actor, ms) {
    this.add('fx', ms || 700, (g, p) => this.drawDome(g, actor, Stage.X(actor.x), Stage.ground, Math.min(1, p * 3), p > 0.6 ? 2.5 * (1 - p) : 1));
    this.spray(actor.x, 26, RAMP.cyan, 16, 80, 600, { type: 1, g: 30 });
  },
  auraBack() {},
  auraFront(g, actor, cx, feet) {
    if (actor.au === 'shield') this.drawDome(g, actor, cx, feet, 1, 0.62 + 0.18 * Math.sin(Stage.t / 260));
    else if (actor.au === 'heal' || actor.au === 'song') {
      const col = RAMP[actor.au === 'heal' ? 'green' : 'gold'];
      for (let k = 0; k < 6; k++) { const u = (Stage.t / 900 + k / 6) % 1, x = cx + Math.round((Actor.rnd(k) - 0.5) * actor.wide * 1.2), y = feet - Math.round(u * actor.tall); g.fillStyle = col[k % 3]; g.globalAlpha = 1 - u; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
      g.globalAlpha = 1;
    }
  },
  pillar(x, ramp, ms, width, delay) {
    const col = RAMP[ramp];
    this.add('fx', ms, (g, p) => {
      const sx = Stage.X(x), w = Math.max(2, Math.round(width * Math.sin(Math.PI * Math.min(1, p * 1.15))));
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = col[3]; g.globalAlpha = 0.35; g.fillRect(sx - w, 0, w * 2, Stage.ground);
      g.fillStyle = col[2]; g.globalAlpha = 0.3; g.fillRect(sx - (w >> 1) - 2, 0, w + 4, Stage.ground);
      g.fillStyle = col[1]; g.globalAlpha = 0.45 * (1 - p); g.fillRect(sx - (w >> 2), 0, w >> 1, Stage.ground);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 - p; g.fillStyle = col[1];
      this.ring(g, sx, Stage.ground, Math.round(8 + p * 30), Math.round(2 + p * 6));
    }, null, delay);
  },
  heal(actor) {
    this.pillar(actor.x, 'green', 750, 18);
    for (let i = 0; i < 22; i++) this.part(actor.x + (Math.random() - 0.5) * 40, Math.random() * 30, 0, 24 + Math.random() * 40, -10, 500 + Math.random() * 500, RAMP.green[i % 3], 1, 1 + (i % 4 === 0));
  },
  /* each Great Song has its own look. Returns the ms until it strikes */
  song(kind, from, to) {
    const a = this.point(from), b = this.point(to), col = RAMP[SONG_RAMP[kind] || 'gold'], mid = () => this.point(to);
    if (kind === 'finale') { this.song('steady', from, to); this.after(150, () => this.song('breeze', from, to)); this.after(330, () => this.song('chord', from, to)); this.after(520, () => this.song('power', from, to)); return 800; }
    if (kind === 'steady') {
      for (let i = 0; i < 4; i++) {
        this.add('fx', 420, (g, p) => { g.globalAlpha = 1 - p; g.fillStyle = col[1]; this.ring(g, Stage.X(a.x), Stage.Y(a.h), Math.round(8 + p * 36), Math.round(8 + p * 36), 2); g.globalAlpha = 1; }, null, i * 120);
        this.pillar(a.x + (b.x - a.x) * (i + 1) / 4, 'gold', 320, 6, i * 120);
      }
      return 480;
    }
    if (kind === 'breeze') {
      const leaf = [0, 1, 2].map(k => this.note(['green', 'cyan', 'green'][k], k % 2 ? 'one' : 'two'));
      for (let i = 0; i < 10; i++) this.add('fx', 520, (g, p) => {
        const x = a.x + (b.x - a.x) * p, h = a.h + (b.h - a.h) * p + Math.sin(p * 9 + i * 1.3) * (10 + i * 2.2) * (1 - p * 0.6), n = leaf[i % 3];
        g.drawImage(n, Stage.X(x) - 4, Stage.Y(h) - 4); this.part(x - 4, h, -30, 8, 40, 260, col[1 + i % 3], 4, 1);
      }, null, i * 42);
      return 560;
    }
    if (kind === 'swing') {
      const img = this.note('purple', 'big');
      for (let i = 0; i < 5; i++) this.add('fx', 620, (g, p) => {
        const c = mid(), an = Math.sin(p * 9 + i * 1.25) * 1.1 * (1 - p * 0.3), len = 18 + i * 11, x = Stage.X(c.x) + Math.round(Math.sin(an) * len), y = Stage.Y(c.h + 40) + Math.round(Math.cos(an) * len);
        g.globalAlpha = p > 0.8 ? (1 - p) * 5 : 1; this.light(g, col[2], x, y, 10); g.globalAlpha = p > 0.8 ? (1 - p) * 5 : 1; g.drawImage(img, x - 6, y - 6); g.fillStyle = col[2]; this.line(g, Stage.X(c.x), Stage.Y(c.h + 40), x, y - 6, 1); g.globalAlpha = 1;
      }, null, i * 45);
      return 420;
    }
    if (kind === 'splash') {
      const paints = ['red', 'gold', 'cyan', 'green', 'orange'];
      for (let i = 0; i < 9; i++) {
        const dx = (Actor.rnd(i + 3) - 0.5) * 56, dh = (Actor.rnd(i + 11) - 0.5) * 48, c = RAMP[paints[i % 5]];
        this.add('fx', 380, (g, p) => {
          const m = mid(), x = Stage.X(m.x + dx), y = Stage.Y(m.h + dh), r = Math.round(3 + 7 * Math.min(1, p * 3));
          g.globalAlpha = p > 0.55 ? (1 - p) / 0.45 : 1; g.fillStyle = c[2]; this.disc(g, x, y, r); g.fillStyle = c[1]; this.disc(g, x - 1, y - 1, Math.max(1, r - 3));
          g.fillStyle = c[2]; for (let k = 0; k < 6; k++) { const an = k + i, d = r + 2 + Math.round(p * 9); g.fillRect(x + Math.round(Math.cos(an) * d), y + Math.round(Math.sin(an) * d), 2, 2); }
          g.globalAlpha = 1;
        }, null, i * 40);
        this.after(i * 40, () => { const m = mid(); this.spray(m.x + dx, m.h + dh, c, 6, 70, 420); });
      }
      return 380;
    }
    if (kind === 'power') {
      Stage.flash(col[1], 200); Stage.shake(5, 520);
      for (let i = 0; i < 3; i++) this.add('fx', 260, (g, p) => {
        const m = mid(), sx = Stage.X(m.x + (i - 1) * 16), end = Stage.Y(m.h - 14), seed = (Stage.t / 55 | 0) * 7 + i * 31;
        let x = sx + (i - 1) * 26, y = 0;
        for (let k = 1; k <= 7; k++) {
          const nx = k === 7 ? sx : Math.round(x + (Actor.rnd(seed + k) - 0.5) * 34 + (sx - x) * 0.3), ny = Math.round(end * k / 7);
          g.globalAlpha = 1 - p; g.fillStyle = col[2]; this.line(g, x, y, nx, ny, 5); g.fillStyle = col[0]; this.line(g, x, y, nx, ny, 2); x = nx; y = ny;
        }
        this.light(g, col[2], sx, end, 26, 1 - p);
      }, null, 60 + i * 110);
      return 300;
    }
    if (kind === 'bassline') {
      Stage.shake(2, 600);
      for (let i = 0; i < 4; i++) this.add('fx', 460, (g, p) => {
        const sx = Stage.X(a.x + (b.x - a.x + 30) * p), H = Math.round(20 * Math.sin(Math.PI * Math.min(1, p)) + 6);
        for (let k = -14; k <= 14; k += 2) { const h = Math.round(H * (1 - (k / 15) * (k / 15))); g.fillStyle = col[3]; g.fillRect(sx + k, Stage.ground - h, 2, h); g.fillStyle = col[1]; g.fillRect(sx + k, Stage.ground - h, 2, 2); }
      }, null, i * 110);
      return 460;
    }
    if (kind === 'chord') {
      ['cyan', 'gold'].forEach((r, i) => {
        const c = RAMP[r], lift = i ? 30 : -6;
        this.add('fx', 420, (g, p) => {
          const m = mid(), x0 = Stage.X(a.x + 12), y0 = Stage.Y(a.h + lift * 0.4), x1 = Stage.X(m.x), y1 = Stage.Y(m.h), q = Math.min(1, p * 2);
          g.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1;
          const xe = Math.round(x0 + (x1 - x0) * q), ye = Math.round(y0 + (y1 - y0) * q), bend = Math.round((i ? -1 : 1) * 26 * Math.sin(Math.PI * q)), xm = (x0 + xe) >> 1, ym = ((y0 + ye) >> 1) + bend;
          g.fillStyle = c[2]; this.line(g, x0, y0, xm, ym, 5); this.line(g, xm, ym, xe, ye, 5); g.fillStyle = c[0]; this.line(g, x0, y0, xm, ym, 2); this.line(g, xm, ym, xe, ye, 2);
          this.light(g, c[2], xe, ye, 16, 0.8); g.globalAlpha = 1;
        });
        this.pillar(b.x + (i ? 14 : -14), r, 520, 10, 210);
      });
      return 260;
    }
    return 200;
  },

  /* ---- notes that gather around the bard while a phrase is played ---- */
  gather(actor, kind) { if (this.held.length < 16) this.held.push({ a: actor, t: 0, img: this.note(SONG_RAMP[kind] || 'gold', this.held.length % 3 ? 'two' : 'one'), col: RAMP[SONG_RAMP[kind] || 'gold'] }); },
  heldAt(n, i) {
    const a = n.a, an = Stage.t / 420 + i * 2.4, k = Math.min(1, n.t / 180), r = (a.wide * 0.55 + 6 + (i % 3) * 4) * (2 - k);
    return { x: a.x + Math.cos(an) * r, h: a.tall * (0.35 + (i % 4) * 0.2) + Math.sin(an) * 5 };
  },
  drawHeld(g) {
    for (let i = 0; i < this.held.length; i++) {
      const n = this.held[i], p = this.heldAt(n, i), x = Stage.X(p.x), y = Stage.Y(p.h);
      this.light(g, n.col[2], x, y, 8); g.drawImage(n.img, x - (n.img.width >> 1), y - (n.img.height >> 1));
    }
  },
  /* all gathered notes fly at once; onHit when the last one lands. Returns how many there were */
  release(to, onHit, ramp) {
    const held = this.held, n = held.length; this.held = [];
    held.forEach((h, i) => { const p = this.heldAt(h, i); this.bolt({ x: p.x - 14, h: p.h }, to, { kind: 'good', ramp: ramp || 'gold', ms: 190, delay: i * 22, onHit: () => { this.hit(to, 0, ramp); if (i === n - 1 && onHit) onHit(); } }); });
    if (!n && onHit) onHit();
    return n;
  },
  /* the gathered notes go out: they rise a little and drop away */
  drop() {
    const held = this.held; this.held = [];
    held.forEach((h, i) => { const p = this.heldAt(h, i); this.part(p.x, p.h, (i % 2 ? 1 : -1) * 6, 20, 140, 700, '#fff', 2, 1, this.note('grey', 'two')); });
    return held.length;
  },
  fizzle(actor, n) {
    const have = this.drop(), img = this.note('grey', 'two'), c = this.point(actor);
    for (let i = have; i < (n || 6); i++) this.part(c.x + (Math.random() - 0.5) * 36 + 8, c.h + Math.random() * 14, (Math.random() - 0.5) * 20, 30, 150, 620, '#fff', 2, 1, img);
  },
  /* one sour note: it falls by the bard */
  dud(actor) { this.part(actor.x + 14, actor.tall * 0.8, 10 + Math.random() * 20, 45, 160, 520, '#fff', 2, 1, this.note('grey', 'one')); },
  /* the gathered notes float up into the light */
  rise() { const held = this.held; this.held = []; held.forEach((h, i) => { const p = this.heldAt(h, i); this.part(p.x, p.h, (h.a.x - p.x) * 0.8, 40 + (i % 4) * 12, -20, 800, '#fff', 2, 1, h.img); }); },
  /* the noise bursts off a monster */
  burst(actor) {
    const c = this.point(actor);
    this.spray(c.x, c.h, RAMP.noise, 46, 150, 800, { type: 3, g: 60 });
    this.spray(c.x, c.h, RAMP.white, 18, 90, 600, { type: 1, g: 0 });
    this.add('fx', 420, (g, p) => { g.globalAlpha = 1 - p; g.fillStyle = RAMP.gold[0]; this.ring(g, Stage.X(c.x), Stage.Y(c.h), Math.round(10 + p * 70), Math.round(10 + p * 60), 2); g.fillStyle = RAMP.noise[1]; this.ring(g, Stage.X(c.x), Stage.Y(c.h), Math.round(p * 60), Math.round(p * 50), 2); g.globalAlpha = 1; });
  },
  notes(actor, n, ramp) {
    const img = this.note(ramp || 'gold', 'two'), alt = this.note('cyan', 'one');
    for (let i = 0; i < n; i++) this.after(i * 130, () => this.part(actor.x + (Math.random() - 0.5) * actor.wide, actor.tall * 0.8 + actor.h, (Math.random() - 0.5) * 18, 30, -4, 1100, '#fff', 2, 1, i % 2 ? alt : img));
  },
  confetti() {
    const v = Stage.view(), top = Stage.ground, cs = ['#ff5d7d', '#ffd166', '#5fe0c0', '#6fb6ff', '#c9a0ff'];
    for (let i = 0; i < 110; i++) this.part(v.x0 + Math.random() * v.w, top + Math.random() * 60, (Math.random() - 0.5) * 30, -20 - Math.random() * 50, 18, 2200 + Math.random() * 900, cs[i % 5], 4, 1);
  },

  /* ---- pixel writing ---- */
  textImg(str, color, size) {
    const key = str + '|' + color + size; let c = this.texts.get(key); if (c) return c;
    const col = RAMP[color] || RAMP.white, k = size >= 16 ? 2 : 1, bold = size >= 13 ? 1 : 0;
    const glyphs = [...String(str).toUpperCase()].map(ch => (PIXFONT[ch] || PIXFONT['?']).split(' '));
    const at = []; let x = 0;
    glyphs.forEach(rows => { const gw = Math.max(...rows.map(r => r.length)); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') for (let b = 0; b <= bold; b++) at.push([x + i + b, y]); }); x += gw + bold + 1; });
    const on = new Set(at.map(q => q[0] + ',' + q[1]));
    c = document.createElement('canvas'); c.width = (x + 2) * k; c.height = 10 * k;
    const g = c.getContext('2d');
    g.fillStyle = '#17122b';   // outline and drop shadow
    at.forEach(q => g.fillRect(q[0] * k, q[1] * k, 3 * k, 4 * k));
    at.forEach(q => { g.fillStyle = q[1] < 3 ? col[0] : q[1] < 5 ? col[1] : col[2]; g.fillRect((q[0] + 1) * k, (q[1] + 1) * k, k, k); });
    if (this.texts.size > 80) this.texts.delete(this.texts.keys().next().value);
    this.texts.set(key, c); return c;
  },
  /* floating words and numbers; always kept inside the screen. The effect is returned: its words can still be changed */
  text(str, x, h, o) {
    o = o || {};
    const e = this.add('top', o.ms || 850, (g, p) => {
      const img = this.textImg(String(e.str), e.color, e.size);
      const sx = Math.max(2, Math.min(Stage.w - img.width - 2, Stage.X(x) - (img.width >> 1)));
      const y = Math.max(2, Stage.Y(h + Math.min(1, p * 2.5) * (o.rise === undefined ? 10 : o.rise)) - (img.height >> 1) - (p < 0.1 ? 3 : 0));
      g.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1; g.drawImage(img, sx, y); g.globalAlpha = 1;
    }, null, o.delay);
    e.str = str; e.color = o.color || 'white'; e.size = o.size || 11; return e;
  }
};
