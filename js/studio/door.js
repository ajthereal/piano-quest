/* The hidden way into the Composer Studio: hold the words "The Stolen Songs" on the title screen for 3 seconds.
   Nothing on screen hints at it. The store build leaves this file out. */
'use strict';
(() => {
  let t = 0; const stop = () => clearTimeout(t);
  document.addEventListener('pointerdown', e => { stop(); if (UI.screen === 'title' && e.target.closest && e.target.closest('.sub')) t = setTimeout(() => { location.href = 'studio.html'; }, 3000); });
  ['pointerup', 'pointercancel', 'visibilitychange'].forEach(n => document.addEventListener(n, stop));
})();
