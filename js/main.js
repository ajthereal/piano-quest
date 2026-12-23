/* ---- boot: paint the title scene at once, then wait for the first tap (browsers need it for sound) ---- */
'use strict';
Phrasebook.load();
Store.load((() => { try { return localStorage.getItem('pianoQuest.who'); } catch (e) { return null; } })());
window.addEventListener('error', e => { if (/ResizeObserver/.test(e.message)) return; try { UI.toast('Something went wrong: ' + (e.message || 'unknown error') + '. Reload the page if the game gets stuck.', 8000); } catch (x) {} });
(function boot() {
  UI.show(`<div class="screen pq title-screen gate"><div class="t-head">${LOGO()}<div class="sub">The Stolen Songs</div></div><div class="p-arena"></div>
    <div class="t-menu"><button class="btn big gold" id="gate">Tap to start</button><div class="t-where">Turn the sound up. On iPhone, turn off silent mode.</div><div class="loading" id="loading" hidden><i></i><span>Painting Melodia</span></div></div></div>`, 'gate');
  paintLogo();
  let ready = false;
  Paint.assets = Assets.load().then(ok => {
    ready = true; const l = $('#loading'); if (l) l.hidden = true;
    if (!ok) UI.toast('The pictures could not load, so simple drawings are shown. Reload to try again.', 7000);
    else fillSlots($('#app'));
    return ok;
  });
  setTimeout(() => { const l = $('#loading'); if (l && !ready) l.hidden = false; }, 1000);
  Paint.mount({
    scene: 'title', span: 200, lift: innerWidth > innerHeight && innerHeight > 600 ? 70 : 10, place: () => {
      const b = $('.p-arena').getBoundingClientRect(), r = Paint.root.getBoundingClientRect(), x = b.left - r.left + b.width / 2, y = b.bottom - r.top - (innerWidth > innerHeight && innerHeight > 600 ? 70 : 10);
      Paint.at('hero', x - 22 * Stage.px, y, { spr: heroBattleId() }); Paint.at('pet', x + 18 * Stage.px, y, { spr: 'kitten' });
    }
  });
  const start = () => {
    try { Snd.ensure(); } catch (e) { UI.toast('Sound is not available in this browser. You can still play with the keys on the screen.', 7000); }
    setTimeout(() => { if (Snd.ctx && Snd.ctx.state !== 'running') UI.toast('Sound is blocked right now. Tap the screen once more, and check the volume and silent mode.', 7000); }, 800);
    Select.open();
  };
  $('.gate').onclick = start;
})();
document.addEventListener('pointerdown', () => { if (Snd.ctx && Snd.ctx.state !== 'running') { try { Snd.ctx.resume(); } catch (e) {} } }, true);
