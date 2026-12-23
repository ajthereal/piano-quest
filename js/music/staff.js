/* ==== STAFF: draws phrases on treble, bass or grand staff (SVG) ====
   A "score" is a run of bars in one key: { key, clef: 'treble'|'bass'|'grand', bars, meter (4 or 3), swing, rh: [notes], lh: [notes] }
   notes: { d, alter, midi, dur, beat (from the score's start), rest?, whole?, sign, ev (event id, for colouring), hand }
   Marks, only drawn and never judged: slurs [{ hand: 'R'|'L', from, to }] (places in rh or lh), dyn [{ beat, mark: 'p'|'mp'|'mf'|'f' }],
   hair [{ from: beat, to: beat, type: 'cresc'|'dim' }], tempo: a word over the first bar
   Layout: rows of N bars (page), or one long strip (scroll). Every staff is drawn with its top line at y = 0. */
'use strict';
const SG = { G: 7, LINE: 14, BEAT: 66, STAFF_H: 56, GAP: 56, STEM: 49 };
const SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34];   // treble: F5 C5 G5 D5 A4 E5 B4 (bass: 14 steps lower)
const FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31];
const near = (a, b) => Math.abs(a - b) < 1e-6;
function accPath(sign, x, y) {
  const k = sign === '#' ? 'sharp' : sign === 'b' ? 'flat' : 'natural';
  return glyph(k, x - GLYPH[k].w / 2, y, 'accg');
}
function restPath(dur, x) {
  const k = dur >= 3 ? 'restW' : dur >= 2 ? 'restH' : dur >= 1 ? 'restQ' : dur >= 0.5 ? 'restE' : 'rest16';
  return glyph(k, x - GLYPH[k].w / 2, dur >= 3 ? SG.LINE : SG.LINE * 2, 'rest');
}
const isDotted = d => near(d, 0.75) || near(d, 1.5) || near(d, 3);
const flagged = d => d < 1 - 1e-6;
const round = v => Math.round(v * 10) / 10;

const Staff = {
  /* top line of each staff: treble F5 (38), bass A3 (26) */
  top(clef) { return clef === 'bass' ? 26 : 38; },
  meterOf(sc) {
    if (sc.meter) return sc.meter;
    let end = 0; (sc.rh || []).concat(sc.lh || []).forEach(n => { end = Math.max(end, n.beat + n.dur); });
    return sc.bars && near(end / sc.bars, 3) ? 3 : 4;
  },
  /* how a note is written: cut and tied where it would hide the middle of the bar. Drawing only */
  split(note, meter) {
    meter = meter || 4;
    const pos = note.beat % meter, end = pos + note.dur, off = !near(pos % 1, 0);
    let cut = null;
    if (pos < 2 - 1e-6 && end > 2 + 1e-6) {
      if (meter === 4) cut = !(near(pos, 0) || near(pos, 1) && (near(note.dur, 2) || near(note.dur, 3)));
      else cut = off && note.dur >= 1.5 - 1e-6;
    }
    const parts = cut ? [2 - pos, end - 2] : [note.dur];
    const out = []; let at = note.beat;
    parts.forEach(p => {
      while (p > 1e-6) {
        const d = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25].find(x => x <= p + 1e-6) || p;
        out.push(Object.assign({}, note, { beat: at, dur: d })); at += d; p -= d;
      }
    });
    out.forEach((o, i) => { o.tied = i < out.length - 1; o.cont = i > 0; if (i) o.sign = ''; });
    return out;
  },
  hdr(sc, opts) {
    // clef + key signature + time signature at the start of a row
    const k = KEYS[sc.key], nAcc = Math.abs(k.sig);
    return { w: 58 + nAcc * 13 + (opts.time !== false ? 38 : 4), nAcc };
  },
  /* one staff (5 lines) with its clef and signatures */
  staffSvg(clef, x0, x1, sc, header, time, meter) {
    let s = '';
    for (let i = 0; i < 5; i++) s += `<line class="sl" x1="${x0}" x2="${x1}" y1="${i * SG.LINE}" y2="${i * SG.LINE}"/>`;
    if (header) {
      s += clef === 'bass' ? glyph('bass', x0 + 8, SG.LINE, 'clef') : glyph('treble', x0 + 8, SG.LINE * 3, 'clef');
      const k = KEYS[sc.key], shift = clef === 'bass' ? -14 : 0, top = Staff.top(clef), nAcc = Math.abs(k.sig);
      for (let i = 0; i < nAcc; i++) s += accPath(k.sig > 0 ? '#' : 'b', x0 + 58 + i * 13, (top - (k.sig > 0 ? SHARP_STEPS[i] : FLAT_STEPS[i]) - shift) * SG.G);
      if (time) {
        const cx = x0 + 58 + nAcc * 13 + 12, g = meter === 3 ? 'three' : 'four';
        s += glyph(g, cx - GLYPH[g].w / 2, SG.LINE, 'ts') + glyph('four', cx - GLYPH.four.w / 2, SG.LINE * 3, 'ts');
      }
    }
    return s;
  },
  /* the written pieces of one hand */
  pieces(notes, meter) {
    const out = [];
    (notes || []).forEach((n, i) => {
      const bar = Math.floor(n.beat / meter + 1e-6);
      if (n.rest) out.push(Object.assign({}, n, { bar, i, whole: n.whole || near(n.dur, meter) && near(n.beat % meter, 0) }));
      else Staff.split(n, meter).forEach(p => out.push(Object.assign(p, { bar, i })));
    });
    return out.sort((a, b) => a.beat - b.beat);
  },
  /* horizontal places: a column for every moment something starts. Longer notes get more room, not fully in proportion */
  columns(all, bars, meter, BEAT) {
    const out = [];
    for (let b = 0; b < bars; b++) {
      const mine = all.filter(p => p.bar === b && !(p.rest && p.whole)), start = b * meter;
      const ts = [...new Set([start].concat(mine.map(p => Math.round(p.beat * 1000) / 1000)))].sort((a, c) => a - c);
      const need = t => mine.filter(p => near(p.beat, t));
      const acc = t => need(t).some(p => !p.rest && p.sign) ? 16 : 0;
      const xs = [17 + acc(ts[0])];
      for (let i = 0; i < ts.length; i++) {
        const next = i + 1 < ts.length ? ts[i + 1] : start + meter, dt = next - ts[i], here = need(ts[i]);
        const min = 23 + (here.some(p => isDotted(p.dur)) ? 9 : 0) + (here.some(p => !p.rest && flagged(p.dur)) ? 4 : 0);
        xs.push(xs[i] + Math.max(min, BEAT * Math.pow(dt, 0.7)) + (i + 1 < ts.length ? acc(next) : 0));
      }
      let w = xs[xs.length - 1];
      const least = meter * BEAT * 0.85;
      if (w < least) { const k = (least - xs[0]) / (w - xs[0]); for (let i = 1; i < xs.length; i++) xs[i] = xs[0] + (xs[i] - xs[0]) * k; w = least; }
      out.push({ ts: ts.concat([start + meter]), xs, w });
    }
    return out;
  },
  /* piecewise linear between the columns of a bar */
  place(cols, lefts, meter, beat) {
    const b = Math.max(0, Math.min(cols.length - 1, Math.floor(beat / meter + 1e-6))), c = cols[b];
    let i = 0; while (i < c.ts.length - 2 && beat >= c.ts[i + 1] - 1e-6) i++;
    return lefts[b] + c.xs[i] + (beat - c.ts[i]) / (c.ts[i + 1] - c.ts[i]) * (c.xs[i + 1] - c.xs[i]);
  },
  /* which notes share a beam */
  beams(ps, meter) {
    const groups = [], ok = p => p && !p.rest && flagged(p.dur), joins = (a, b) => ok(a) && ok(b) && a.bar === b.bar && near(a.beat + a.dur, b.beat);
    let g = [];
    const flush = () => { if (g.length) groups.push(g); g = []; };
    ps.forEach(p => {
      if (!ok(p)) return flush();
      if (g.length) {
        const a = g[g.length - 1], same = Math.floor(a.beat + 1e-6) === Math.floor(p.beat + 1e-6);
        // plain eighths share one beam across half a bar (4/4) or the whole bar (3/4)
        const span = meter === 3 ? 3 : 2, run = g.concat(p).every(x => near(x.dur, 0.5)) && Math.floor((g[0].beat % meter) / span + 1e-6) === Math.floor((p.beat % meter) / span + 1e-6)
          && near(g[0].beat % 1, 0) && (meter === 4 ? fourEighths(ps, g[0].beat) : sixEighths(ps, g[0].beat));
        if (!joins(a, p) || !(same || run)) flush();
      }
      g.push(p);
    });
    flush();
    return groups;
    function eighthsFrom(list, t, n) { for (let i = 0; i < n; i++) if (!list.some(x => !x.rest && near(x.beat, t + i / 2) && near(x.dur, 0.5))) return false; return true; }
    function fourEighths(list, t) { return near(t % 2, 0) && eighthsFrom(list, t, 4); }
    function sixEighths(list, t) { return near(t % 3, 0) && eighthsFrom(list, t, 6); }
  },
  /* draw one hand on its staff (y = 0 at the top line). Returns { svg, min, max } */
  draw(ps, clef, xOf, meter, cols, lefts, opts) {
    const top = Staff.top(clef), yOf = d => (top - d) * SG.G, mid = top - 4;
    let s = '', min = clef === 'bass' ? -6 : -21, max = clef === 'bass' ? 62 : 80, low = SG.STAFF_H;   // low: the lowest ink there really is
    const span = (a, b) => { if (a < min) min = a; if (b > max) max = b; if (b > low) low = b; };
    const info = new Map();
    const groups = Staff.beams(ps, meter), inGroup = new Map();
    groups.forEach(g => g.forEach(p => inGroup.set(p, g)));
    const upFor = list => { const far = list.reduce((a, p) => Math.abs(p.d - mid) > Math.abs(a.d - mid) ? p : a); return far.d < mid; };
    ps.forEach(p => {
      if (p.rest) return;
      const g = inGroup.get(p);
      const x = xOf(p.beat), y = yOf(p.d), up = opts.stem ? opts.stem === 'up' : upFor(g && g.length > 1 ? g : [p]);
      let end = up ? y - SG.STEM : y + SG.STEM;
      if (Math.abs(p.d - mid) > 7) end = up ? Math.min(end, yOf(mid)) : Math.max(end, yOf(mid));
      info.set(p, { x, y, up, end, sx: up ? x + 7.6 : x - 7.6 });
    });
    // beam lines: they slope gently with the notes, and every stem stays long enough
    let beams = '';
    groups.filter(g => g.length > 1).forEach(g => {
      const a = info.get(g[0]), b = info.get(g[g.length - 1]), up = a.up, dir = up ? -1 : 1;
      const slope = Math.max(-9, Math.min(9, (b.y - a.y) * 0.5)) / Math.max(1, b.sx - a.sx);
      const line = x => slope * (x - a.sx);
      const tips = g.map(p => { const i = info.get(p); return i.y + dir * 42 - line(i.sx); });
      let base = up ? Math.min(...tips) : Math.max(...tips);
      base = up ? Math.min(base, yOf(mid) - Math.max(0, line(b.sx))) : Math.max(base, yOf(mid) - Math.min(0, line(b.sx)));
      const bar = g[0].bar, seg = (x1, x2, level) => {
        const off = -dir * level * 9.5, y1 = base + line(x1) + off, y2 = base + line(x2) + off;
        beams += `<path class="beam g-bar" data-bar="${bar}" d="M${round(x1)} ${round(y1 - 3)}L${round(x2)} ${round(y2 - 3)}L${round(x2)} ${round(y2 + 3)}L${round(x1)} ${round(y1 + 3)}Z"/>`;
      };
      g.forEach(p => { const i = info.get(p); i.end = base + line(i.sx); i.beamed = true; });
      seg(a.sx - 1, b.sx + 1, 0);
      g.forEach((p, k) => {
        if (p.dur > 0.25 + 1e-6) return;
        const i = info.get(p), next = g[k + 1], prev = g[k - 1];
        if (next && next.dur <= 0.25 + 1e-6 && Math.floor(next.beat) === Math.floor(p.beat)) seg(i.sx - 1, info.get(next).sx + 1, 1);
        else if (!(prev && prev.dur <= 0.25 + 1e-6 && Math.floor(prev.beat) === Math.floor(p.beat))) {
          if (prev) seg(i.sx - 10, i.sx + 1, 1); else seg(i.sx - 1, i.sx + 10, 1);
        }
      });
    });
    const slurs = Staff.slurs(ps, info, opts);
    slurs.forEach(u => { s += u.svg; span(u.min, u.max); });
    let first = true;
    ps.forEach(p => {
      if (p.rest) {
        const c = cols[p.bar], x = p.whole ? lefts[p.bar] + c.w / 2 : xOf(p.beat);
        s += `<g class="restg g-bar" data-bar="${p.bar}">${restPath(p.whole ? 4 : p.dur, x)}${isDotted(p.dur) && !p.whole ? `<circle class="dot" cx="${x + 13}" cy="21" r="2.6"/>` : ''}</g>`;
        return;
      }
      const { x, y, up, end, sx, beamed } = info.get(p), hollow = p.dur >= 2;
      let g = `<g class="note ev${p.ev} g-bar" data-bar="${p.bar}" data-x="${round(x)}" data-d="${p.d}" data-midi="${p.midi}" data-top="${top}"${opts.ids ? ` id="${opts.ids}${p.hand}${p.i}"` : ''}>`;
      g += `<circle class="halo" cx="${x}" cy="${y}" r="13"/>`;
      const lw = p.dur >= 4 ? 17.5 : 13;   // the short lines reach a little past the note head, and a whole note is wide
      for (let ld = top - 10; ld >= p.d; ld -= 2) g += `<line class="ledger" x1="${x - lw}" x2="${x + lw}" y1="${yOf(ld)}" y2="${yOf(ld)}"/>`;
      for (let ld = top + 2; ld <= p.d; ld += 2) g += `<line class="ledger" x1="${x - lw}" x2="${x + lw}" y1="${yOf(ld)}" y2="${yOf(ld)}"/>`;
      if (p.sign) g += accPath(p.sign, x - 18, y);
      const hk = p.dur >= 4 ? 'headW' : hollow ? 'headH' : 'headB'; g += glyph(hk, x - GLYPH[hk].w / 2, y, 'head');
      if (isDotted(p.dur)) g += `<circle class="dot" cx="${x + 14}" cy="${(top - p.d) % 2 === 0 ? y - 6 : y}" r="2.6"/>`;
      span(y - (p.sign ? 21 : 9), y + (p.sign ? 16 : 9));
      if (p.dur < 4) {
        g += `<line class="stem" x1="${sx}" x2="${sx}" y1="${up ? y - 2 : y + 2}" y2="${round(end)}"/>`;
        span(end - 3, end + 3);
        if (flagged(p.dur) && !beamed) g += glyph((up ? 'flagUp' : 'flagDown').replace('flag', p.dur <= 0.25 ? 'flag16' : 'flag'), sx - 1, end);
      }
      if (!p.cont) {   // the small marks that say how it went
        let my = p.dur < 4 && up ? y + 17 : y - 17;
        // a slur runs where this mark would go: the mark moves to the other end of the note
        if (slurs.some(u => u.has.has(p) && u.above === (my < y))) my = my < y ? (p.dur < 4 && !up ? end + 10 : y + 17) : (p.dur < 4 && up ? end - 10 : y - 17);
        g += `<path class="mk ok" d="M${x - 6} ${my}l4 4.5l8 -9"/><path class="mk no" d="M${x - 4.5} ${my - 4.5}l9 9m0 -9l-9 9"/><path class="mk hm" d="M${x - 5} ${my}h10"/>`;
        span(my - 7, my + 7);
        if (first && opts.finger) {
          const f = typeof opts.finger === 'function' ? opts.finger(p) : opts.finger;
          if (f) {   // right over the first note (or over its stem), never far from it
            const over = slurs.filter(u => u.above && u.has.has(p)).map(u => u.min - 2);
            // and over the right-or-wrong mark when that sits above the note
            const fy = Math.min(y - (p.sign ? 22 : 11), p.dur < 4 && up ? end - 6 : y - 11, -5, my < y ? my - 9 : 0, ...over);
            g += `<text class="finger" x="${x}" y="${round(fy)}" text-anchor="middle">${f}</text>`;
            span(fy - 17, fy); first = false;
          }
        }
      }
      s += g + '</g>';
    });
    // ties: a flat curve on the side away from the stem
    ps.forEach((p, k) => {
      if (!p.tied) return;
      const q = ps[k + 1], a = info.get(p), b = q && info.get(q);
      if (!b) return;
      const dir = a.up ? 1 : -1, y = a.y + dir * 9, x1 = a.x + 5, x2 = b.x - 5, cx = (x1 + x2) / 2;
      s += `<path class="tie g-bar" data-bar="${p.bar}" d="M${x1} ${y}Q${cx} ${y + dir * 13} ${x2} ${y}Q${cx} ${y + dir * 8} ${x1} ${y}Z"/>`;
      span(y - 10, y + 10);
    });
    return { svg: beams + s, min, max, low, info };
  },
  /* slurs: a filled curve, thick in the middle. Above the notes when most stems go down, else below.
     It is bent until it clears heads, stems, beams, accidentals and dots. A slur cut by a new row runs to the edge */
  slurs(ps, info, opts) {
    const out = [];
    (opts.slurs || []).forEach(u => {
      const mine = ps.filter(p => !p.rest && p.hand === u.hand && p.i >= u.from && p.i <= u.to);
      if (!mine.length) return;
      const a = mine[0], z = mine[mine.length - 1], head = a.i === u.from && !a.cont, tail = z.i === u.to && !z.tied;
      const above = mine.filter(p => !info.get(p).up).length * 2 > mine.length, dir = above ? -1 : 1;
      // an end sits beyond the note head, or beyond the stem tip when the stem is on the slur's side
      const end = (p, side) => { const i = info.get(p), stem = p.dur < 4 && i.up === above; return stem ? [i.sx + side * 2, i.end + dir * 7] : [i.x + side * 3, i.y + dir * 12]; };
      let p0 = head ? end(a, 1) : null, p1 = tail ? end(z, -1) : null;
      if (!p0) p0 = [opts.row[0], (p1 || end(a, 1))[1]];
      if (!p1) p1 = [opts.row[1], head ? p0[1] : end(z, -1)[1]];
      const dots = [];   // what the curve has to pass: [x, y]
      mine.forEach(p => {
        const i = info.get(p), isEnd = head && p === a || tail && p === z;
        if (p.dur < 4 && i.up === above) dots.push([i.sx, i.end + dir * 3]);
        if (isEnd) return;
        [-8, 0, 8].forEach(dx => dots.push([i.x + dx, i.y + dir * (Math.abs(dx) ? 5 : 8)]));
        if (p.sign) dots.push([i.x - 18, i.y + dir * (above ? 22 : 17)]);
      });
      const w = p1[0] - p0[0], at = (t, h, lift) => {
        const m = 1 - t, c = [p0, [p0[0] + w * 0.2, p0[1] + (p1[1] - p0[1]) * 0.2 + dir * h], [p1[0] - w * 0.2, p1[1] - (p1[1] - p0[1]) * 0.2 + dir * h], p1];
        const k = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
        return [c.reduce((s, q, n) => s + q[0] * k[n], 0), c.reduce((s, q, n) => s + q[1] * k[n], 0) + dir * lift];
      };
      const clear = (h, lift) => {
        const line = Array.from({ length: 61 }, (_, n) => at(n / 60, h, lift));
        return dots.every(([x, y]) => { const q = line.reduce((b, c) => Math.abs(c[0] - x) < Math.abs(b[0] - x) ? c : b); return dir * (q[1] - y) >= 3; });
      };
      let h = Math.max(9, Math.min(18, w * 0.08)), lift = 0;
      while (!clear(h, lift) && lift < 60) { if (h < 28) h += 3; else lift += 3; }
      p0 = [p0[0], p0[1] + dir * lift]; p1 = [p1[0], p1[1] + dir * lift];
      const cy = (f, more) => round(p0[1] + (p1[1] - p0[1]) * f + dir * (h + more)), c1 = round(p0[0] + w * 0.2), c2 = round(p1[0] - w * 0.2);
      const d = `M${round(p0[0])} ${round(p0[1])}C${c1} ${cy(0.2, 2.4)} ${c2} ${cy(0.8, 2.4)} ${round(p1[0])} ${round(p1[1])}C${c2} ${cy(0.8, -2)} ${c1} ${cy(0.2, -2)} ${round(p0[0])} ${round(p0[1])}Z`;
      const peak = at(0.5, h + 3, 0)[1];
      out.push({ above, has: new Set(mine), min: Math.min(p0[1], p1[1], peak) - 2, max: Math.max(p0[1], p1[1], peak) + 2, svg: `<path class="slur g-bar" data-bar="${z.bar}" d="${d}"/>` });
    });
    return out;
  },
  /* dynamics and hairpins of one row, on one straight line under the staff (between the staves of a grand staff) */
  dynamics(sc, part, xOf, meter, b0, b1) {
    const from = b0 * meter, to = b1 * meter, here = t => t >= from - 1e-6 && t < to - 1e-6;
    const dyn = (sc.dyn || []).filter(d => here(d.beat)), hair = (sc.hair || []).filter(h => h.from < to - 1e-6 && h.to > from + 1e-6);
    if (!dyn.length && !hair.length) return;
    const y = round(Math.max(SG.STAFF_H + 30, part.low + 28));
    const KEY = { p: 'dynP', m: 'dynM', f: 'dynF' }, width = m => [...m].reduce((a, c) => a + GLYPH[KEY[c]].w, 0);
    const markAt = t => (sc.dyn || []).find(d => near(d.beat, t));
    let s = '';
    dyn.forEach(d => {
      let x = xOf(d.beat) - width(d.mark) / 2;
      s += `<g class="dyn g-bar" data-bar="${Math.floor(d.beat / meter)}" data-mark="${d.mark}">`;
      [...d.mark].forEach(c => { s += glyph(KEY[c], round(x), y, 'dynamic'); x += GLYPH[KEY[c]].w; });
      s += '</g>';
    });
    hair.forEach(h => {
      const room = t => { const m = markAt(t); return m ? width(m.mark) / 2 + 9 : 0; };
      const x0 = h.from < from - 1e-6 ? xOf(from) - 6 : xOf(h.from) + room(h.from), x1 = h.to >= to - 1e-6 ? xOf(to - 0.001) - 8 : xOf(h.to) - room(h.to);
      if (x1 - x0 < 24) return;
      const mid = y - 7, a = h.type === 'dim' ? 6 : 0, b = 6 - a;
      s += `<path class="hair g-bar" data-bar="${Math.floor(Math.max(h.from, from) / meter)}" d="M${round(x0)} ${mid - a}L${round(x1)} ${mid - b}M${round(x0)} ${mid + a}L${round(x1)} ${mid + b}"/>`;
    });
    part.svg += s; part.max = Math.max(part.max, y + 12);
  },
  /* note names and the finger number, in one straight line under (or over) everything on the staff */
  words(ps, d, above, opts) {
    let s = '', min = d.min, max = d.max;
    const want = opts.names === 'auto' ? (typeof Reading !== 'undefined' ? Reading.names : null) : opts.names;
    const list = want ? ps.filter(p => !p.rest && !p.cont && (typeof want !== 'function' || want(p))) : [];
    if (list.length) {
      const y = above ? min - 6 : max + 19;
      list.forEach(p => { s += `<text class="nname g-bar" data-bar="${p.bar}" x="${d.info.get(p).x}" y="${y}" text-anchor="middle">${stepName(p.d, p.alter)}</text>`; });
      if (above) min = y - 17; else max = y + 6;
    }
    if (opts.count) {   // beat numbers under the notes (the first lesson)
      ps.filter(p => !p.rest && !p.cont).forEach(p => { s += `<text class="nname count g-bar" data-bar="${p.bar}" data-i="${p.i}" x="${d.info.get(p).x}" y="${max + 19}" text-anchor="middle">${opts.count(p)}</text>`; });
      max += 26;
    }
    return { svg: s, min, max };
  },
  /* both staves of one stretch of music, ready to stack */
  system(sc, rh, lh, xOf, meter, cols, lefts, opts) {
    const grand = sc.clef === 'grand';
    return (grand ? [['treble', rh], ['bass', lh]] : [[sc.clef, sc.clef === 'bass' ? lh : rh]]).map(([clef, ps], i) => {
      const d = Staff.draw(ps, clef, xOf, meter, cols, lefts, opts); d.clef = clef;
      const w = Staff.words(ps, d, grand && i === 0, opts);
      return { clef, svg: d.svg + w.svg, min: w.min, max: w.max, low: Math.max(d.low, w.max > d.max ? w.max : 0) };
    });
  },
  /* page layout: rows of `perRow` bars. opts: { perRow, beat, names: true|'auto'|note=>bool, finger, cover, time, endBar, ids, stem }
     Returns { svg, w, h, rows, xOf(beat), rowOf(beat), meter, cover } */
  render(sc, opts) {
    opts = opts || {};
    const meter = Staff.meterOf(sc), per = opts.perRow || sc.bars, BEAT = opts.beat || SG.BEAT, grand = sc.clef === 'grand';
    const hd = Staff.hdr(sc, opts), rows = Math.ceil(sc.bars / per);
    const rh = Staff.pieces(sc.rh, meter), lh = Staff.pieces(sc.lh, meter);
    const cols = Staff.columns(sc.clef === 'bass' ? lh : grand ? rh.concat(lh) : rh, sc.bars, meter, BEAT);
    // every row is as wide as the widest one
    const rowW = r => cols.slice(r * per, r * per + per).reduce((a, c) => a + c.w, 0);
    let full = 0; for (let r = 0; r < rows; r++) full = Math.max(full, rowW(r) * (per / Math.min(per, sc.bars - r * per)));
    const lefts = [];
    for (let r = 0; r < rows; r++) {
      const n = Math.min(per, sc.bars - r * per), k = full * (n / per) / rowW(r);
      let x = hd.w;
      for (let b = r * per; b < r * per + n; b++) { const c = cols[b]; c.xs = c.xs.map((v, i) => i ? c.xs[0] + (v - c.xs[0]) * k : v); c.w *= k; lefts[b] = x; x += c.w; }
    }
    const w = Math.round(hd.w + full + 8);
    const rowOf = beat => Math.min(rows - 1, Math.floor(beat / (meter * per) + 1e-9));
    const xOf = beat => Staff.place(cols, lefts, meter, beat);
    const systems = [];
    for (let r = 0; r < rows; r++) {
      const mine = p => p.bar >= r * per && p.bar < (r + 1) * per;
      const last = Math.min(sc.bars, (r + 1) * per), row = [lefts[r * per] - 4, lefts[last - 1] + cols[last - 1].w - 3];
      const st = Staff.system(sc, rh.filter(mine), lh.filter(mine), xOf, meter, cols, lefts, Object.assign({}, opts, { slurs: sc.slurs, row }));
      Staff.dynamics(sc, st[0], xOf, meter, r * per, last);
      systems.push(st);
    }
    let s = '', y = 0;
    systems.forEach((st, r) => {
      const nb = Math.min(per, sc.bars - r * per), x1 = lefts[r * per + nb - 1] + cols[r * per + nb - 1].w;
      const gap = grand ? Math.max(SG.GAP, st[0].max - SG.STAFF_H - st[1].min + 6) : 0;
      const yb = SG.STAFF_H + gap, yEnd = grand ? yb + SG.STAFF_H : SG.STAFF_H;
      let top = st[0].min - 4, bot = (grand ? yb + st[1].max : st[0].max) + 4;
      // the tempo word: a small screen shrinks the page, so it is written larger there to stay readable
      const size = typeof innerWidth === 'number' && Math.min(innerWidth, innerHeight) < 560 ? 38 : 27, wordY = Math.min(-28, st[0].min - 8);   // over the note names too
      if (r === 0 && (sc.swing || sc.tempo)) top = Math.min(top, round(wordY - (sc.tempo ? size : 16)));
      let g = '';
      for (let b = r * per; b < r * per + nb; b++) g += `<rect class="barbg" data-bar="${b}" x="${lefts[b] + 3}" y="-7" width="${cols[b].w - 6}" height="${yEnd + 14}" rx="6"/>`;
      st.forEach((part, i) => { g += `<g transform="translate(0 ${i ? yb : 0})">${Staff.staffSvg(part.clef, grand ? 14 : 4, x1, sc, true, r === 0 && opts.time !== false, meter)}</g>`; });
      const left = grand ? 14 : 4, xh = hd.w;
      g += `<line class="sl" x1="${left}" x2="${left}" y1="0" y2="${yEnd}"/>`;
      if (grand) g += `<path class="gl brace" transform="translate(2 ${yEnd}) scale(2.1 ${round(yEnd / 55.8)})" d="${GLYPH.brace.d}"/>`;
      for (let b = r * per; b < r * per + nb; b++) {
        const bx = lefts[b] + cols[b].w, last = b === sc.bars - 1;
        g += `<line class="sl bar" x1="${bx}" x2="${bx}" y1="0" y2="${yEnd}"/>`;
        if (last && opts.endBar !== false) g += `<line class="sl bar thick" x1="${bx + 5}" x2="${bx + 5}" y1="0" y2="${yEnd}"/>`;
      }
      if (r === 0 && sc.swing) g += `<text class="swing" x="${xh}" y="${round(wordY)}">Swing</text>`;
      if (r === 0 && sc.tempo) g += `<text class="swing tempo" style="font-size:${size}px" x="${left + 4}" y="${round(wordY)}">${sc.tempo}</text>`;
      st.forEach((part, i) => { g += `<g transform="translate(0 ${i ? yb : 0})">${part.svg}</g>`; });
      g += `<line class="playhead" data-row="${r}" x1="0" x2="0" y1="-12" y2="${yEnd + 12}"/>`;
      s += `<g transform="translate(0 ${round(y - top)})">${g}</g>`;
      y += bot - top + (grand && rows > 1 ? 12 : 0);   // two rows of two staves: the note names of each stay with their own
    });
    const h = Math.round(y - (grand && rows > 1 ? 12 : 0));
    const svg = `<svg class="staff${grand ? ' grand' : ''}" data-flats="${KEYS[sc.key].sig < 0 ? 1 : 0}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${s}</svg>`;
    return { svg, w, h, rows, xOf, rowOf, meter, cover: !!opts.cover };
  },
  /* move the playhead of a rendered page (beat from the score's start), light the bar being played, hide played bars */
  head(root, r, beat) {
    const meter = r.meter || 4, row = beat < -0.3 ? -1 : r.rowOf(Math.max(0, beat));
    root.querySelectorAll('.playhead').forEach(el => {
      const on = +el.dataset.row === row && beat <= r.endBeat + 0.2;
      el.style.opacity = on ? 1 : 0;
      if (on) { const x = r.xOf(Math.max(0, beat)); el.setAttribute('x1', x); el.setAttribute('x2', x); }
    });
    const bar = beat >= 0 && beat < r.endBeat ? Math.floor(beat / meter) : -1;
    root.querySelectorAll('.barbg').forEach(el => el.classList.toggle('now', +el.dataset.bar === bar));
    if (r.cover) Staff.cover(root, beat, meter);
  },
  /* look-ahead training: whole bars that have been played fade out */
  cover(root, beat, meter) {
    const bar = Math.floor(beat / (meter || 4) + 1e-6);
    root.querySelectorAll('.g-bar').forEach(el => el.classList.toggle('played', +el.dataset.bar < bar));
  },
  /* a pale note head where the player really played */
  ghost(root, evId, playedMidi) {
    const notes = [...root.querySelectorAll('.note.ev' + evId)];
    if (!notes.length || playedMidi === undefined || playedMidi === null) return;
    const el = notes.reduce((a, b) => Math.abs(b.dataset.midi - playedMidi) < Math.abs(a.dataset.midi - playedMidi) ? b : a);
    const box = el.parentNode; box.querySelectorAll(`.ghost[data-ev="${evId}"]`).forEach(g => g.remove());
    const top = +el.dataset.top, x0 = +el.dataset.x, pc = mod(playedMidi, 12), black = [1, 3, 6, 8, 10].indexOf(pc) >= 0;
    const flats = el.ownerSVGElement.dataset.flats === '1';
    const nat = playedMidi - (black ? (flats ? -1 : 1) : 0), d = (Math.floor(nat / 12) - 1) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][mod(nat, 12)];
    const dd = Math.max(top - 14, Math.min(top + 6, d)), y = (top - dd) * SG.G, x = Math.abs(dd - el.dataset.d) < 2 ? x0 + 17 : x0;
    let s = '';
    for (let ld = top - 10; ld >= dd; ld -= 2) s += `<line class="ledger" x1="${x - 12}" x2="${x + 12}" y1="${(top - ld) * SG.G}" y2="${(top - ld) * SG.G}"/>`;
    for (let ld = top + 2; ld <= dd; ld += 2) s += `<line class="ledger" x1="${x - 12}" x2="${x + 12}" y1="${(top - ld) * SG.G}" y2="${(top - ld) * SG.G}"/>`;
    s += `<ellipse cx="${x}" cy="${y}" rx="8" ry="6.2"/>`;
    if (black) s += `<text x="${x - 17}" y="${y + 6}" text-anchor="middle">${flats ? '♭' : '♯'}</text>`;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'ghost g-bar'); g.dataset.ev = evId; g.dataset.bar = el.dataset.bar; g.innerHTML = s;
    box.appendChild(g);
  },
  /* scroll layout: one long strip, the header (clef, key, time) drawn separately on the left */
  strip(sc, opts) {
    opts = opts || {};
    const meter = Staff.meterOf(sc), BEAT = opts.beat || SG.BEAT, grand = sc.clef === 'grand';
    const rh = Staff.pieces(sc.rh, meter), lh = Staff.pieces(sc.lh, meter);
    const cols = Staff.columns(sc.clef === 'bass' ? lh : grand ? rh.concat(lh) : rh, sc.bars, meter, BEAT);
    const lefts = []; let w = 0; cols.forEach((c, i) => { lefts[i] = w; w += c.w; });
    w += 2;
    const xOf = beat => beat < 0 ? Staff.place(cols, lefts, meter, 0) : Staff.place(cols, lefts, meter, beat);
    const st = Staff.system(sc, rh, lh, xOf, meter, cols, lefts, opts);
    // the height stays the same from bar to bar, so the music never jumps in size
    const gap = SG.GAP + 8, yb = SG.STAFF_H + gap, yEnd = grand ? yb + SG.STAFF_H : SG.STAFF_H;
    const top = -(opts.names && grand ? 58 : 44), bot = yEnd + (grand ? 30 : 40) + (opts.names ? 26 : 0), h = bot - top;
    const lines = (part, i, x0, x1, header) => `<g transform="translate(0 ${i ? yb : 0})">${Staff.staffSvg(part.clef, x0, x1, sc, header, header, meter)}</g>`;
    let s = '';
    st.forEach((part, i) => { s += lines(part, i, 0, w - 2, false); });
    for (let b = 0; b < sc.bars; b++) s += `<line class="sl bar" x1="${lefts[b] + cols[b].w}" x2="${lefts[b] + cols[b].w}" y1="0" y2="${yEnd}"/>`;
    (opts.labels || []).forEach(l => { if (l.text) s += `<text class="strip-label" x="${xOf(l.beat)}" y="${opts.names && grand ? -44 : -26}">${l.text}</text>`; });
    st.forEach((part, i) => { s += `<g transform="translate(0 ${i ? yb : 0})">${part.svg}</g>`; });
    const hd = Staff.hdr(sc, {}), x0 = grand ? 14 : 4;
    let hs = '';
    st.forEach((part, i) => { hs += lines(part, i, x0, hd.w, true); });
    hs += `<line class="sl" x1="${x0}" x2="${x0}" y1="0" y2="${yEnd}"/>`;
    if (grand) hs += `<path class="gl brace" transform="translate(2 ${yEnd}) scale(2.1 ${round(yEnd / 55.8)})" d="${GLYPH.brace.d}"/>`;
    const move = `translate(0 ${-top})`;
    return { body: `<g transform="${move}">${s}</g>`, w, h, xOf, meter, headW: hd.w, yTop: 8, yBot: h - 8, barW: cols.length ? w / cols.length : 0,
      headSvg: `<svg class="staff strip-head" viewBox="0 0 ${hd.w} ${h}" preserveAspectRatio="xMinYMid meet"><g transform="${move}">${hs}</g></svg>` };
  },
  /* a single note on a small staff (practice screen) */
  single(midi) {
    if (midi === null || midi === undefined) return Staff.render({ key: 'C', clef: 'treble', bars: 1, rh: [] }, { time: false, endBar: false }).svg;
    const pc = mod(midi, 12), oct = Math.floor(midi / 12) - 1;
    const map = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
    const [l, a] = map[pc]; const d = oct * 7 + l, clef = d < 28 ? 'bass' : 'treble';
    const n = { d, alter: a, midi, dur: 4, beat: 0, sign: a ? '#' : '', ev: 'x', hand: 'R' };
    return Staff.render(clef === 'bass' ? { key: 'C', clef, bars: 1, lh: [n], rh: [] } : { key: 'C', clef, bars: 1, rh: [n] }, { time: false, endBar: false }).svg;
  }
};
