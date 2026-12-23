/* node tests/lesson.cjs : the first lesson. Its notes, who gets it, and what it says after a wrong key */
const assert = require('assert'), load = require('../tools/load.cjs');
const g = load(['config', 'music/theory', 'music/compose', 'learn/lesson']);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok  ' + name); };
g.run("var said = []; var Store = { d: {} }; function $() { return null; } Lesson.b = { say: s => said.push(s) }; Lesson.glow = s => said.push('GLOW ' + s);");

t('every step uses C D E only, fills no more than one bar, and gives playable events', () => {
  const bad = g.run(`LESSON_STEPS.map(s => s.notes || []).concat(OWN_LINES.map(l => l.map(m => [m, 1]))).filter(a => a.length && (a.some(([m]) => !WHITE[m]) || a.reduce((s, x) => s + x[1], 0) > 4 || Lesson.phrase(a).events.length !== a.length)).length`);
  assert.equal(bad, 0); assert.equal(g.run('LESSON_STEPS.length'), 5);
});
t('the five steps are for bards who are just starting, or who ask again', () => {
  const full = d => g.run(`Store.d = ${JSON.stringify(d)}; Lesson.full()`);
  assert.equal(full({ challenge: 'gentle', names: 'auto' }), true);
  assert.equal(full({ challenge: 'normal', names: false }), false);
  g.run('Lesson.replaying = true'); assert.equal(full({ challenge: 'normal', names: false }), true); g.run('Lesson.replaying = false');
});
t('a wrong key says what was played and where to look, a second one lights the key', () => {
  const out = g.run(`said = []; Lesson.help = 0; Lesson.misses = 0; Lesson.wrong({ midis: [60] }, 65); Lesson.wrong({ midis: [60] }, 72); said.join('|')`);
  assert.equal(out, 'That was F. C is lower, look just left of the two black keys.|GLOW That was a higher C. Look lower.');
});
console.log(n + ' tests passed');
