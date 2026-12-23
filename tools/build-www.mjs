/* Makes www/: the App Store copy of the game, set to the store edition.
   It starts from the pages and copies what they really use: scripts, styles, pictures, fonts, sounds.
   node tools/build-www.mjs [--unused]   (--unused also lists the files of the repo that stay behind) */
import { rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), www = join(root, 'www');
const PAGES = ['index.html', 'privacy.html', 'credits.html', 'manifest.webmanifest'];
const LICENSES = readdirSync(join(root, 'docs')).filter(f => f.endsWith('-OFL.txt'));   // the font licences travel with the fonts
const TEXT = /\.(html|css|js|json|webmanifest|txt)$/, EXT = 'png|jpe?g|gif|webp|svg|ico|mp3|m4a|wav|ogg|woff2?|ttf|json';

const read = f => readFileSync(join(root, f), 'utf8');
const stop = m => { throw new Error(m); };
const files = new Map();                     // path in www -> its new text, or null to copy the file as it is
const queue = [];
function add(path, from) {
  if (files.has(path)) return;
  if (!existsSync(join(root, path))) stop(`${from} asks for ${path}, but there is no such file.`);
  files.set(path, TEXT.test(path) ? read(path) : null);
  if (TEXT.test(path)) queue.push(path);
}

/* ---- the changes that make it the store edition ---- */
const NAMES = /\b(Jayden|Jasmine|AJ|Caty)\b/;
const noNames = s => s.replace(/(^|[ \t])\/\*[\s\S]*?\*\//gm, (c, gap) => NAMES.test(c) ? gap : c)
  .replace(/^(.*?)([ \t]\/\/[^'"`\n]*)$/gm, (line, code, comment) => NAMES.test(comment) ? code : line);
function must(path, find, put) {
  const s = files.get(path), out = s.replace(find, put);
  if (out === s) stop(`${path}: the store build could not find ${find}`);
  files.set(path, out);
}
function storeEdition(path) {
  if (path === 'index.html') must(path, /<script src="js\/studio\/door\.js[^\n]*\n/, '');
  if (path === 'js/config.js') must(path, /edition: .*\n/, "edition: 'store',\n");
  if (path === 'js/core/store.js') must(path, /const FAMILY = \[[\s\S]*?\n\];/, 'const FAMILY = [];');
  let s = files.get(path);
  // children's apps may not link out without a parent check: the address stays as plain words
  if (path.endsWith('.html')) s = s.replace(/<a\s[^>]*href="https?:\/\/([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, '$2 ($1)');
  if (/\.(js|css|html)$/.test(path)) s = noNames(s.replace(/CONFIG\.edition === 'family' \? 'Caty' : 'Mochi'/g, "'Mochi'"));
  files.set(path, s);
}

/* ---- what a file asks for ---- */
function follow(path) {
  const s = files.get(path), here = posix.dirname(path);
  const want = (ref, base) => {
    ref = ref.split(/[?#]/)[0];
    if (!ref || /^(data|https?|mailto):/.test(ref) || /[$'"+{}]/.test(ref)) return;
    add(posix.join(base, ref), path);
  };
  if (/\.(html|css)$/.test(path)) for (const m of s.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) want(m[1], here);
  if (path.endsWith('.html')) for (const m of s.matchAll(/<(?:script|link|img|a|source|audio)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) want(m[1], here);
  if (path === 'manifest.webmanifest') (JSON.parse(s).icons || []).forEach(i => want(i.src, ''));
  if (path === 'assets/manifest.json') {
    const man = JSON.parse(s);
    Object.values(man.sprites || {}).forEach(x => want(x.file, 'assets'));
    Object.values({ ...man.stills, ...man.images }).forEach(x => want(typeof x === 'string' ? x : x.file, 'assets'));
  }
  if (path.endsWith('.js')) {
    for (const m of s.matchAll(new RegExp(`assets/[\\w./-]+\\.(?:${EXT})\\b`, 'g'))) want(m[0], '');
    for (const line of s.split('\n')) for (const m of line.matchAll(/assets\/((?:[\w-]+\/)+)(?=['"`$])/g)) {
      const dir = 'assets/' + m[1].slice(0, -1);
      if (dir.startsWith('assets/scenes') || dir === 'assets/orchestra') continue;   // listed by their data files below
      const named = [...line.matchAll(new RegExp(`['"]([\\w-]+\\.(?:${EXT}))['"]`, 'g'))];
      if (named.length) named.forEach(n => want(n[1], dir));
      else walk(join(root, dir)).forEach(f => add(rel(f), path));          // a name made while playing: take the folder
    }
  }
}
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = p => p.slice(root.length + 1).split('\\').join('/');
/* reads a const out of a data script */
const data = (file, name) => vm.runInNewContext(read(file) + '\n;' + name, {});

/* ---- gather, change, write ---- */
PAGES.forEach(p => add(p, 'the build'));
add('assets/manifest.json', 'the game');
for (const [id, scene] of Object.entries(data('js/data/scenes.js', 'SCENE_ART'))) (scene.layers || []).forEach(l => add(`assets/scenes/${id}/${l}.png`, 'js/data/scenes.js'));
for (const id of Object.keys(data('js/audio/orchestra-data.js', 'ORCHESTRA'))) add(`assets/orchestra/${id}.mp3`, 'js/audio/orchestra-data.js');
while (queue.length) { const p = queue.shift(); storeEdition(p); follow(p); }

rmSync(www, { recursive: true, force: true });
let size = 0;
const put = (to, from, text) => {
  const p = join(www, to); mkdirSync(dirname(p), { recursive: true });
  if (text === null) copyFileSync(join(root, from), p); else writeFileSync(p, text);
  size += statSync(p).size;
};
files.forEach((text, path) => put(path, path, text));
LICENSES.forEach(f => put('licenses/' + f, 'docs/' + f, null));
console.log(`www/ is ready: ${files.size + LICENSES.length} files, ${(size / 1e6).toFixed(1)} MB`);

const left = ['assets', 'js', 'css'].flatMap(d => walk(join(root, d))).map(rel).filter(f => !files.has(f) && !f.startsWith('js/studio/'));
if (process.argv.includes('--unused')) console.log(left.sort().join('\n'));
console.log(`${left.length} files of assets, js and css are not used by the store copy (--unused lists them).`);
