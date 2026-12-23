'use strict';
/* ==== PROGRESS: for the student, a parent and a teacher ==== */
const Report = {
  /* everything on the page, from Skill.summary() when it is there, else from what we count ourselves */
  data() {
    const list = Skill.list().filter(x => x.seen >= 3), now = new Date(), days = [];
    for (let i = 13; i >= 0; i--) { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); days.push({ t, r: Store.d.days[Daily.key(t)] || [0, 0, 0] }); }
    const S = (typeof Skill.summary === 'function' && Skill.summary()) || {};
    const acc = f => { const a = list.filter(f), seen = a.reduce((s, x) => s + x.seen, 0); return seen ? Math.round(100 * a.reduce((s, x) => s + x.acc * x.seen, 0) / seen) : null; };
    const pct = v => v === null || v === undefined ? null : Math.round(typeof v === 'object' ? pct(v.acc) : v <= 1 ? v * 100 : v);
    const hands = S.hands || S.byHand || {};
    const m = Store.d.mine || { time: [0, 0, 0, 0], keys: {}, rhythm: {} };
    /* the reading engine keeps its own tallies (early, late, all) and rhythm and key counts; ours are the fallback */
    const sk = Store.d.skill || {}, st = sk.time, t = m.time;
    const timing = st && st[2] >= 8 ? { inTime: (st[2] - st[0] - st[1]) / st[2], early: st[0] / st[2], late: st[1] / st[2] }
      : t[0] >= 8 ? { inTime: t[1] / t[0], early: t[2] / t[0], late: t[3] / t[0] } : null;
    const some = (a, b) => a && Object.keys(a).length ? a : b;
    const rate = (o, label) => Object.keys(o).filter(k => o[k][0] >= 6).map(k => ({ name: label(k), acc: o[k][1] / o[k][0] })).sort((a, b) => b.acc - a.acc);
    const RHY = { whole: 'whole notes', half: 'half notes', quarter: 'quarter notes', eighth: 'eighth notes', sixteenth: 'fast notes', dotted: 'dotted notes', offbeat: 'off-beat notes', rest: 'after a rest', 4: 'whole notes', 3: 'dotted half notes', 2: 'half notes', 1.5: 'dotted quarters', 1: 'quarter notes', 0.75: 'dotted eighths', 0.5: 'eighth notes', 0.25: 'sixteenths' };
    const week = days.slice(7);
    return {
      name: Store.d.name, level: Math.max(1, Math.min(6, S.level || S.read || Store.d.read || 1)), list, days,
      mins: (s => s ? Math.max(1, Math.round(s / 60)) : 0)(week.reduce((s, d) => s + d.r[0], 0)), played: week.filter(d => d.r[0] > 0).length,
      notes: days.reduce((s, d) => s + d.r[1], 0), weekAcc: week.reduce((s, d) => s + d.r[1], 0) ? Math.round(100 * week.reduce((s, d) => s + d.r[2], 0) / week.reduce((s, d) => s + d.r[1], 0)) : null,
      right: pct(hands.R !== undefined ? hands.R : hands.right) || acc(x => x.midi >= 60), left: pct(hands.L !== undefined ? hands.L : hands.left) || acc(x => x.midi < 60),
      timing, rhythm: rate(some(sk.rhythm, m.rhythm), k => RHY[k] || k + ' beats'), keys: rate(some(sk.key, m.keys), k => keyLabel(k)), tricky: Practice.trickyNotes(), next: S.next || S.work || []
    };
  },
  /* the three things to work on next, each with a way to start exactly that */
  todo(D) {
    const out = [], run = (set, o) => () => Practice.desk({ title: 'Practice', back: () => this.open(), again: 'Play 4 more', runs: () => [Practice.run(set, o)], intro: 'This is the thing to work on. Take it slowly.' });
    D.next.slice(0, 3).forEach(x => {
      const set = x.set || x.practice || x.setting, text = x.text || x.title || x.name;
      if (text) out.push({ text, why: x.why || '', go: set ? run(Object.assign({ level: D.level, hand: 'R', meter: 4, bars: 1 }, set), set) : () => Practice.open('title') });
    });
    if (out.length >= 3 || D.notes < 30) return out.slice(0, 3);
    if (D.tricky.length) out.push({ text: `Tricky notes: ${D.tricky.map(midiName).join(', ')}`, go: () => Practice.trickyDesk(D.tricky, () => this.open()) });
    if (D.left !== null && D.right !== null && Math.abs(D.left - D.right) >= 8) { const h = D.left < D.right ? 'L' : 'R'; out.push({ text: `${h === 'L' ? 'Left' : 'Right'} hand reading`, go: run({ level: D.level, hand: h, bars: 2 }, { bpm: 60 }) }); }
    else if (D.left === null && D.list.length) out.push({ text: 'Meet the bass clef with the left hand', go: run({ level: 1, hand: 'L', bars: 1 }, { bpm: 60 }) });
    if (D.timing && D.timing.inTime < 0.75) out.push({ text: 'Playing right on the beat', go: run({ level: Math.max(1, D.level - 1), hand: 'R', bars: 2 }, { bpm: 60 }) });
    if (D.list.length) {
      out.push({ text: `Longer lines at level ${D.level}`, go: run({ level: D.level, hand: 'R', bars: 4 }, { bpm: 60 }) });
      if (D.level < 6) out.push({ text: `A first look at level ${D.level + 1}`, go: run({ level: D.level + 1, hand: 'R', bars: 1 }, { bpm: 56 }) });
    }
    return out.slice(0, 3);
  },
  /* every note this bard has met, coloured and marked */
  staff(D, clef) {
    const ns = D.list.filter(x => clef === 'bass' ? x.midi < 60 : x.midi >= 60); if (!ns.length) return '';
    const per = innerWidth < 600 ? 8 : 12; let out = '';
    for (let i = 0; i < ns.length; i += per) {
      const row = ns.slice(i, i + per);
      const marks = row.map(x => x.read !== null && x.read >= 0.85 ? 'good' : (x.read === null ? x.acc : x.read) >= 0.65 ? 'half' : 'bad'), say = { good: 'read well without its name', half: 'getting there', bad: 'tricky' };
      out += `<div class="rp-row" data-clef="${clef}" data-marks="${marks.join(' ')}" role="img" aria-label="${row.map((x, k) => midiName(x.midi) + ' ' + say[marks[k]]).join(', ')}">${Practice.noteRow(row.map(x => x.midi), clef, true)}</div>`;
    }
    return out;
  },
  timingLine(t) { if (!t) return 'Timing shows here after a few pieces in Practice.'; const p = Math.round(100 * t.inTime); return `In time ${p}%` + (p >= 90 ? '' : t.early > t.late * 1.5 ? ' (a little early)' : t.late > t.early * 1.5 ? ' (a little late)' : ''); },
  open() {
    Stage.unmount(); Play.stop(); Music.stop(); UI.closeOverlay();
    const D = this.data(), todo = this.todo(D), max = Math.max(300, ...D.days.map(d => d.r[0]));
    const has = D.list.length > 0;
    const ladder = Road.LEVELS.map((n, i) => { const l = i + 1; return `<li class="${l < D.level ? 'past' : l === D.level ? 'now' : l === D.level + 1 ? 'next' : ''}"><b>${l}</b><span>${Road.levelName(l)}</span>${l === D.level ? '<em>You are here</em>' : l === D.level + 1 ? '<em>Next</em>' : ''}</li>`; }).reverse().join('');
    const hand = (name, v) => `<div class="rp-hand"><span>${name}</span><b>${v === null ? '–' : v + '%'}</b>${UI.bar('', v || 0, 100)}</div>`;
    const list = (title, arr) => arr.length ? `<p><b>${title}</b> ${arr.map(x => `${x.name || x} ${x.acc !== undefined ? Math.round(x.acc * 100) + '%' : ''}`).join(', ')}</p>` : '';
    const split = a => ({ strong: a.filter(x => x.acc >= 0.85).slice(0, 3), weak: a.filter(x => x.acc < 0.75).slice(-3).reverse() });
    const rh = split(D.rhythm), ky = split(D.keys);
    UI.show(`<div class="screen rp safe night">
      <div class="topbar"><button class="btn small ghost" id="rpBack">${pxIcon('back')}Back</button><h1>${esc(D.name)}'s progress</h1><button class="btn small gold" id="rpShare">Share with your teacher</button></div>
      <div class="rp-scroll"><div class="rp-main">
        <section class="win rp-level"><h3>Reading level ${D.level}</h3><ol class="rp-ladder">${ladder}</ol></section>
        <section class="win rp-week"><h3>This week</h3><div class="rp-tiles"><div><b>${D.mins}</b><span>minutes</span></div><div><b>${D.played}</b><span>${D.played === 1 ? 'day' : 'days'}</span></div><div><b>${D.notes}</b><span>notes read in two weeks</span></div></div>
          <h3>Hands</h3>${hand('Right hand', D.right)}${hand('Left hand', D.left)}<p class="rp-time">${this.timingLine(D.timing)}</p></section>
        <section class="win rp-next"><h3>Work on next</h3>${todo.length ? todo.map((t, i) => `<div class="rp-todo"><b>${i + 1}</b><span>${t.text}${t.why ? `<small>${t.why}</small>` : ''}</span><button class="btn small gold" data-todo="${i}">Practice</button></div>`).join('') : '<p>Play a few battles and ideas will show up here.</p>'}</section>
        <section class="win rp-more"><h3>Rhythm and keys</h3>${list('Strong rhythms:', rh.strong)}${list('Rhythms to work on:', rh.weak)}${list('Strong keys:', ky.strong)}${list('Keys to work on:', ky.weak)}${rh.strong.length || rh.weak.length || ky.strong.length || ky.weak.length ? '' : '<p>These show up after a few pieces in Practice.</p>'}</section>
        <section class="win rp-notes"><h3>Notes on the staff</h3>${has ? `<p class="rp-key"><span class="good">${pxIcon('check')}read well without its name</span><span class="half"><i></i>getting there</span><span class="bad">${pxIcon('cross')}tricky</span></p>${this.staff(D, 'treble')}${this.staff(D, 'bass')}` : '<p>Play a few battles and your notes will show up here.</p>'}</section>
        <section class="win rp-chart"><h3>Minutes, last two weeks</h3>${D.days.some(d => d.r[0]) ? '' : '<p>Play today and your first bar appears here.</p>'}<div class="rp-days">${D.days.map((d, i) => `<div><span class="v">${d.r[0] ? Math.max(1, Math.round(d.r[0] / 60)) : ''}</span><i style="height:${Math.round(70 * d.r[0] / max)}%"></i><span>${i === 13 ? 'Today' : d.t.getDate()}</span></div>`).join('')}</div></section>
        <p class="rp-private">Your progress stays on this device. Nothing is sent anywhere unless you share it yourself.</p>
      </div></div></div>`, 'report');
    $$('.rp-row').forEach(r => Practice.markRow(r, r.dataset.clef, r.dataset.marks.split(' ')));
    $('#rpBack').onclick = () => Title.open();
    $('#rpShare').onclick = () => this.share(D, todo);
    $$('[data-todo]').forEach(b => b.onclick = () => todo[+b.dataset.todo].go());
  },
  /* one clean page for a teacher: shown first, then shared, copied or printed */
  rows(D, todo) {
    const d0 = D.days[0].t, d1 = D.days[13].t, date = t => t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const v = x => x === null ? 'not enough playing yet' : x + '%';
    return [['Dates', `${date(d0)} to ${date(d1)}`], ['Reading level', `${D.level} of 6, ${Road.levelName(D.level)}`], ['Minutes, last 7 days', D.mins], ['Days played, last 7 days', D.played], ['Notes read, last 14 days', D.notes],
      ['Right hand accuracy', v(D.right)], ['Left hand accuracy', v(D.left)], ['Timing', D.timing ? this.timingLine(D.timing) : 'not enough playing yet'],
      ['Tricky notes', D.tricky.length ? D.tricky.map(midiName).join(', ') : 'none right now'], ['Working on', todo.map(t => t.text).join('; ') || 'first pieces']];
  },
  text(D, todo) { return `Piano Quest reading report: ${D.name}\n` + this.rows(D, todo).map(r => r[0] + ': ' + r[1]).join('\n'); },
  share(D, todo) {
    const old = $('.rp-paper'); if (old) old.remove();
    const p = document.createElement('div'); p.className = 'rp-paper';
    p.innerHTML = `<div class="rp-sheet"><h2>Reading report: ${esc(D.name)}</h2><p class="rp-sub">Piano Quest, sight reading practice</p>
      <table>${this.rows(D, todo).map(r => `<tr><th>${r[0]}</th><td>${esc(r[1])}</td></tr>`).join('')}</table>
      <p class="rp-sub">Made on this device. It goes nowhere unless you share it.</p><p class="rp-msg" id="rpMsg" aria-live="polite"></p>
      <div class="rp-acts"><button class="btn small ghost" id="rpClose">Close</button><button class="btn small" id="rpPrint">Print</button><button class="btn small gold" id="rpSend">${navigator.share ? 'Share' : 'Copy text'}</button></div></div>`;
    document.body.appendChild(p);
    const msg = t => { $('#rpMsg').textContent = t; };
    const text = this.text(D, todo);
    const copy = () => {
      const fail = () => msg('Copying did not work here. Use Print, or take a screenshot.');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => msg('Copied. Paste it into a message to your teacher.'), fail); else fail();
    };
    $('#rpClose').onclick = () => p.remove();
    $('#rpPrint').onclick = () => { if (window.print && !CONFIG.native) window.print(); else msg('Printing is not available here. Use Share instead.'); };
    $('#rpSend').onclick = () => { if (navigator.share) navigator.share({ title: 'Piano Quest reading report', text }).catch(e => { if (e.name !== 'AbortError') copy(); }); else copy(); };
  }
};
