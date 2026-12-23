/* ==== CONFIG: the App Store build uses this file too (see tools/build-www.mjs) ==== */
'use strict';
const CONFIG = {
  version: '3.2.1',
  native: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
};
