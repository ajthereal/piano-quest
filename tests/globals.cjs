/* Every script the game loads shares one global space: a name declared twice stops the second script
   from running at all (Safari: "Can't create duplicate variable"). This checks the top-level names. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
let bad = 0;
for (const page of ['index.html', 'studio.html']) {
  const html = fs.readFileSync(path.join(root, page), 'utf8'), seen = {};
  for (const m of html.matchAll(/<script src="([^"?]+)/g)) {
    const s = fs.readFileSync(path.join(root, m[1]), 'utf8');
    for (const d of s.matchAll(/^(?:const|let|class|function)\s+([A-Za-z_$][\w$]*)/gm)) {
      if (seen[d[1]]) { console.log(`FAIL ${page}: ${d[1]} is declared in ${seen[d[1]]} and again in ${m[1]}`); bad = 1; } else seen[d[1]] = m[1];
    }
  }
}
if (!bad) console.log('ok  no top-level name is declared twice');
process.exit(bad);
