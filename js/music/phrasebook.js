/* ==== PHRASEBOOK: phrases and songs a person made, on top of what the computer writes ====
   Data (STUDIO_SHIPPED for everyone, plus this device's own from the Studio):
     phrases: [{ id, level, hand, meter, bars, style, mode: 'major'|'minor', chords: [one string per bar], rh: '0/1 2/1 #3/2', lh: '' }]
       (phrases saved before have a tier instead of level and hand; see dials())
       notes are scale steps from the tonic, so a phrase plays in any key it fits
     taste:   { style: { smooth, lively, ending, busy } } nudges for the phrase writer
     songs:   { songId: { form, kit } } changed band songs */
'use strict';
const Phrasebook = {
  KEY: 'pianoQuest.studio', CHANCE: 0.4, last: null,
  empty: () => ({ v: 1, phrases: [], taste: {}, songs: {}, notes: [], use: true }),
  local() { try { const s = JSON.parse(localStorage.getItem(this.KEY)); return s && s.v === 1 ? Object.assign(this.empty(), s) : this.empty(); } catch (e) { return this.empty(); } },
  save(d) { try { localStorage.setItem(this.KEY, JSON.stringify(d)); this.load(); return true; } catch (e) { return false; } },
  load() {
    const L = this.local(), own = L.use ? L : this.empty();
    this.phrases = STUDIO_SHIPPED.phrases.concat(own.phrases.filter(p => !STUDIO_SHIPPED.phrases.some(q => q.id === p.id)));
    this.tastes = Object.assign({}, STUDIO_SHIPPED.taste, own.taste);
    if (!this.orig) { this.orig = {}; Object.keys(BAND_SONGS).forEach(id => { this.orig[id] = { form: BAND_SONGS[id].form, kit: BAND_SONGS[id].kit }; }); }
    Object.keys(BAND_SONGS).forEach(id => Object.assign(BAND_SONGS[id], this.orig[id], STUDIO_SHIPPED.songs[id] || {}, own.songs[id] || {}));
  },
  taste(style) { return (this.tastes && this.tastes[style]) || null; },
  /* level, hand and meter of a saved phrase. Old ones only have a tier: 1R 3R 3R 4R 3L 3B */
  dials(p) { const o = p.level ? null : Composer.OLD[p.tier]; return { level: o ? o[0] : p.level, hand: o ? o[1] : p.hand || 'R', meter: p.meter || 4, old: !!o }; },
  /* the staff range of one hand ('R' or 'L'). Old phrases keep the range they were written in, so they sound the same */
  range(p, hand, key) {
    const d = this.dials(p);
    if (!d.old) return Composer.rangeOf(d.level, hand, key);
    const t = Composer.TIER[p.tier];
    return hand === 'L' && t.hand !== 'L' ? [19, 27] : [t.lo, t.hi];
  },
  /* a saved phrase -> a phrase in this key (null when it does not fit) */
  build(p, key) {
    const d = this.dials(p), meter = d.meter;
    if (!KEYS[key] || (KEYS[key].mode === 'minor') !== (p.mode === 'minor')) return null;
    let bad = false;
    const make = (str, hand, soft) => {
      const [lo, hi] = this.range(p, hand, key), ctx = keyCtx(key, homeFor(key, lo, hi)), out = [];
      let beat = 0;
      (str || '').trim().split(/\s+/).filter(Boolean).forEach(tok => {
        const [n, len] = tok.split('/'), dur = +len, bar = Math.floor(beat / meter + 1e-6);
        if (n === 'r') out.push({ rest: true, whole: dur === meter && beat % meter === 0, beat, dur, bar });
        else {
          const m = /^(#|b)?(-?\d+)$/.exec(n); if (!m) { bad = true; return; }
          const sp = ctx.spell(+m[2], m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0);
          if (!soft && (sp.d < lo || sp.d > hi) || Math.abs(sp.alter) > 1) bad = true;
          out.push({ d: sp.d, alter: sp.alter, midi: sp.midi, beat, dur, bar, hand });
        }
        beat += dur;
      });
      if (Math.abs(beat - p.bars * meter) > 1e-6) bad = true;
      Composer.signs(out, key); return out;
    };
    let rh = [], lh = [];
    if (d.hand === 'L') lh = make(d.old ? p.rh : p.lh, 'L');        // old bass phrases were kept in 'rh'
    else if (d.hand === 'R') rh = make(p.rh, 'R');
    else { rh = make(p.rh, 'R', d.hand === 'A'); lh = make(p.lh, 'L', true); }
    if (bad) return null;
    const style = Composer.STYLE[p.style] || {};
    const ph = { key, bars: p.bars, meter, beats: p.bars * meter, clef: Composer.HANDS[d.hand].clef, hand: d.hand, level: d.level, swing: !!style.swing, style: p.style,
      rh, lh, chords: p.chords.slice(), own: p.id };
    ph.sig = Composer.sigOf(ph);
    ph.events = Composer.eventsOf(ph);
    return ph.events.length >= 2 ? ph : null;
  },
  /* a composed phrase -> saved form: notes are scale steps from the tonic */
  store(ph) {
    const p = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), level: ph.level, hand: ph.hand, meter: ph.meter || 4,
      bars: ph.bars, style: ph.style, mode: KEYS[ph.key].mode, chords: ph.chords.slice(), rh: '', lh: '' };
    const str = (notes, hand) => {
      const [lo, hi] = this.range(p, hand, ph.key), home = homeFor(ph.key, lo, hi), ka = keyAlter(ph.key);
      return notes.map(n => n.rest ? 'r/' + n.dur : (n.alter - ka[mod(n.d, 7)] > 0 ? '#' : n.alter - ka[mod(n.d, 7)] < 0 ? 'b' : '') + (n.d - home) + '/' + n.dur).join(' ');
    };
    p.rh = str(ph.rh, 'R'); p.lh = str(ph.lh, 'L');
    return p;
  },
  /* q: { level, hand, bars, meter, style, key }. Now and then a person's phrase instead of a new one */
  pick(q) {
    if (!this.phrases || !this.phrases.length || Math.random() > this.CHANCE) return null;
    const o = q.level ? null : Composer.OLD[q.tier], level = o ? o[0] : q.level, hand = o ? o[1] : q.hand || 'R', meter = q.meter || 4;
    const pool = this.phrases.filter(p => { const d = this.dials(p); return d.level === level && d.hand === hand && d.meter === meter && p.bars === q.bars && p.style === q.style && p.id !== this.last; });
    while (pool.length) {
      const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], ph = this.build(p, q.key);
      // off-beats (a long note that starts between the beats) wait for level 5, also in a person's phrase
      if (ph && (level >= 5 || !ph.rh.concat(ph.lh).some(n => !n.rest && n.dur >= 1 && n.beat % 1))) { this.last = p.id; return ph; }
    }
    return null;
  }
};
