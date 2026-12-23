'use strict';
/* ==== TODAY: five minutes, five short pieces made for this bard. A stamp for each day; a missed day costs nothing ==== */
const Daily = {
  /* the seven days of this week, Monday first */
  week() {
    const now = new Date(), mon = (now.getDay() + 6) % 7, done = (Store.d.today && Store.d.today.days) || [];
    return Array.from({ length: 7 }, (_, i) => {
      const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mon + i), k = this.key(t);
      return { name: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i], done: done.indexOf(k) >= 0, today: i === mon };
    });
  },
  key: t => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'),
  weekText() { const n = this.week().filter(d => d.done).length; return n ? `${n} ${n === 1 ? 'day' : 'days'} this week` : 'A fresh week'; },
  weekHtml(fresh) { return `<div class="dy-week">${this.week().map(d => `<span class="dy-day${d.done ? ' done' : ''}${d.today ? ' today' : ''}${fresh && d.today ? ' stamp' : ''}"><i>${d.done ? pxIcon('star') : ''}</i><b>${d.name}</b></span>`).join('')}</div>`; },
  /* what the five minutes are made of, shown before the first note */
  STEPS: [['Warm up', 'easy and slow'], ['Your level', 'two bars'], ['Tricky notes', 'the ones that slip'], ['Other hand', 'the weaker one'], ['A step up', 'just try it']],
  /* five settings: two at the reading level, the trickiest notes, the weaker hand, one a step harder */
  plan() {
    const L = Math.max(1, Math.min(6, Store.d.read || 1)), list = Skill.list();
    const acc = f => { const a = list.filter(f); const seen = a.reduce((s, x) => s + x.seen, 0); return seen ? a.reduce((s, x) => s + x.acc * x.seen, 0) / seen : null; };
    const right = acc(x => x.midi >= 60), left = acc(x => x.midi < 60);
    const weak = left === null || right === null || left <= right ? 'L' : 'R', strong = weak === 'L' ? 'R' : 'L';
    const tricky = Practice.trickyNotes(), tempo = Store.d.tempo || 1;
    const bpm = Math.round((54 + L * 6) * tempo);
    const make = (d, label, o) => Practice.run(Object.assign({ meter: 4 }, d), Object.assign({ n: 1, label, bpm }, o || {}));
    const beginner = L === 1 && Practice.modes();
    return [
      make({ level: L, hand: strong === 'L' ? 'L' : 'R', bars: 1 }, beginner ? 'Warm up. No hurry: I wait for you.' : 'Warm up.', beginner ? { way: 'wait' } : { bpm: Math.round(bpm * 0.9) }),
      make({ level: L, hand: strong, bars: 2 }, 'Your level.'),
      tricky.length ? make(Practice.setFor(tricky), 'Your tricky notes.', { favour: tricky }) : make({ level: L, hand: 'R', bars: 2 }, 'Your level again.'),
      make({ level: L, hand: weak, bars: 1 }, weak === 'L' ? 'The left hand gets a turn.' : 'The right hand gets a turn.'),
      make({ level: Math.min(6, L + 1), hand: strong, bars: 1 }, 'One step harder. Just try it.', { bpm: Math.round(bpm * 0.85) })
    ];
  },
  open() {
    Practice.desk({
      title: 'Today', back: () => Practice.open(), intro: 'Five short pieces. About five minutes. Press Play when you are ready.',
      panel: '', again: 'Once more', runs: () => this.plan(), onDone: r => this.done(r),
      preview: `<ol class="dy-plan">${this.STEPS.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>`
    });
    $('.pc-main').insertAdjacentHTML('afterbegin', this.weekHtml());
  },
  done(results) {
    const t = Store.d.today = Store.d.today || { days: [] }, k = this.key(new Date()), fresh = t.days.indexOf(k) < 0;
    if (fresh) { t.days.push(k); while (t.days.length > 60) t.days.shift(); Store.save(); }
    const best = results.slice().sort((a, b) => b.acc - a.acc)[0], worst = results.slice().sort((a, b) => a.acc - b.acc)[0];
    const n = results.reduce((a, r) => a + r.n, 0), hits = results.reduce((a, r) => a + r.hits, 0);
    const clean = results.filter(r => r.n && r.hits >= r.n).length;
    const good = clean ? `${clean} of ${results.length} pieces with every note right.` : `Best: ${best.label.replace(/\.$/, '').replace(/^Warm up.*/, 'your warm up')}, ${Math.round(best.acc * 100)}%. You finished all five.`;
    Snd.fx('star');
    const o = UI.overlay(`<h2>Done for today!</h2>${this.weekHtml(true)}<p class="center">${this.weekText()}</p>
      <p><b class="ok">Went well</b><br>${Math.round(hits)} of ${n} notes. ${good}</p><p><b class="warn">One tip</b><br>${worst.tip}</p>
      <div class="row-end"><button class="btn ghost" id="dyStay">Stay</button><button class="btn gold" id="dyOk">Finish</button></div>`, 'dy-done');
    $('#dyStay', o).onclick = () => UI.closeOverlay();
    $('#dyOk', o).onclick = () => { UI.closeOverlay(); Practice.open(); };
  }
};
