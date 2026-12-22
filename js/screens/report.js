/* ==== PROGRESS: for a bard and a grown-up. Which notes are easy, which are tricky, and how much was played ==== */
'use strict';
const Report = {
  open() {
    const list = Skill.list().filter(x => x.seen >= 3), days = [], now = new Date();
    for (let i = 13; i >= 0; i--) { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); days.push({ t, r: Store.d.days[k] || [0, 0, 0] }); }
    const max = Math.max(300, ...days.map(d => d.r[0])), week = days.slice(7), sum = (a, i) => a.reduce((s, d) => s + d.r[i], 0);
    const staff = clef => {
      const ns = list.filter(x => clef === 'bass' ? x.midi < 60 : x.midi >= 60); if (!ns.length) return '';
      const map = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
      const notes = ns.map((x, i) => { const [l, a] = map[x.midi % 12]; return { d: (Math.floor(x.midi / 12) - 1) * 7 + l, alter: a, midi: x.midi, dur: 1, beat: i, bar: Math.floor(i / 4), sign: a ? '#' : '', ev: clef + i, hand: 'R' }; });
      const bars = Math.ceil(notes.length / 4), sc = { key: 'C', clef, bars, rh: clef === 'bass' ? [] : notes, lh: clef === 'bass' ? notes : [] };
      return Staff.render(sc, { perRow: innerWidth < 600 ? 2 : 4, time: false, names: true, beat: 44 }).svg;
    };
    const tricky = Skill.tricky(), strong = list.filter(x => x.seen >= 8 && x.acc >= 0.9);
    UI.show(`<div class="screen report"><div class="topbar"><button class="btn small ghost" id="rpBack">Back</button><span class="area-name">${esc(Store.d.name)}'s progress</span><span></span></div>
      <div class="report-main">
        <div class="tiles"><div class="win tile"><b>${Math.round(sum(week, 0) / 60)}</b><span>minutes of playing, last 7 days</span></div><div class="win tile"><b>${sum(week, 1) ? Math.round(100 * sum(week, 2) / sum(week, 1)) + '%' : '–'}</b><span>of notes right, last 7 days</span></div>
          <div class="win tile"><b>${week.filter(d => d.r[0] > 0).length}</b><span>days played, last 7 days</span></div><div class="win tile"><b>${WORLDS.reduce((a, w) => a + Prog.stars(w), 0)}</b><span>stars</span></div></div>
        <div class="win"><h3>Notes on the staff</h3>${list.length ? `<p class="small">Green: read well. Orange: getting there. Red: tricky.</p>${staff('treble')}${staff('bass')}
          <p>${tricky.length ? `Work on <b>${tricky.map(midiName).join(', ')}</b>. ` : ''}${strong.length ? `Strong: ${strong.map(x => midiName(x.midi)).join(', ')}.` : ''}</p>${tricky.length ? '<button class="btn gold small" id="rpGo">Practise the tricky notes</button>' : ''}` : '<p>Play a few battles and your notes will show up here.</p>'}</div>
        <div class="win"><h3>The last two weeks</h3><div class="days">${days.map((d, i) => `<div class="day"><span class="v">${d.r[0] ? Math.max(1, Math.round(d.r[0] / 60)) : ''}</span><i style="height:${Math.round(100 * d.r[0] / max)}%"></i><span>${i === 13 ? 'Today' : d.t.getDate()}</span></div>`).join('')}</div><p class="muted small">Minutes spent playing notes each day.</p></div>
      </div></div>`, 'report');
    ['treble', 'bass'].forEach(clef => list.filter(x => clef === 'bass' ? x.midi < 60 : x.midi >= 60).forEach((x, i) => $$('.ev' + clef + i).forEach(el => el.classList.add(x.acc >= 0.85 ? 'good' : x.acc >= 0.65 ? 'half' : 'bad'))));
    $('#rpBack').onclick = () => Title.open();
    const g = $('#rpGo'); if (g) g.onclick = () => { Practice.open(); Practice.favour = Skill.tricky(); $('.card.wide').scrollIntoView(); };
  }
};
