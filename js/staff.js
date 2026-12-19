/* ==== STAFF: draws a phrase on a treble staff (SVG) ==== */
'use strict';
const SG = { T: 46, G: 7, BEAT: 62, PAD: 26 };
// treble clef outline (from Cat-Piano)
const TREBLE_CLEF = 'M 15 68 C 9 74 13 82 21 80 C 29 78 27 68 26 58 L 31 6 C 32 -6 36 -14 40 -10 C 44 -5 38 6 30 14 C 20 24 8 32 10 44 C 12 56 30 56 34 46 C 37 38 28 32 22 38 C 17 43 22 50 28 48';
function sy(d) { return SG.T + (38 - d) * SG.G; }   // top line = F5 (d 38)
const SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34];   // F5 C5 G5 D5 A4 E5 B4
const FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31];    // B4 E5 A4 D5 G4 C5 F4
/* accidentals drawn as paths (no font needed), centred on the note's line/space */
function accPath(sign, x, y) {
  if (sign === '#') return `<g class="accg" transform="translate(${x} ${y})"><path d="M-3 -13 V12 M3 -14 V11" stroke-width="1.8"/><path d="M-7 -2 L7 -6 M-7 6 L7 2" stroke-width="3.6"/></g>`;
  if (sign === 'b') return `<g class="accg" transform="translate(${x} ${y})"><path d="M-4 -18 V6" stroke-width="1.8"/><path d="M-4 6 C 7 0 8 -9 -4 -3" stroke-width="2.6" fill="none"/></g>`;
  return `<g class="accg" transform="translate(${x} ${y})"><path d="M-3.5 -13 V5 M3.5 -5 V13" stroke-width="1.8"/><path d="M-3.5 -2 L3.5 -4 M-3.5 5 L3.5 3" stroke-width="3.6"/></g>`;
}

const Staff = {
  /* returns { svg, xOf(beat), width } */
  render(ph, opts) {
    opts = opts || {};
    const k = KEYS[ph.key], nAcc = Math.abs(k.sig), BEAT = opts.beat || SG.BEAT;
    const tx = 74 + nAcc * 14 + 6;              // time signature
    const x0 = tx + 30;                        // first beat position
    const width = x0 + ph.beats * BEAT + 10;
    const xOf = b => x0 + 8 + b * BEAT;
    let s = '';
    const yTop = SG.T, yBot = SG.T + 56;
    for (let i = 0; i < 5; i++) s += `<line class="sl" x1="4" x2="${width - 4}" y1="${yTop + i * 14}" y2="${yTop + i * 14}"/>`;
    s += `<line class="sl" x1="4" x2="4" y1="${yTop}" y2="${yBot}"/>`;
    s += `<g transform="translate(10 ${SG.T - 6}) scale(1.05)"><path class="clef" d="${TREBLE_CLEF}"/></g>`;
    for (let i = 0; i < nAcc; i++) {
      const d = k.sig > 0 ? SHARP_STEPS[i] : FLAT_STEPS[i];
      s += accPath(k.sig > 0 ? '#' : 'b', 70 + i * 14, sy(d));
    }
    if (!opts.noTS) s += `<text class="ts" x="${tx}" y="${yTop + 26}" text-anchor="middle">4</text><text class="ts" x="${tx}" y="${yTop + 54}" text-anchor="middle">4</text>`;
    for (let b = 1; b <= ph.bars; b++) {
      const bx = b === ph.bars ? width - 6 : xOf(b * 4) - 22;
      s += `<line class="sl bar" x1="${bx}" x2="${bx}" y1="${yTop}" y2="${yBot}"/>`;
      if (b === ph.bars && opts.endBar !== false) s += `<line class="sl bar thick" x1="${bx - 5}" x2="${bx - 5}" y1="${yTop}" y2="${yBot}"/>`;
    }
    // notes
    const notes = ph.notes;
    const stemUp = d => d < 34;   // below the middle line (B4) -> stem up
    const pairs = {};             // eighth pairs on the same beat get a beam
    for (let i = 0; i < notes.length - 1; i++) {
      if (notes[i].dur === 0.5 && notes[i + 1].dur === 0.5 && Math.abs(notes[i].beat % 1) < 1e-9 && Math.floor(notes[i].beat) === Math.floor(notes[i + 1].beat)) { pairs[i] = i + 1; pairs[i + 1] = -1; }
    }
    notes.forEach((nt, i) => {
      const x = xOf(nt.beat), y = sy(nt.d);
      let g = `<g class="note" id="nt${(opts.idBase || 0) + i}">`;
      g += `<circle class="halo" cx="${x}" cy="${y}" r="17"/>`;
      // ledger lines
      for (let ld = 28; ld >= nt.d; ld -= 2) { const ly = sy(ld); g += `<line class="ledger" x1="${x - 13}" x2="${x + 13}" y1="${ly}" y2="${ly}"/>`; }
      for (let ld = 40; ld <= nt.d; ld += 2) { const ly = sy(ld); g += `<line class="ledger" x1="${x - 13}" x2="${x + 13}" y1="${ly}" y2="${ly}"/>`; }
      if (nt.sign) g += accPath(nt.sign, x - 21, y);
      const hollow = nt.dur >= 2;
      g += `<ellipse class="head${hollow ? ' hollow' : ''}" cx="${x}" cy="${y}" rx="8.2" ry="6" transform="rotate(-20 ${x} ${y})"/>`;
      if (nt.dur < 4) {
        let up = stemUp(nt.d);
        if (pairs[i] !== undefined) { const j = pairs[i] > 0 ? i : i - 1; up = (notes[j].d + notes[j + 1].d) / 2 < 34; }
        const sx = up ? x + 7.6 : x - 7.6;
        let y2 = up ? y - 44 : y + 44;
        if (pairs[i] !== undefined) {
          const j = pairs[i] > 0 ? i : i - 1, a = notes[j], b = notes[j + 1];
          const ya = sy(a.d), yb = sy(b.d);
          const beamY = up ? Math.min(ya, yb) - 40 : Math.max(ya, yb) + 40;
          y2 = beamY;
          if (pairs[i] > 0) {
            const xa = xOf(a.beat) + (up ? 7.6 : -7.6), xb = xOf(b.beat) + (up ? 7.6 : -7.6);
            g += `<line class="beam" x1="${xa}" x2="${xb}" y1="${beamY}" y2="${beamY}"/>`;
          }
        }
        g += `<line class="stem" x1="${sx}" x2="${sx}" y1="${y}" y2="${y2}"/>`;
        if (nt.dur === 0.5 && pairs[i] === undefined) g += up ? `<path class="flag" d="M${sx} ${y2} c1 9 14 13 13 27"/>` : `<path class="flag" d="M${sx} ${y2} c1 -9 14 -13 13 -27"/>`;
      }
      if (opts.names) g += `<text class="nname" x="${x}" y="${yBot + 44}" text-anchor="middle">${stepName(nt.d, nt.alter)}</text>`;
      g += `<text class="mark" x="${x}" y="${yTop - 14}" text-anchor="middle"></text>`;
      g += '</g>';
      s += g;
    });
    s += `<line class="playhead" id="playhead${opts.row === undefined ? '' : opts.row}" x1="0" x2="0" y1="${yTop - 26}" y2="${yBot + 26}"/>`;
    const h = opts.names ? 170 : 150;
    return { svg: `<svg class="staff" viewBox="0 0 ${width} ${h}" preserveAspectRatio="xMidYMid meet">${s}</svg>`, inner: s, xOf, width, h };
  },
  /* a 2-bar spell on two lines (one bar each), for narrow portrait screens: bigger notes */
  render2(ph, opts) {
    opts = opts || {};
    let body = '', W = 0, H = 0, idBase = 0, xOf0 = null;
    for (let r = 0; r < ph.bars; r++) {
      const notes = ph.notes.filter(n => n.bar === r).map(n => Object.assign({}, n, { beat: n.beat - 4 * r, bar: 0 }));
      const part = Staff.render({ key: ph.key, notes, beats: 4, bars: 1 }, Object.assign({}, opts, { idBase, row: r, noTS: r > 0, endBar: r === ph.bars - 1 }));
      body += `<g transform="translate(0 ${H})">${part.inner}</g>`;
      idBase += notes.length; W = Math.max(W, part.width); H += part.h - 18; if (!xOf0) xOf0 = part.xOf;
    }
    const xOf = b => xOf0(b - 4 * Math.min(ph.bars - 1, Math.max(0, Math.floor(b / 4))));
    const head = pb => {
      for (let r = 0; r < ph.bars; r++) {
        const el = document.getElementById('playhead' + r); if (!el) continue;
        const on = pb >= -0.3 && Math.min(ph.bars - 1, Math.max(0, Math.floor(pb / 4))) === r;
        el.style.opacity = on ? 1 : 0; if (on) { const x = xOf0(pb - 4 * r); el.setAttribute('x1', x); el.setAttribute('x2', x); }
      }
    };
    return { svg: `<svg class="staff two" viewBox="0 0 ${W} ${H + 18}" preserveAspectRatio="xMidYMid meet">${body}</svg>`, xOf, head, width: W };
  },
  /* pick one line or two to fit the screen */
  fit(ph, opts) { return ph.bars === 2 && innerWidth < 560 && innerHeight > innerWidth ? Staff.render2(ph, opts) : Staff.render(ph, opts); },
  /* a single note on a small staff (practice screen) */
  single(midi) {
    if (midi === null || midi === undefined) return Staff.render({ key: 'C', notes: [], beats: 1, bars: 1 }).svg;
    const pc = ((midi % 12) + 12) % 12, oct = Math.floor(midi / 12) - 1;
    const map = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
    let [l, a] = map[pc]; let d = oct * 7 + l;
    while (d < 24) d += 7; while (d > 44) d -= 7;
    return Staff.render({ key: 'C', notes: [{ d, alter: a, dur: 4, beat: 0, bar: 0, sign: a ? '#' : '' }], beats: 2, bars: 1 }).svg;
  }
};
