/* ==== LESSON: the very first lesson, inside the battle scene. The enemy sleeps and the bard practices ====
   Five tiny steps, each one sentence and real notes that are played (mic, piano cable or on-screen keys: Play.input).
   Waiting mode: no clock, the note stays until it is played. Help comes only when needed: first one sentence, then the key lights up.
   Bards who know some notes get a short version: one card and one easy line. */
'use strict';
const LESSON_STEPS = [
  { text: 'This is middle C. It sits on its own little line.', sub: 'On the piano, look for two black keys. C is the white key just left of them.', notes: [[60, 4]], mark: [61, 63] },
  { text: 'One step up on the staff is one key to the right.', notes: [[60, 1], [62, 1], [64, 1]] },
  { text: 'Going down, one key to the left.', notes: [[64, 1], [62, 1], [60, 1]] },
  { text: 'A filled note is short: 1 beat. A hollow note is longer: 2 beats.', notes: [[60, 1], [60, 1], [62, 2]], count: ['1', '2', '3 - 4'] },
  { text: 'Now read by yourself.', own: true, slow: 2 }
];
const OWN_LINES = [[64, 62, 60, 62], [60, 62, 64, 62], [62, 64, 62, 60], [64, 62, 62, 60]];
const WHITE = { 60: ['C', 'just left of the two black keys'], 62: ['D', 'between the two black keys'], 64: ['E', 'just right of the two black keys'] };
const LETTER = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };

const Lesson = {
  k: 0, node: '', replaying: false,
  /* who gets the five steps: a bard who is just starting, or anyone who asks for it again */
  full() { return this.replaying || Store.d.challenge === 'gentle' && Store.d.names !== false; },
  /* from Practice: the same lesson, then back */
  replay() {
    this.replaying = true; this.k = 0; this.node = '';
    Music.stop(); Band.stop(); Battle.start(WORLDS[0].id, 0);
  },
  /* b is the battle on screen; done() leaves the lesson */
  begin(b, done) {
    this.b = b; this.done = done;
    if (this.node !== b.n.id) { this.node = b.n.id; this.k = 0; }   // after a pause it goes on at the same step
    $('.battle').classList.add('lesson');
    const card = $('#magic'); card.className = 'magic lesson-card win';
    card.innerHTML = `<div class="ls-main"><div class="ls-dots" role="img"></div><p class="ls-text"></p><p class="ls-sub"></p></div><button class="btn small ghost" id="lsSkip">Skip lesson</button>`;
    $('#lsSkip').onclick = () => this.leave();
    if (this.full()) this.step(); else this.short();
  },
  leave() { this.run = 0; this.k = 0; this.node = ''; this.done(); },
  card(text, sub, k) {
    const c = $('.lesson-card'); if (!c) return;
    $('.ls-text', c).textContent = text; $('.ls-sub', c).textContent = sub || '';
    const d = $('.ls-dots', c); d.style.display = k === undefined ? 'none' : '';
    if (k !== undefined) { d.setAttribute('aria-label', `Step ${k + 1} of 5`); d.innerHTML = LESSON_STEPS.map((s, i) => `<i class="${i < k ? 'done' : i === k ? 'on' : ''}"></i>`).join(''); }
  },
  phrase(midis) {
    let at = 0;
    const rh = midis.map(([midi, dur]) => { const n = { d: 28 + (midi - 60) / 2, alter: 0, midi, beat: at, dur, bar: 0, sign: '', hand: 'R' }; at += dur; return n; });
    const ph = { key: 'C', bars: 1, meter: 4, beats: 4, clef: 'treble', hand: 'R', level: 1, swing: false, style: 'classical', rh, lh: [], chords: ['I'], sig: 'lesson' };
    ph.events = Composer.eventsOf(ph);
    return ph;
  },
  step() {
    const k = this.k, st = LESSON_STEPS[k], b = this.b;
    const notes = st.own ? OWN_LINES[Math.floor(Math.random() * OWN_LINES.length)].map(m => [m, 1]) : st.notes;
    this.st = st; this.run = (this.run || 0) + 1; this.cur = null; this.help = 0;
    this.card(st.text, st.sub, k);
    b.say(k ? '' : `${b.e.name} is fast asleep. Time to practice.`);
    const gl = $('#grade'); if (gl) { gl.textContent = ''; gl.className = 'grade'; }
    Play.start({
      def: { script: { parts: [{ ph: this.phrase(notes), chords: ['I'] }], intro: 2 }, level: 1, hand: 'R' },
      song: Object.assign({}, b.song, { meter: 4 }), key: 'C', bpm: b.bpm, mode: 'wait', names: false, lesson: true,
      keyNeed: { hands: ['R'], level: 1, key: 'C', midis: { L: [], R: [60, 71] }, position: true },   // B to B: one group of two black keys and one of three
      needKeys: () => this.help > 1,
      count: st.count && (p => st.count[p.i]),
      onJudge: (ev, g) => this.right(ev, g),
      onHeard: (ev, m) => this.wrong(ev, m),
      onPhraseDone: () => this.next(),
      onAbort: m => b.pause(m)
    });
    this.lay();
    this.watch(this.run);
  },
  lay() { Play.keysVisible(); this.marks(); Stage.layout(); },
  /* the note that is waiting to be played */
  target() { const r = Play.plan && Play.plan.phrases[0]; return r && r.evs.find(e => !e.grade); },
  /* four times a second: a new note starts fresh, a long silence brings help, a mic that fails is told in words */
  watch(run) {
    if (run !== this.run) return;
    const e = this.target(), now = performance.now();
    if (e && e !== this.cur) { this.cur = e; this.help = 0; this.misses = 0; this.since = now; }
    if (e) {
      const quiet = (now - this.since) / 1000, slow = this.st.slow || 1;
      if (quiet > 12 * slow && this.help < 2) this.glow(this.how(e));
      else if (quiet > 6 * slow && this.help < 1) { this.help = 1; this.b.say(this.how(e)); }
    }
    if (Mic.state === 'err' && this.micTold !== Mic.msg) { this.micTold = Mic.msg; this.b.say('I cannot hear your piano. Tap the keys on the screen.'); UI.toast(Mic.msg, 7000); this.lay(); }
    this.marks();
    this.b.later(() => this.watch(run), 250);
  },
  /* where is it? Said from the note before, the way a reader thinks */
  how(e) {
    const evs = Play.plan.phrases[0].evs, i = evs.indexOf(e), m = e.midis[0], was = i > 0 && !this.st.count ? evs[i - 1].midis[0] : 0;
    if (was && was !== m) return `This note is one step ${m > was ? 'higher. Play the next white key to the right' : 'lower. Play the next white key to the left'}.`;
    return `${WHITE[m][0]} is ${WHITE[m][1]}.`;
  },
  glow(say) { this.help = 2; this.b.say(say + ' It is glowing now.'); this.lay(); },
  /* the black pair of step 1, and the key to play once help is at its second stage. The keys can be redrawn at any time */
  marks() {
    const e = this.target();
    $$('#keysBox [data-m]').forEach(el => {
      const m = +el.dataset.m;
      el.classList.toggle('mark', (this.st.mark || []).indexOf(m) >= 0);
      el.classList.toggle('hint', this.help > 1 && !!e && e.midis[0] === m);
    });
  },
  wrong(e, m) {
    const t = e.midis[0], low = m > t, n = LETTER[m % 12];
    this.since = performance.now(); this.misses++;
    const gl = $('#grade'); if (gl) { gl.textContent = ''; gl.className = 'grade'; }
    const what = !n ? 'That was a black key.' : m % 12 === t % 12 ? `That was a ${low ? 'higher' : 'lower'} ${n}.` : `That was ${n}.`;
    const say = `${what} ${WHITE[t][0]} is ${low ? 'lower' : 'higher'}, look ${WHITE[t][1]}.`;
    if (this.misses > 1) this.glow(`${what} Look ${low ? 'lower' : 'higher'}.`); else { this.help = Math.max(this.help, 1); this.b.say(say); }
  },
  /* a right note: green with its star, a bolt flies, one soft chord (silent while the mic is listening) */
  right(e, g) {
    if (g === 'miss' || g === 'wrong') return;
    const b = this.b, mon = b.mon, gl = $('#grade');
    this.since = performance.now();
    if (gl) { gl.textContent = 'Yes!'; gl.className = 'grade g-perfect pop-in'; }
    b.say('');
    FX.bolt(b.hero, mon, { kind: 'good', onHit: () => { FX.hit(mon, 0, 'cyan'); mon.hop(4, 200); } });
    if (this.st.count) this.beats(e); else Snd.fx('chord');
  },
  /* count the length of the note just played: its number lights up, with one soft click for each beat */
  beats(e) {
    const i = Play.plan.phrases[0].evs.indexOf(e), t = $(`#staffBox .count[data-i="${i}"]`), n = this.st.notes[i][1], quiet = Mic.state === 'on' && !Store.d.phones;
    if (t) t.classList.add('lit');
    for (let k = 0; k < n && !quiet; k++) this.b.later(() => Snd.fx('tick'), k * 600);
  },
  next() {
    const b = this.b, k = this.k, wait = this.st.count ? 1500 : 600;
    this.run++; this.help = 0; Play.stop(); this.marks();
    b.say(['You found middle C!', 'Up you go!', 'Down you come!', 'You counted it!', ''][k]);
    if (k < LESSON_STEPS.length - 1) { this.k++; b.later(() => this.step(), wait + 600); return; }
    this.k = 0; this.node = '';
    $('#lsSkip').style.visibility = 'hidden';
    this.card('You can read!', '', 5); b.say(this.replaying ? 'You can read! Well done.' : `You can read! The ${b.e.name} is waking up.`);
    b.mon.sq = 1; b.mon.hop(14, 400); FX.confetti(); Snd.fx('star');
    b.later(this.done, 2600);
  },
  /* for bards who know some notes: one line to say how a fight works, one easy phrase, no lit key */
  short() {
    const b = this.b, n = b.n;
    this.st = {}; this.help = 0; this.run = (this.run || 0) + 1;
    this.card('Look at the notes. The band counts. Play.', 'Try this line. There is no hurry.');
    b.say(`${b.e.name} is fast asleep.`);
    const ok = Play.start({
      def: { stage: 1, level: n.level, hand: n.hand, meter: n.meter, bars: 1, density: 0.1, style: b.w.style },
      song: b.song, key: b.key, bpm: b.bpm, names: false, mode: 'wait',
      onJudge: (ev, g) => { if (g !== 'miss' && g !== 'wrong') FX.bolt(b.hero, b.mon, { kind: 'good', onHit: () => { FX.hit(b.mon, 0, 'cyan'); b.mon.hop(4, 200); } }); },
      onPhraseDone: () => { Play.stop(); b.say('You did it! Now the real fight begins.'); b.later(this.done, 1500); },
      onFail: m => b.say(m), onAbort: m => b.pause(m)
    });
    if (ok) this.lay();
  }
};
