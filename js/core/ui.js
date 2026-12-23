/* ==== GAME: screens, worlds, battles, practice ==== */
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [].slice.call((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DEV = /[?&]dev\b/.test(location.search);   // ?dev opens every world and stage (for testing)

/* ---- art slots: <div class="slot" data-spr="id" data-enemy="id"> get a pixel sprite, or the SVG drawing if there is none ---- */
function heroSlot(cls, id) { return `<div class="slot ${cls || ''}" data-spr="${id || heroBattleId()}"></div>`; }
function enemySpr(e) { return Assets.has(e.spr) ? e.spr : (e.fallback || e.spr); }
function monSlot(enemyId, cls) { return `<div class="slot ${cls || ''}" data-enemy="${enemyId}"></div>`; }
function fillSlots(root) {
  $$('.slot', root).forEach(el => {
    const e = el.dataset.enemy ? ENEMIES[el.dataset.enemy] : null;
    const id = e ? enemySpr(e) : el.dataset.spr;
    const fb = e ? Art.monster(e.kind, e.c1, e.c2) : Art.hero();
    el._spr = mountSprite(el, id, fb, { anim: el.dataset.anim });
    // a new enemy whose pixel art is not drawn yet: an old sprite in new colours
    el.style.filter = e && !Assets.has(e.spr) && e.filter ? e.filter : '';
  });
}

/* ---- UI helpers ---- */
const Wake = { req() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} } };
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { Wake.req(); try { if (Snd.ctx && Snd.ctx.state !== 'running') Snd.ctx.resume(); } catch (e) {} }
  else if (Play.active) Play.abort('The game was paused because the app went to the background.');
});
const UI = {
  screen: '',
  /* a short message at the bottom. In a fight it hangs over the scenery, so that it never covers the music or the keys */
  toast(msg, ms) {
    const t = $('#toast'), a = UI.screen === 'battle' && $('#arena'), r = a ? a.getBoundingClientRect() : null; t.textContent = msg; UI._tat = performance.now();
    t.style.cssText = r ? `left:${r.left + r.width / 2}px;top:${r.top + 8}px;bottom:auto;width:max-content;max-width:${Math.min(r.width - 16, 560)}px` : '';
    t.classList.add('show'); clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('show'), ms || 4500);
  },
  show(html, name) {
    if (UI.screen !== name && performance.now() - (UI._tat || 0) > 400) { const t = $('#toast'); if (t) t.classList.remove('show'); }   // an old message does not follow to the next screen
    $('#app').innerHTML = html; UI.screen = name; fillSlots($('#app')); UI.micChanged();
  },
  micChip() { return '<button class="micchip" type="button"><span class="dot"></span><span class="mi"></span><span class="ms"></span><span class="mt"></span><span class="meter"><i></i><i></i><i></i></span></button>'; },
  micChanged() {
    $$('.micchip').forEach(c => {
      c.classList.toggle('on', Mic.state === 'on'); c.classList.toggle('err', Mic.state === 'err');
      c.querySelector('.mt').textContent = Mic.label();
      // on phones: an icon and one word; a tap says the whole sentence
      c.querySelector('.mi').innerHTML = pxIcon(Mic.state === 'on' ? 'mic' : 'micOff');
      c.querySelector('.ms').textContent = Mic.state === 'on' ? 'On' : Mic.state === 'err' ? 'Problem' : 'Off';
      c.setAttribute('aria-label', Mic.label());
      const how = typeof Store !== 'undefined' && Store.d && Store.d.input; const off = Mic.state !== 'on' && (how === 'keys' || how === 'midi' || UI.screen === 'who' || UI.screen === 'create' || UI.screen === 'setup' && !how); c.style.visibility = off ? 'hidden' : ''; c.style.display = off && c.closest('.rd-right, .rd-top') ? 'none' : '';   // who plays on the screen or by cable, or has not chosen yet, needs no mic button
      c.onclick = () => { if (c.querySelector('.ms').offsetParent) UI.toast(Mic.label()); if (Mic.state === 'on') { if (UI.screen !== 'battle') Mic.stop(); } else Mic.start(); };
    });
    if (UI.screen === 'practice') Practice.micInfo();
    if (Play.active) Play.keysVisible();
  },
  overlay(html, cls) { if (performance.now() - (UI._tat || 0) > 400) $('#toast').classList.remove('show'); const o = $('#ov'); o.className = 'ov show ' + (cls || ''); o.innerHTML = '<div class="win dlg">' + html + '</div>'; fillSlots(o); return o; },
  closeOverlay() { const o = $('#ov'); o.className = 'ov'; o.innerHTML = ''; },
  bar(cls, v, max) { return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, 100 * v / max))}%"></i></div>`; },
  starsHtml(n, of) { let s = ''; for (let i = 0; i < (of || 3); i++) s += `<i class="st${i < n ? ' on' : ''}">★</i>`; return `<span class="stars">${s}</span>`; }
};
setInterval(() => {
  const v = Math.min(1, Math.sqrt(Mic.level || 0) * 3.2);
  $$('.micchip .meter i').forEach((b, i) => { b.style.transform = 'scaleY(' + Math.max(0.15, Math.min(1, v * (0.6 + i * 0.15))).toFixed(2) + ')'; });
  if (UI.screen === 'practice') Practice.paintLive();
}, 60);

/* ---- on-screen keyboard (when the mic cannot be used) ---- */
const Keys = {
  html(lo, hi) {
    let w = '', b = '', n = 0; const black = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
    for (let m = lo; m <= hi; m++) if (!black[m % 12]) n++;
    let i = 0;
    for (let m = lo; m <= hi; m++) {
      const l = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12];
      if (black[m % 12]) b += `<button class="kb" data-m="${m}" data-l="${l}" style="left:${(i / n) * 100 - 3 * 14 / n}%;width:${6 * 14 / n}%"></button>`;
      else { w += `<button class="kw" data-m="${m}" data-l="${l}" style="left:${(i / n) * 100}%;width:${100 / n}%">${m % 12 === 0 ? 'C' + (Math.floor(m / 12) - 1) : ''}</button>`; i++; }
    }
    return `<div class="keys">${w}${b}</div>`;
  },
  bind(root, cb) {
    $$('.kw,.kb', root).forEach(k => k.addEventListener('pointerdown', e => {
      e.preventDefault(); k.classList.add('down'); clearTimeout(k._up); k._up = setTimeout(() => k.classList.remove('down'), 220);
      cb(+k.dataset.m, performance.now());
    }));
  },
  /* the old fixed ranges: screens that are not playing a phrase */
  range(clef) {
    const narrow = innerWidth < 600;
    if (clef === 'bass') return [43, 64];
    if (clef === 'grand') return narrow ? [48, 76] : [43, 84];
    return narrow ? [59, 79] : [57, 84];
  },
  /* white keys are counted like notes on the staff: d = octave * 7 + letter */
  white: m => (Math.floor(m / 12) - 1) * 7 + [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12],
  span(midis) {
    const black = m => [1, 3, 6, 8, 10].indexOf(m % 12) >= 0;
    return midis.length ? [Math.min(...midis.map(m => Keys.white(black(m) ? m - 1 : m))), Math.max(...midis.map(m => Keys.white(black(m) ? m + 1 : m)))] : null;
  },
  /* only the keys this player needs, big enough for a finger.
     o: { hands: ['L','R'], level, key, midis: { L: [], R: [] } (the notes coming up), position: true for five-finger battles,
          mem: {} kept for a whole fight, so the range only ever grows and the layout stays put } */
  ranges(o, fit, mem) {
    const two = o.hands.length > 1, count = s => s[1] - s[0] + 1;
    return o.hands.map(h => {
      const need = Keys.span(o.midis[h]), old = mem[h];
      let s = old;
      if (!s && o.position) {   // the five-finger position, and a key on each side of it if there is room
        const r = Composer.rangeOf(o.level, h, o.key), pad = two && 2 * (r[1] - r[0] + 3) > fit ? 0 : 1;
        s = [r[0] - pad, r[1] + pad];
      } else if (!s) {   // the whole range of the level where it fits, else a window round the first notes
        const r = Composer.rangeOf(Math.max(3, o.level || 3), h, o.key), room = two ? Math.max(5, Math.floor(fit / 2)) : fit;
        const n = need || (h === 'L' && two ? [r[1] - 4, r[1]] : [r[0], r[0] + 4]), all = [Math.min(r[0], n[0]), Math.max(r[1], n[1])];
        if (count(all) <= room) s = all;
        else { const size = Math.max(count(n), two ? Math.max(5, Math.min(room, 8)) : Math.min(fit, 10)), lo = n[0] - Math.floor((size - count(n)) / 2); s = [lo, lo + size - 1]; }
      }
      return mem[h] = need ? [Math.min(s[0], need[0]), Math.max(s[1], need[1])] : s.slice();
    });
  },
  fitted(box, o, cb) {
    const phone = Math.min(innerWidth, innerHeight) < 560, big = Store.d.input === 'keys';   // the screen is the instrument: bigger keys
    const least = phone ? 38 : big ? 60 : 48, most = phone ? 62 : big ? 100 : 74;
    box.classList.toggle('big', big); box.classList.toggle('named', Store.d.names !== false);
    const W = box.clientWidth || innerWidth, fit = Math.max(5, Math.floor((W - 8) / least)), count = s => s[1] - s[0] + 1;
    const two = o.hands.length > 1, mem = o.mem || {};
    let segs = Keys.ranges(o, fit, mem);
    let names = o.hands.map(h => h === 'L' ? 'left' : 'right'), rows = false;
    if (two) {   // one keyboard or two, decided once for each width of the screen
      const all = [Math.min(segs[0][0], segs[1][0]), Math.max(segs[0][1], segs[1][1])];
      const mode = mem['w' + W] || (mem['w' + W] = count(all) <= fit && count(all) <= count(segs[0]) + count(segs[1]) + 4 ? 'one' : count(segs[0]) + count(segs[1]) > fit ? 'rows' : 'two');
      if (mode === 'one') { segs = [all]; names = []; } else rows = mode === 'rows';
    }
    const sig = JSON.stringify([segs, rows, W, big]);
    if (box.dataset.sig === sig && box.firstChild) return false;
    box.dataset.sig = sig;
    const widest = Math.max(...segs.map(count));
    box.innerHTML = `<div class="kbds${rows ? ' rows' : ''}">${segs.map((s, i) => `<div class="kbd" style="${rows ? `width:${100 * count(s) / widest}%;max-width:${count(s) * most}px` : `flex:${count(s)} 1 0;max-width:${count(s) * most}px`}">${names.length > 1 ? `<small>${names[i]}</small>` : ''}${Keys.html(stepMidi(s[0], 0), stepMidi(s[1], 0))}</div>`).join('')}</div>`;
    Keys.bind(box, cb);
    return true;
  }
};
function keysWanted() {
  if (Play.active && Play.cfg.needKeys && Play.cfg.needKeys()) return true;   // the first lesson shows the key to play
  if (typeof Midi !== 'undefined' && Midi.state === 'on') return false;   // a real piano is plugged in
  return Store.d.keys === 'always' || (Store.d.keys === 'auto' && Mic.state !== 'on'); }
