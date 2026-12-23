/* node tools/check/www.cjs : is www/ (the store copy) whole and clean? Run `npm run www` first.
   At the end it starts the game from www/ in Chrome, when Python, Playwright and Chrome are there. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const www = path.join(__dirname, '..', '..', 'www');
const MAX_MB = 45;
const ALLOWED_URLS = ['http://www.w3.org/'];          // names of the SVG format, never fetched (licence texts are not checked)
const EXT = 'png|jpe?g|gif|webp|svg|ico|mp3|m4a|wav|ogg|woff2?|ttf|json|js|css|html|webmanifest';
const bad = [];
if (!fs.existsSync(path.join(www, 'index.html'))) { console.error('www/ is not there. Run: npm run www'); process.exit(1); }

const walk = d => fs.readdirSync(d).flatMap(f => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? walk(p) : [p]; });
const all = walk(www).map(p => path.relative(www, p).split(path.sep).join('/'));
const have = new Set(all);
const read = f => fs.readFileSync(path.join(www, f), 'utf8');
const data = (f, name) => vm.runInNewContext(read(f) + '\n;' + name, {});
let size = 0, refs = 0;
const need = (ref, base, from) => {
  ref = ref.split(/[?#]/)[0];
  if (!ref || /^(data|https?|mailto):/.test(ref) || /[$'"+{}]/.test(ref)) return;
  refs++;
  const p = path.posix.join(base, ref);
  if (!have.has(p)) bad.push(`${from} asks for ${p}, which is not in www/`);
};

for (const f of all) {
  size += fs.statSync(path.join(www, f)).size;
  if (!/\.(html|css|js|json|webmanifest|txt)$/.test(f)) continue;
  const s = read(f), here = path.posix.dirname(f);
  const name = s.match(/\b(Jayden|Jasmine|AJ|Caty)\b/);
  if (name) bad.push(`${f} has a family name: ${name[0]}`);
  if (!f.startsWith('licenses/')) for (const m of s.matchAll(/https?:\/\/[^\s"'`)<]*/g)) if (!ALLOWED_URLS.some(a => m[0].startsWith(a))) bad.push(`${f} has an outside address: ${m[0]}`);
  if (/\.(html|css)$/.test(f)) for (const m of s.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) need(m[1], here, f);
  if (f.endsWith('.html')) {
    if (!/<title>[^<]+<\/title>/.test(s)) bad.push(`${f} has no title`);
    for (const m of s.matchAll(/<(?:script|link|img|a|source|audio)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) need(m[1], here, f);
  }
  if (f.endsWith('.js')) {
    try { new vm.Script(s, { filename: f }); } catch (e) { bad.push(`${f} does not run: ${e.message}`); }
    for (const m of s.matchAll(new RegExp(`assets/[\\w./-]+\\.(?:${EXT})\\b`, 'g'))) need(m[0], '', f);
  }
}
const man = JSON.parse(read('assets/manifest.json'));
Object.values(man.sprites || {}).forEach(x => need(x.file, 'assets', 'assets/manifest.json'));
Object.values({ ...man.stills, ...man.images }).forEach(x => need(typeof x === 'string' ? x : x.file, 'assets', 'assets/manifest.json'));
JSON.parse(read('manifest.webmanifest')).icons.forEach(i => need(i.src, '', 'manifest.webmanifest'));
for (const [id, sc] of Object.entries(data('js/data/scenes.js', 'SCENE_ART'))) (sc.layers || []).forEach(l => need(`assets/scenes/${id}/${l}.png`, '', 'js/data/scenes.js'));
Object.keys(data('js/audio/orchestra-data.js', 'ORCHESTRA')).forEach(id => need(`assets/orchestra/${id}.mp3`, '', 'js/audio/orchestra-data.js'));

if (!/edition: 'store',/.test(read('js/config.js'))) bad.push('js/config.js is not set to the store edition');
if (have.has('studio.html') || all.some(f => f.startsWith('js/studio/'))) bad.push('the Composer Studio is in www/');
if (size > MAX_MB * 1e6) bad.push(`www/ is ${(size / 1e6).toFixed(1)} MB, more than ${MAX_MB} MB`);
if (bad.length) { console.error([...new Set(bad)].join('\n')); process.exit(1); }
console.log(`www/ is whole: ${all.length} files, ${(size / 1e6).toFixed(1)} MB, ${refs} references found, store edition, no family names, no outside links`);

const py = spawnSync('python3', [path.join(__dirname, 'www_start.py'), www], { stdio: 'inherit' });
if (py.error) console.log('Start test skipped: Python is not here.');
else if (py.status !== 0) process.exit(1);
