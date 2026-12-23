/* ==== SHARE: pictures for stories (1080x1920), drawn from the game's own art, and an invitation for teachers ====
   Players are often children: a card never carries a name, and nothing leaves the device before the share sheet is used. */
'use strict';
const Share = {
  LINK: 'https://alvacy.com/playpianoquest', SHORT: 'alvacy.com/playpianoquest', TAG: '@playpianoquest', W: 1080, H: 1920,
  can: () => !CONFIG.native,   // the App Store copy for children needs a parent check first

  /* ---- drawing ---- */
  pic: src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = src; }),
  text(c, s, x, y, size, color, o) {
    o = o || {}; c.font = `${o.txt ? '800 ' : ''}${size}px ${o.txt ? 'Nunito' : 'Quest'}, system-ui, sans-serif`; c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic';
    if (!o.flat) { c.fillStyle = '#17122b'; for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5], [-5, 9], [5, 9], [0, 10]]) c.fillText(s, x + dx, y + dy); }
    c.fillStyle = color; c.fillText(s, x, y);
  },
  /* words broken into lines that fit; returns the y under the last line */
  lines(c, s, x, y, size, color, max, o) {
    c.font = `${o && o.txt ? '800 ' : ''}${size}px ${o && o.txt ? 'Nunito' : 'Quest'}, system-ui, sans-serif`; const out = []; let cur = '';
    s.split(' ').forEach(w => { if (cur && c.measureText(cur + ' ' + w).width > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); out.push(cur);
    out.forEach((l, i) => this.text(c, l, x, y + i * size * 1.02, size, color, o)); return y + (out.length - 1) * size * 1.02;
  },
  plate(c, x, y, w, h, fill, line) { c.fillStyle = '#17122b'; c.fillRect(x - 8, y, w + 16, h); c.fillRect(x, y - 8, w, h + 16); c.fillStyle = line; c.fillRect(x, y, w, h); c.fillStyle = fill; c.fillRect(x + 8, y + 8, w - 16, h - 16); },
  sprite(c, id, anim, frame, x, y, k, flip) {   // x: middle, y: the ground
    const sp = Assets.sprites[id]; if (!sp) return; const a = Assets.anim(sp, anim), w = sp.frame_w, h = sp.frame_h, f = Math.min(frame, a.frames - 1);
    c.save(); c.translate(Math.round(x), Math.round(y)); if (flip) c.scale(-1, 1); c.drawImage(sp.img, f * w, a.row * h, w, h, Math.round(-w * k / 2), -h * k, w * k, h * k); c.restore();
  },
  async scene(c, id, top, k) {   // the painted place, top: where its picture starts
    const art = SCENE_ART[id], w = 480 * k, h = 270 * k, x = Math.round((this.W - w) / 2);
    c.fillStyle = art.top; c.fillRect(0, 0, this.W, top + 2); c.fillStyle = art.bottom; c.fillRect(0, top + h - 2, this.W, this.H);
    for (const l of art.layers) { try { c.drawImage(await this.pic(`assets/scenes/${id}/${l}.png`), x, top, w, h); } catch (e) { console.warn('share picture', e.message); } }
    const f = c.createLinearGradient(0, top, 0, top + 320); f.addColorStop(0, art.top); f.addColorStop(1, art.top + '00'); c.fillStyle = f; c.fillRect(0, top, this.W, 320);   // no seam where the picture starts
    return top + art.ground * k;
  },
  async foot(c) {
    this.plate(c, 90, 1640, 900, 190, '#ffcf5c', '#fff0b8');
    this.text(c, 'Play free on your own piano', 540, 1722, 66, '#2d1450', { flat: true }); this.text(c, this.SHORT, 540, 1792, 50, '#2d1450', { flat: true, txt: true });
    this.text(c, this.TAG, 540, 1888, 44, '#ffffff');
  },
  async canvas() {
    const cv = document.createElement('canvas'); cv.width = this.W; cv.height = this.H; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load('80px Quest'), document.fonts.load('800 50px Nunito')]).catch(() => {});
    return [cv, c];
  },
  stars(c, n, y) { const im = pxCanvasStar; [0, 1, 2].forEach(i => im(c, 540 + (i - 1) * 150 - 60, y - (i === 1 ? 16 : 0), 10, i < n)); },

  /* a monster won over, or a Great Song performed */
  async victory(o) {
    const [cv, c] = await this.canvas(), g = await this.scene(c, o.scene, 300, 5), logo = await this.pic('assets/ui/logo.png');
    c.drawImage(logo, 540 - 300, 70, 600, 220);
    this.lines(c, o.title, 540, 420, 104, '#ffcf5c', 960);
    if (o.enemy) { const e = ENEMIES[o.enemy], sp = Assets.sprites[enemySpr(e)], k = sp && sp.frame_h > 80 ? 7 : 6; this.sprite(c, enemySpr(e), 'idle', 0, 760, g + 60, k, false); }
    this.sprite(c, o.girl ? 'hero2_battle' : 'hero_battle', 'cast', 2, o.enemy ? 260 : 460, g + 70, 7); this.sprite(c, 'kitten', 'cheer', 1, o.enemy ? 470 : 760, g + 120, 5);
    this.stars(c, o.stars, g + 150);
    await this.foot(c); return cv;
  },
  /* one line of music at the player's own level, as a question to friends */
  async riddle(o) {
    const [cv, c] = await this.canvas(), g = await this.scene(c, o.scene, 300, 5);
    this.lines(c, 'Can you read this before it attacks?', 540, 190, 104, '#ffcf5c', 980);
    this.plate(c, 60, 400, 960, 500, '#fdfbf3', '#f3e3b3');
    const css = '.sl{stroke:#2b2b3a;stroke-width:1.5}.bar{stroke:#2b2b3a;stroke-width:1.5}.bar.thick{stroke-width:4.5}.stem,.ledger{stroke:#1b1b2f;stroke-width:1.8}.beam,.tie,.slur,.gl,.dot{fill:#1b1b2f}.barbg,.halo{fill:transparent}.mk,.playhead{display:none}text{font-family:Georgia,serif}',
      best = [2, 1].map(per => { const svg = Staff.render(o.ph, { perRow: per }).svg, b = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); return { svg, vw: +b[1], vh: +b[2], s: Math.min(900 / b[1], 460 / b[2]) }; }).sort((a, b) => b.s - a.s)[0], { svg, vw, vh, s } = best, w = Math.round(vw * s), h = Math.round(vh * s);
    const full = svg.replace(/<svg /, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `).replace(/(<svg[^>]*>)/, `$1<style>${css}</style>`);
    c.imageSmoothingEnabled = true; c.drawImage(await this.pic('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(full)), 540 - w / 2, 650 - h / 2, w, h); c.imageSmoothingEnabled = false;
    const e = ENEMIES[o.enemy], sp = Assets.sprites[enemySpr(e)], k = sp && sp.frame_h > 80 ? 6 : 6; this.sprite(c, enemySpr(e), 'attack', 1, 770, g + 60, k); this.sprite(c, o.girl ? 'hero2_battle' : 'hero_battle', 'idle', 0, 270, g + 70, 7);
    this.plate(c, 250, g + 130, 580, 110, '#3a2d6b', '#8d80c8'); this.text(c, '5 seconds. Go!', 540, g + 206, 72, '#ffffff');
    await this.foot(c); return cv;
  },
  /* a fresh line to read: two bars at this bard's level */
  phrase(w, n) {
    const d = Reading.of(n), song = BAND_SONGS[n.song || w.songs[n.boss ? 'boss' : 'battle']], keys = Composer.keysFor(d.level, song.mode === 'minor' ? 'minor' : 'major');
    return Composer.compose({ level: d.level, hand: d.hand, meter: d.meter, key: keys[Math.floor(Math.random() * keys.length)], bars: 2, chords: song.mode === 'minor' ? ['i', 'V'] : ['I', 'V'], density: .5, style: w.style });
  },

  /* ---- the window ---- */
  /* back: called when the window closes (the result card it was opened from is drawn again) */
  open(kinds, back) {
    const o = UI.overlay(`<h2>Share</h2>${kinds.length > 1 ? `<div class="seg sh-tabs">${kinds.map((k, i) => `<button class="btn small" data-k="${i}">${k.name}</button>`).join('')}</div>` : ''}
      <div class="sh-pic" id="shPic"><p class="muted">Painting your picture...</p></div><p class="muted small" id="shMsg" aria-live="polite">No name is on it. Children: ask a grown-up first.</p>
      <div class="row-end mid"><button class="btn ghost" id="shBack">Back</button><button class="btn" id="shSave">Save picture</button><button class="btn gold" id="shGo">Share</button></div>`, 'share');
    const say = t => { const m = $('#shMsg'); if (m) m.textContent = t; }, go = $('#shGo', o), save = $('#shSave', o); let file = null, url = '', turn = 0;
    const clear = () => { if (url) URL.revokeObjectURL(url); url = ''; file = null; };
    const show = async i => {
      const t = ++turn; clear(); go.disabled = save.disabled = true; $$('[data-k]', o).forEach((b, k) => b.classList.toggle('gold', k === i)); $('#shPic').innerHTML = '<p class="muted">Painting your picture...</p>';
      try {
        const cv = await kinds[i].draw(), blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('empty')), 'image/png'));
        if (t !== turn || !$('#shPic')) return;
        file = new File([blob], 'piano-quest.png', { type: 'image/png' }); url = URL.createObjectURL(blob); $('#shPic').innerHTML = `<img src="${url}" alt="${esc(kinds[i].name)}">`; go.disabled = save.disabled = false;
      } catch (e) { console.warn('share', e); if (t === turn && $('#shPic')) { $('#shPic').innerHTML = ''; say('The picture could not be made on this device. A screenshot works too.'); } }
    };
    $$('[data-k]', o).forEach(b => b.onclick = () => { Snd.fx('tap'); show(+b.dataset.k); });
    /* On an iPhone or iPad a web page may not write to Photos, and a download from the Home Screen game ends on an empty file page.
       Apple's own menu has "Save Image", which does go to Photos: so there, both buttons open it. */
    const ios = HomeScreen.ios(), can = () => file && navigator.canShare && navigator.canShare({ files: [file] });
    const hold = () => say('Hold your finger on the picture, then choose Save to Photos.');
    const keep = () => { if (ios) return hold(); const a = document.createElement('a'); a.href = url; a.download = 'piano-quest.png'; document.body.appendChild(a); a.click(); a.remove(); say('Saved. Look in your downloads or your gallery.'); };
    const sheet = (done, fail) => navigator.share({ files: [file] }).then(() => say(done), e => { if (e.name !== 'AbortError') fail(); });
    save.onclick = () => { if (!file) return; if (ios && can()) { say('Choose Save Image. It goes to your Photos.'); sheet('Done. If you chose Save Image, it is in your Photos.', hold); } else keep(); };
    go.onclick = () => { if (!file) return; if (can()) sheet(`Thank you! Tag ${this.TAG} so we can see it.`, () => { if (!ios) say('Sharing did not open. The picture is being saved instead.'); keep(); }); else keep(); };
    $('#shBack', o).onclick = () => { turn++; clear(); Snd.fx('tap'); UI.closeOverlay(); if (back) back(); };
    show(0);
  },
  /* from a won battle */
  won(w, n, stars, back) {
    const girl = Store.d.hero === 'girl', e = ENEMIES[n.enemy], name = e.name.replace(/^The /, 'the '), scene = w.id + (n.area + 1), ph = this.phrase(w, n);
    this.open([{ name: 'My victory', draw: () => this.victory({ scene, enemy: n.enemy, girl, stars, title: `I freed ${/^the /.test(name) || n.boss ? name : 'the ' + name}!` }) },
      { name: 'Can you read this?', draw: () => this.riddle({ scene, enemy: n.enemy, girl, ph }) }], back);
  },
  song(w, stars) { this.open([{ name: 'My concert', draw: () => this.victory({ scene: w.id === 'neon' || w.id === 'meadow' ? 'neon2' : w.id + '3', enemy: w.nodes.find(n => n.boss).enemy, girl: Store.d.hero === 'girl', stars, title: `I performed the ${Road.songName(w)}!` }) }], () => Songbook.open()); },

  /* ---- tell a teacher or a friend ---- */
  INVITE: 'Piano Quest is a free sight reading game for piano students. You play a real piano and the notes become magic.',
  invite() {
    const o = UI.overlay(`<h2>Tell a teacher or a friend</h2><p>Let them scan this, or send them the link.</p><img class="sh-qr" src="assets/ui/qr.png" alt="QR code for ${this.SHORT}"><p class="sh-link"><b>${this.SHORT}</b></p>
      <p class="muted small" id="shMsg" aria-live="polite">Children: ask a grown-up first.</p><div class="row-end mid"><button class="btn ghost" id="shBack">Back</button><button class="btn" id="shCopy">Copy the link</button>${navigator.share ? '<button class="btn gold" id="shGo">Send</button>' : ''}</div>`, 'share');
    const say = t => { const m = $('#shMsg'); if (m) m.textContent = t; }, bad = () => say(`Copying did not work here. The link is ${this.SHORT}`);
    const copy = () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(this.LINK).then(() => say('Copied. Paste it into a message.'), bad); else bad(); };
    $('#shBack', o).onclick = () => { Snd.fx('tap'); UI.closeOverlay(); }; $('#shCopy', o).onclick = copy;
    const go = $('#shGo', o); if (go) go.onclick = () => navigator.share({ title: 'Piano Quest', text: this.INVITE, url: this.LINK }).catch(e => { if (e.name !== 'AbortError') copy(); });
  }
};
/* a star in big pixels, from the icon's own grid */
function pxCanvasStar(c, x, y, k, on) {
  const [cols, rows] = ICONS.star; rows.split(',').forEach((r, j) => [...r].forEach((ch, i) => { const n = 'abcd'.indexOf(ch); if (n < 0) return; c.fillStyle = on ? cols[n] : ['#17122b', '#2c2456', '#3f3672', '#5a4f94'][n]; c.fillRect(Math.round(x + i * k), Math.round(y + j * k), k, k); }));
}
