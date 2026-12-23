/* ==== VOLUME: the Music and Sounds sliders (Settings and Pause), and the beat that stays when the music is off ==== */
'use strict';
const Volume = {
  NAME: { musicVol: 'Music', sfxVol: 'Sounds' }, last: 0, later: 0,
  slider(k) { const v = Snd.percent(k); return `<div class="row vol"><input type="range" data-vol="${k}" min="0" max="100" step="5" value="${v}" aria-label="${this.NAME[k]} volume"><span class="num">${v}%</span></div>`; },
  bind(root) {
    root.querySelectorAll('[data-vol]').forEach(el => { el.oninput = () => this.set(el.dataset.vol, +el.value, el.nextElementSibling); });
  },
  set(k, v, label) {
    Store.d[k] = v; Store.save(); if (label) label.textContent = v + '%';
    Snd.safe(() => { Snd.applyVol(); this.example(k); });
  },
  /* a short example while the slider moves, at most four a second (and one more where it stops) */
  example(k) {
    clearTimeout(this.later); const wait = this.last + 250 - performance.now();
    if (wait > 0) { this.later = setTimeout(() => this.example(k), wait); return; }
    this.last = performance.now();
    if (k === 'sfxVol') { Snd.fx('gem'); return; }
    if (Band.playing) return;   // the song that plays is the example
    Orch.need(['piano']); const t = Snd.ctx.currentTime + .02; [60, 64, 67].forEach((m, i) => Voice.piano(m, t + i * .09, .5, .2, Snd.music));
  },
  /* with the music at 0 a fight still needs its beat: one soft, mic-safe click per beat (count-in bars have their own) */
  beat(band, b) {
    const sp = band.spec(b); if (sp.mode === 'count' || sp.mode === 'end' || Snd.percent('musicVol') > 0) return;
    for (let k = 0; k < band.meter; k++) Snd.hat(band.barA(b) + k * band.spb, k === 0, .5);
  }
};
{ const bar = Band.bar; Band.bar = function (b) { bar.call(this, b); if (typeof Play !== 'undefined' && Play.active) Volume.beat(this, b); }; }
