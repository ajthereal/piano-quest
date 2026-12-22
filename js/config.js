/* ==== CONFIG: which edition this is. The App Store build replaces this file (see tools/build-www.mjs) ====
   family: our own two bards are ready to pick. store: a new player makes their own bard. Try it with ?store */
'use strict';
const CONFIG = {
  version: '3.0.0',
  edition: /[?&]store\b/.test(location.search) ? 'store' : 'family',
  native: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
};
