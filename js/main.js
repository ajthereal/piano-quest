'use strict';
/* ---- boot ---- */
Phrasebook.load();
Store.load((() => { try { return localStorage.getItem('pianoQuest.who'); } catch (e) { return null; } })());
window.addEventListener('error', e => { if (/ResizeObserver/.test(e.message)) return; try { UI.toast('Something went wrong: ' + (e.message || 'unknown error') + '. Reload the page if the game gets stuck.', 8000); } catch (x) {} });
(function boot() {
  UI.show(`<div class="screen title-screen gate"><div class="title-main">${LOGO()}<div class="sub">The Stolen Songs</div><button class="btn big gold" id="gate">Tap to start</button><p class="hint">Turn the sound up. On iPhone, turn off silent mode.</p></div></div>`, 'gate');
  $('#gate').onclick = () => {
    try { Snd.ensure(); } catch (e) { UI.toast('Sound is not available in this browser. You can still play with the on-screen keys.', 7000); }
    setTimeout(() => { if (Snd.ctx && Snd.ctx.state !== 'running') UI.toast('Sound is blocked right now. Tap the screen once more, and check the volume and silent mode.', 7000); }, 800);
    Select.open();
  };
  Assets.load().then(ok => { if (ok && ['gate', 'select', 'title'].indexOf(UI.screen) >= 0) { fillSlots($('#app')); sceneBg('.title-screen', 'bg_meadow'); sceneBg('.select-screen', 'bg_meadow'); } });
})();
document.addEventListener('pointerdown', () => { if (Snd.ctx && Snd.ctx.state !== 'running') { try { Snd.ctx.resume(); } catch (e) {} } }, true);
