/* loads the game's plain scripts in Node, for the simulator and the tests */
const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = function load(files) {
  const root = path.join(__dirname, '..', 'js');
  const mem = {};
  const ctx = { console, Math, performance: { now: () => 0 }, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, location: { search: '' },
    localStorage: { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } } };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  files.forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f + '.js'), 'utf8'), ctx, { filename: f }));
  return { run: src => vm.runInContext(src, ctx), mem };
};
