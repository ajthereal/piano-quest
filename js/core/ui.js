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
  toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('show'), ms || 4500); },
  show(html, name) { $('#app').innerHTML = html; UI.screen = name; fillSlots($('#app')); UI.micChanged(); },
  micChip() { return '<button class="micchip" type="button"><span class="dot"></span><span class="mi"></span><span class="ms"></span><span class="mt"></span><span class="meter"><i></i><i></i><i></i></span></button>'; },
  micChanged() {
    $$('.micchip').forEach(c => {
      c.classList.toggle('on', Mic.state === 'on'); c.classList.toggle('err', Mic.state === 'err');
      c.querySelector('.mt').textContent = Mic.label();
      // on phones: an icon and one word; a tap says the whole sentence
      c.querySelector('.mi').innerHTML = pxIcon(Mic.state === 'on' ? 'mic' : 'micOff');
      c.querySelector('.ms').textContent = Mic.state === 'on' ? 'On' : Mic.state === 'err' ? 'Problem' : 'Off';
      c.setAttribute('aria-label', Mic.label());
      c.onclick = () => { if (c.querySelector('.ms').offsetParent) UI.toast(Mic.label()); if (Mic.state === 'on') { if (UI.screen !== 'battle') Mic.stop(); } else Mic.start(); };
    });
    if (UI.screen === 'practice') Practice.micInfo();
    if (Play.active) Play.keysVisible();
  },
  overlay(html, cls) { const o = $('#ov'); o.className = 'ov show ' + (cls || ''); o.innerHTML = '<div class="win dlg">' + html + '</div>'; fillSlots(o); return o; },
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
      if (black[m % 12]) b += `<button class="kb" data-m="${m}" style="left:${(i / n) * 100 - 3 * 14 / n}%;width:${6 * 14 / n}%"></button>`;
      else { w += `<button class="kw" data-m="${m}" style="left:${(i / n) * 100}%;width:${100 / n}%">${m % 12 === 0 ? 'C' + (Math.floor(m / 12) - 1) : ''}</button>`; i++; }
    }
    return `<div class="keys">${w}${b}</div>`;
  },
  bind(root, cb) {
    $$('.kw,.kb', root).forEach(k => k.addEventListener('pointerdown', e => {
      e.preventDefault(); k.classList.add('down'); setTimeout(() => k.classList.remove('down'), 160);
      cb(+k.dataset.m, performance.now());
    }));
  },
  range(clef) {
    const narrow = innerWidth < 600;
    if (clef === 'bass') return [43, 64];
    if (clef === 'grand') return narrow ? [48, 76] : [43, 84];
    return narrow ? [59, 79] : [57, 84];
  }
};
function keysWanted() { return Store.d.keys === 'always' || (Store.d.keys === 'auto' && Mic.state !== 'on'); }
