/* ==== STAFF: draws phrases on treble, bass or grand staff (SVG) ====
   A "score" is a run of bars in one key: { key, clef: 'treble'|'bass'|'grand', bars, rh: [notes], lh: [notes] }
   notes: { d, alter, dur, beat (from the score's start), rest?, sign, ev (event id, for colouring), hand }
   Layout: rows of N bars (page), or one long strip (scroll). */
'use strict';
const SG = { G: 7, LINE: 14, BEAT: 66, BARPAD: 26, STAFF_H: 56, GAP: 72 };
const TREBLE_CLEF = 'M 15 68 C 9 74 13 82 21 80 C 29 78 27 68 26 58 L 31 6 C 32 -6 36 -14 40 -10 C 44 -5 38 6 30 14 C 20 24 8 32 10 44 C 12 56 30 56 34 46 C 37 38 28 32 22 38 C 17 43 22 50 28 48';
const BASS_CLEF = 'M 9 14 C 9 3 18 -1 25 1 C 37 4 39 20 31 31 C 25 39 15 45 4 51';
const SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34];   // treble: F5 C5 G5 D5 A4 E5 B4 (bass: 14 steps lower)
const FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31];
function accPath(sign, x, y) {
  if (sign === '#') return `<g class="accg" transform="translate(${x} ${y})"><path d="M-3 -13 V12 M3 -14 V11" stroke-width="1.8"/><path d="M-7 -2 L7 -6 M-7 6 L7 2" stroke-width="3.6"/></g>`;
  if (sign === 'b') return `<g class="accg" transform="translate(${x} ${y})"><path d="M-4 -18 V6" stroke-width="1.8"/><path d="M-4 6 C 7 0 8 -9 -4 -3" stroke-width="2.6" fill="none"/></g>`;
  return `<g class="accg" transform="translate(${x} ${y})"><path d="M-3.5 -13 V5 M3.5 -5 V13" stroke-width="1.8"/><path d="M-3.5 -2 L3.5 -4 M-3.5 5 L3.5 3" stroke-width="3.6"/></g>`;
}
function restPath(dur, x, yTop) {
  const y = yTop;
  if (dur >= 4) return `<rect class="rest" x="${x - 8}" y="${y + 14}" width="16" height="7"/>`;
  if (dur >= 2) return `<rect class="rest" x="${x - 8}" y="${y + 21}" width="16" height="7"/>`;
  if (dur >= 1) return `<path class="rest-q" d="M${x - 3} ${y + 10} L${x + 5} ${y + 20} L${x - 2} ${y + 28} L${x + 5} ${y + 38} C${x - 6} ${y + 34} ${x - 6} ${y + 44} ${x + 1} ${y + 46}"/>`;
  return `<g class="rest-e"><circle cx="${x - 3}" cy="${y + 22}" r="3.6"/><path d="M${x - 3} ${y + 22} C${x + 1} ${y + 25} ${x + 5} ${y + 22} ${x + 6} ${y + 19} L${x - 1} ${y + 40}"/></g>`;
}

const Staff = {
  /* top line of each staff: treble F5 (38), bass A3 (26) */
  top(clef) { return clef === 'bass' ? 26 : 38; },
  hdr(sc, opts) {
    // clef + key signature + time signature at the start of a row
    const k = KEYS[sc.key], nAcc = Math.abs(k.sig);
    return { w: 64 + nAcc * 13 + (opts.time !== false ? 34 : 6), nAcc };
  },
  /* one staff (5 lines) of one row */
  staffSvg(clef, y0, x0, x1, sc, headW, nAcc, opts) {
    let s = '';
    for (let i = 0; i < 5; i++) s += `<line class="sl" x1="${x0}" x2="${x1}" y1="${y0 + i * SG.LINE}" y2="${y0 + i * SG.LINE}"/>`;
    if (headW) {
      if (clef === 'bass') s += `<g transform="translate(${x0 + 8} ${y0})"><path class="clef bassclef" d="${BASS_CLEF}"/><circle class="clefdot" cx="10" cy="14" r="5"/><circle class="clefdot" cx="42" cy="7" r="2.6"/><circle class="clefdot" cx="42" cy="21" r="2.6"/></g>`;
      else s += `<g transform="translate(${x0 + 8} ${y0 - 6}) scale(1.05)"><path class="clef" d="${TREBLE_CLEF}"/></g>`;
      const k = KEYS[sc.key], shift = clef === 'bass' ? -14 : 0, top = Staff.top(clef);
      for (let i = 0; i < nAcc; i++) {
        const d = (k.sig > 0 ? SHARP_STEPS[i] : FLAT_STEPS[i]) + shift;
        s += accPath(k.sig > 0 ? '#' : 'b', x0 + 62 + i * 13, y0 + (top - d) * SG.G);
      }
      if (opts.time !== false) { const tx = x0 + 60 + nAcc * 13 + 14; s += `<text class="ts" x="${tx}" y="${y0 + 26}" text-anchor="middle">4</text><text class="ts" x="${tx}" y="${y0 + 54}" text-anchor="middle">4</text>`; }
    }
    return s;
  },
  /* the notes of one hand inside one row */
  notesSvg(notes, clef, y0, xOf, opts) {
    const top = Staff.top(clef), yOf = d => y0 + (top - d) * SG.G, mid = top - 4;
    const snd = notes;
    let s = '';
    // beams: two eighths inside one beat
    const pair = {};
    for (let i = 0; i < snd.length - 1; i++) {
      const a = snd[i], b = snd[i + 1];
      if (!a.rest && !b.rest && a.dur === 0.5 && b.dur === 0.5 && Math.abs(a.beat % 1) < 1e-6 && Math.floor(a.beat + 1e-6) === Math.floor(b.beat + 1e-6) && a.row === b.row) { pair[i] = i + 1; pair[i + 1] = -1; }
    }
    snd.forEach((nt, i) => {
      const x = xOf(nt.beat);
      if (nt.rest) { s += `<g class="restg">${restPath(nt.dur, x, y0)}</g>`; return; }
      const y = yOf(nt.d);
      let g = `<g class="note ev${nt.ev}"${opts.ids ? ` id="${opts.ids}${nt.hand}${i}"` : ''}>`;
      g += `<circle class="halo" cx="${x}" cy="${y}" r="16"/>`;
      for (let ld = top - 10; ld >= nt.d; ld -= 2) { const ly = yOf(ld); g += `<line class="ledger" x1="${x - 13}" x2="${x + 13}" y1="${ly}" y2="${ly}"/>`; }
      for (let ld = top + 2; ld <= nt.d; ld += 2) { const ly = yOf(ld); g += `<line class="ledger" x1="${x - 13}" x2="${x + 13}" y1="${ly}" y2="${ly}"/>`; }
      if (nt.sign) g += accPath(nt.sign, x - 18, y);
      const hollow = nt.dur >= 2;
      g += `<ellipse class="head${hollow ? ' hollow' : ''}" cx="${x}" cy="${y}" rx="8.2" ry="6" transform="rotate(-20 ${x} ${y})"/>`;
      const dotted = Math.abs(nt.dur - 1.5) < 1e-6 || Math.abs(nt.dur - 3) < 1e-6 || Math.abs(nt.dur - 0.75) < 1e-6;
      if (dotted) { const onLine = (top - nt.d) % 2 === 0; g += `<circle class="dot" cx="${x + 14}" cy="${onLine ? y - 5 : y}" r="2.6"/>`; }
      if (nt.dur < 4) {
        let up = nt.d < mid;
        if (opts.stem) up = opts.stem === 'up';
        if (pair[i] !== undefined) { const j = pair[i] > 0 ? i : i - 1; up = (snd[j].d + snd[j + 1].d) / 2 < mid; }
        const sx = up ? x + 7.6 : x - 7.6;
        let y2 = up ? y - 44 : y + 44;
        if (pair[i] !== undefined) {
          const j = pair[i] > 0 ? i : i - 1, a = snd[j], b = snd[j + 1], ya = yOf(a.d), yb = yOf(b.d);
          const beamY = up ? Math.min(ya, yb) - 40 : Math.max(ya, yb) + 40;
          y2 = beamY;
          if (pair[i] > 0) { const xa = xOf(a.beat) + (up ? 7.6 : -7.6), xb = xOf(b.beat) + (up ? 7.6 : -7.6); g += `<line class="beam" x1="${xa}" x2="${xb}" y1="${beamY}" y2="${beamY}"/>`; }
        }
        // a stem reaches at least the middle line
        if (pair[i] === undefined && Math.abs(nt.d - mid) > 6) y2 = up ? Math.min(y2, yOf(mid)) : Math.max(y2, yOf(mid));
        g += `<line class="stem" x1="${sx}" x2="${sx}" y1="${y}" y2="${y2}"/>`;
        if (nt.dur <= 0.5 && pair[i] === undefined) g += up ? `<path class="flag" d="M${sx} ${y2} c1 9 14 13 13 27"/>` : `<path class="flag" d="M${sx} ${y2} c1 -9 14 -13 13 -27"/>`;
      }
      if (opts.names) g += `<text class="nname" x="${x}" y="${opts.nameY}" text-anchor="middle">${stepName(nt.d, nt.alter)}</text>`;
      g += '</g>';
      s += g;
    });
    return s;
  },
  /* page layout: rows of `perRow` bars. Returns { svg, w, h, at(beat) -> {x, row, y0, y1} } */
  render(sc, opts) {
    opts = opts || {};
    const per = opts.perRow || sc.bars, BEAT = opts.beat || SG.BEAT, grand = sc.clef === 'grand';
    const hd = Staff.hdr(sc, opts), barW = 4 * BEAT + SG.BARPAD;
    const rows = Math.ceil(sc.bars / per);
    const rowStaffH = grand ? SG.STAFF_H * 2 + SG.GAP : SG.STAFF_H;
    const padTop = 46, padBot = opts.names ? 52 : 40, rowH = padTop + rowStaffH + padBot;
    const w = hd.w + per * barW + 10, h = rows * rowH + 6;
    let s = '';
    const rowOf = beat => Math.min(rows - 1, Math.floor(beat / (4 * per) + 1e-9));
    const xOf = beat => { const r = rowOf(beat), b = beat - r * 4 * per; return hd.w + Math.floor(b / 4 + 1e-9) * barW + 16 + (b % 4) * BEAT; };
    for (let r = 0; r < rows; r++) {
      const y0 = r * rowH + padTop, nb = Math.min(per, sc.bars - r * per), x1 = hd.w + nb * barW;
      const y0b = y0 + SG.STAFF_H + SG.GAP;
      s += Staff.staffSvg(grand ? 'treble' : sc.clef, y0, 4, x1, sc, hd.w, hd.nAcc, { time: r === 0 && opts.time !== false });
      if (grand) {
        s += Staff.staffSvg('bass', y0b, 4, x1, sc, hd.w, hd.nAcc, { time: r === 0 && opts.time !== false });
        s += `<line class="sl" x1="4" x2="4" y1="${y0}" y2="${y0b + SG.STAFF_H}"/>`;
      } else s += `<line class="sl" x1="4" x2="4" y1="${y0}" y2="${y0 + SG.STAFF_H}"/>`;
      const yEnd = grand ? y0b + SG.STAFF_H : y0 + SG.STAFF_H;
      for (let b = 1; b <= nb; b++) {
        const bx = hd.w + b * barW, last = r * per + b === sc.bars;
        s += `<line class="sl bar" x1="${bx}" x2="${bx}" y1="${y0}" y2="${yEnd}"/>`;
        if (last && opts.endBar !== false) s += `<line class="sl bar thick" x1="${bx + 4}" x2="${bx + 4}" y1="${y0}" y2="${yEnd}"/>`;
      }
      if (r === 0 && sc.swing) s += `<text class="swing" x="${hd.w}" y="${y0 - 22}">Swing</text>`;
      const inRow = n => rowOf(n.beat) === r;
      const nameY = (grand ? y0b : y0) + SG.STAFF_H + 40;
      const rh = (sc.rh || []).filter(inRow).map(n => Object.assign({ row: r }, n)), lh = (sc.lh || []).filter(inRow).map(n => Object.assign({ row: r }, n));
      if (sc.clef === 'bass') s += Staff.notesSvg(lh, 'bass', y0, xOf, { names: opts.names, nameY });
      else {
        s += Staff.notesSvg(rh, 'treble', y0, xOf, { names: opts.names && !grand, nameY: y0 + SG.STAFF_H + 40 });
        if (grand) s += Staff.notesSvg(lh, 'bass', y0b, xOf, { names: opts.names, nameY });
      }
      s += `<line class="playhead" data-row="${r}" x1="0" x2="0" y1="${y0 - 26}" y2="${yEnd + 22}"/>`;
    }
    const svg = `<svg class="staff${grand ? ' grand' : ''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
    return { svg, w, h, rows, xOf, rowOf };
  },
  /* move the playhead of a rendered page (beat from the score's start) */
  head(root, r, beat) {
    const heads = root.querySelectorAll('.playhead');
    const row = beat < -0.3 ? -1 : r.rowOf(Math.max(0, beat));
    heads.forEach(el => {
      const on = +el.dataset.row === row && beat <= r.endBeat + 0.2;
      el.style.opacity = on ? 1 : 0;
      if (on) { const x = r.xOf(Math.max(0, beat)); el.setAttribute('x1', x); el.setAttribute('x2', x); }
    });
  },
  /* scroll layout: one long strip, the header (clef + key) drawn separately on the left */
  strip(sc, opts) {
    opts = opts || {};
    const BEAT = opts.beat || SG.BEAT, grand = sc.clef === 'grand', barW = 4 * BEAT + SG.BARPAD;
    const padTop = 46, rowStaffH = grand ? SG.STAFF_H * 2 + SG.GAP : SG.STAFF_H, h = padTop + rowStaffH + (opts.names ? 52 : 40);
    const w = sc.bars * barW + 20;
    const xOf = beat => Math.floor(beat / 4 + 1e-9) * barW + 16 + (beat % 4) * BEAT;
    const y0 = padTop, y0b = y0 + SG.STAFF_H + SG.GAP, yEnd = grand ? y0b + SG.STAFF_H : y0 + SG.STAFF_H;
    let s = Staff.staffSvg(grand ? 'treble' : sc.clef, y0, 0, w, sc, 0, 0, {});
    if (grand) s += Staff.staffSvg('bass', y0b, 0, w, sc, 0, 0, {});
    for (let b = 1; b <= sc.bars; b++) s += `<line class="sl bar" x1="${b * barW}" x2="${b * barW}" y1="${y0}" y2="${yEnd}"/>`;
    (opts.labels || []).forEach(l => { s += `<text class="strip-label" x="${xOf(l.beat)}" y="${y0 - 22}">${l.text}</text>`; });
    const nameY = (grand ? y0b : y0) + SG.STAFF_H + 40;
    if (sc.clef === 'bass') s += Staff.notesSvg(sc.lh || [], 'bass', y0, xOf, { names: opts.names, nameY });
    else {
      s += Staff.notesSvg(sc.rh || [], 'treble', y0, xOf, { names: opts.names && !grand, nameY });
      if (grand) s += Staff.notesSvg(sc.lh || [], 'bass', y0b, xOf, { names: opts.names, nameY });
    }
    // the fixed header (clef + key signature) for the left edge
    const hd = Staff.hdr(sc, { time: false });
    let hs = Staff.staffSvg(grand ? 'treble' : sc.clef, y0, 4, hd.w, sc, hd.w, hd.nAcc, { time: false });
    if (grand) hs += Staff.staffSvg('bass', y0b, 4, hd.w, sc, hd.w, hd.nAcc, { time: false });
    return { body: s, w, h, xOf, headSvg: `<svg class="staff strip-head" viewBox="0 0 ${hd.w} ${h}" preserveAspectRatio="xMinYMid meet">${hs}</svg>`, headW: hd.w, yTop: y0 - 26, yBot: yEnd + 22, barW };
  },
  /* a single note on a small staff (practice screen) */
  single(midi) {
    if (midi === null || midi === undefined) return Staff.render({ key: 'C', clef: 'treble', bars: 1, rh: [] }, { time: false, endBar: false }).svg;
    const pc = mod(midi, 12), oct = Math.floor(midi / 12) - 1;
    const map = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
    const [l, a] = map[pc]; const d = oct * 7 + l, clef = d < 26 ? 'bass' : 'treble';
    const n = { d, alter: a, dur: 4, beat: 0, sign: a ? '#' : '', ev: 'x', hand: 'R' };
    return Staff.render(clef === 'bass' ? { key: 'C', clef, bars: 1, lh: [n], rh: [] } : { key: 'C', clef, bars: 1, rh: [n] }, { time: false, endBar: false }).svg;
  }
};
