/* Puts a Composer Studio export into the game for everyone.
   node tools/import-studio.cjs export.txt   (the pasted text; the JSON is found inside it) */
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, '..', 'js/data/studio-data.js');
const src = fs.readFileSync(process.argv[2], 'utf8'), a = src.indexOf('{'), b = src.lastIndexOf('}');
const d = JSON.parse(src.slice(a, b + 1));
if (d.v !== 1) throw new Error('This is not a Studio export (v is ' + d.v + ')');
const g = require('./load.cjs')(['music/theory', 'music/compose', 'music/songs', 'data/studio-data', 'music/phrasebook']);
const cur = JSON.parse(g.run('JSON.stringify(STUDIO_SHIPPED)'));
const fits = p => g.run(`Object.keys(KEYS).some(k => Phrasebook.build(${JSON.stringify(p)}, k))`);
const bad = d.phrases.filter(p => !fits(p));
const have = new Set(cur.phrases.map(p => p.id));
cur.phrases.push(...d.phrases.filter(p => !have.has(p.id) && fits(p)));
Object.assign(cur.taste, d.taste); Object.assign(cur.songs, d.songs);
cur.notes = [...new Set((cur.notes || []).concat(d.notes || []))];
Object.entries(cur.songs).forEach(([id, s]) => (s.form || []).forEach(sec => sec.chords.forEach(c => g.run(`barChords(${JSON.stringify(c)}, 'C')`))));   // a chord the band cannot play stops here
fs.writeFileSync(out, fs.readFileSync(out, 'utf8').replace(/const STUDIO_SHIPPED = [\s\S]*$/, 'const STUDIO_SHIPPED = ' + JSON.stringify(cur, null, 1) + ';\n'));
console.log(`In the game now: ${cur.phrases.length} phrases, ${Object.keys(cur.songs).length} changed songs.` + (bad.length ? ` Left out ${bad.length} that do not fit the staff.` : ''));
