/* ==== PHRASEBOOK: phrases and songs a person made, on top of what the computer writes ====
   Data (STUDIO_SHIPPED for everyone, plus this device's own from the Studio):
     phrases: [{ id, tier, bars, style, mode: 'major'|'minor', chords: [one string per bar], rh: '0/1 2/1 #3/2', lh: '' }]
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
  /* the staff range of each hand for a tier */
  range(tier) { const t = Composer.TIER[tier]; return t.hand === 'L' ? { lh: [t.lo, t.hi] } : { rh: [t.lo, t.hi], lh: [19, 27] }; },
  /* a saved phrase -> a phrase in this key (null when it does not fit the range) */
  build(p, key) {
    const td = Composer.TIER[p.tier], bass = td.hand === 'L', both = td.hand === 'both';
    if ((KEYS[key].mode === 'minor') !== (p.mode === 'minor')) return null;
    const make = (str, lo, hi, hand, soft) => {
      const ctx = keyCtx(key, homeFor(key, lo, hi)), out = [];
      let beat = 0, bad = false;
      (str || '').trim().split(/\s+/).filter(Boolean).forEach(tok => {
        const [n, d] = tok.split('/'), dur = +d, bar = Math.floor(beat / 4 + 1e-6);
        if (n === 'r') out.push({ rest: true, beat, dur, bar });
        else {
          const m = /^(#|b)?(-?\d+)$/.exec(n); if (!m) { bad = true; return; }
          const sp = ctx.spell(+m[2], m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0);
          if (!soft && (sp.d < lo || sp.d > hi)) bad = true;
          if (Math.abs(sp.alter) > 1) bad = true;
          out.push({ d: sp.d, alter: sp.alter, midi: sp.midi, beat, dur, bar, hand });
        }
        beat += dur;
      });
      if (bad || Math.abs(beat - p.bars * 4) > 1e-6) return null;
      Composer.signs(out, key); return out;
    };
    const main = make(p.rh, td.lo, td.hi, bass ? 'L' : 'R'); if (!main) return null;
    let lh = [];
    if (both) { lh = p.lh ? make(p.lh, 21, 27, 'L', true) : null; if (!lh) return null; }
    const style = Composer.STYLE[p.style] || {};
    const ph = { key, bars: p.bars, beats: p.bars * 4, clef: bass ? 'bass' : both ? 'grand' : 'treble', swing: !!style.swing, style: p.style, tier: p.tier,
      rh: bass ? [] : main, lh: bass ? main : lh, chords: p.chords.slice(), own: p.id };
    ph.events = Composer.eventsOf(ph);
    return ph.events.length >= 2 ? ph : null;
  },
  /* a composed phrase -> saved form */
  store(ph) {
    const td = Composer.TIER[ph.tier], bass = td.hand === 'L';
    const str = (notes, lo, hi) => {
      const home = homeFor(ph.key, lo, hi), ka = keyAlter(ph.key);
      return notes.map(n => n.rest ? 'r/' + n.dur : (n.alter - ka[mod(n.d, 7)] > 0 ? '#' : n.alter - ka[mod(n.d, 7)] < 0 ? 'b' : '') + (n.d - home) + '/' + n.dur).join(' ');
    };
    return { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), tier: ph.tier, bars: ph.bars, style: ph.style, mode: KEYS[ph.key].mode, chords: ph.chords.slice(),
      rh: str(bass ? ph.lh : ph.rh, td.lo, td.hi), lh: td.hand === 'both' ? str(ph.lh, 21, 27) : '' };
  },
  pick(q) {
    if (!this.phrases || !this.phrases.length || Math.random() > this.CHANCE) return null;
    const pool = this.phrases.filter(p => p.tier === q.tier && p.bars === q.bars && p.style === q.style && p.id !== this.last);
    while (pool.length) {
      const p = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], ph = this.build(p, q.key);
      if (ph) { this.last = p.id; return ph; }
    }
    return null;
  }
};
