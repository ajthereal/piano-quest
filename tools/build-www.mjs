/* Makes www/: the App Store copy of the game. Only what players need, set to the store edition. */
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), www = join(root, 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
['index.html', 'style.css', 'privacy.html', 'credits.html', 'manifest.webmanifest', 'js'].forEach(f => cpSync(join(root, f), join(www, f), { recursive: true }));
rmSync(join(www, 'js/studio'), { recursive: true, force: true });
const page = join(www, 'index.html'), h0 = readFileSync(page, 'utf8'), h1 = h0.replace(/<script src="js\/studio\/door\.js[^\n]*\n/, '');
if (h0 === h1) throw new Error('index.html: the Studio door was not found');
writeFileSync(page, h1);
// only the art the game loads: what the manifest lists, plus icons
const man = JSON.parse(readFileSync(join(root, 'assets/manifest.json'), 'utf8')), files = new Set(['manifest.json', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/favicon.ico', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png']);
Object.values(man.sprites).forEach(s => files.add(s.file));
Object.values(Object.assign({}, man.stills, man.images)).forEach(p => files.add(typeof p === 'string' ? p : p.file));
files.forEach(f => { mkdirSync(dirname(join(www, 'assets', f)), { recursive: true }); cpSync(join(root, 'assets', f), join(www, 'assets', f)); });
const cfg = join(www, 'js/config.js'), src = readFileSync(cfg, 'utf8'), out = src.replace(/edition: .*\n/, "edition: 'store',\n");
if (out === src) throw new Error('config.js: the edition line was not found');
writeFileSync(cfg, out);
// no private names in the store copy
const store = join(www, 'js/core/store.js'), s0 = readFileSync(store, 'utf8'), s1 = s0.replace(/const FAMILY = \[[\s\S]*?\n\];/, 'const FAMILY = [];').replace(/ 'pianoQuest\.v1' is Jayden's real progress\./, '');
if (s0 === s1) throw new Error('store.js: the FAMILY list was not found');
writeFileSync(store, s1);
let n = 0, size = 0; const walk = d => readdirSync(d).forEach(f => { const p = join(d, f), st = statSync(p); if (st.isDirectory()) walk(p); else { n++; size += st.size; if (/\.(js|html)$/.test(f) && /Jayden|Jasmine|Caty\b(?!')/.test(readFileSync(p, 'utf8').replace(/'Caty' : 'Mochi'/, ''))) throw new Error('a family name is still in ' + p); } });
walk(www); console.log(`www/ is ready: ${n} files, ${(size / 1e6).toFixed(1)} MB`);
