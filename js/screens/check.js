/* ==== LEVEL CHECK: about two minutes, no enemy. Up to 8 short lines; easier or harder by how they were read ==== */
'use strict';
const LEVEL_INFO = [null,
  ['First five notes', 'Five notes for each hand, slow and steady.'],
  ['New positions', 'Your hand moves to new places, with pairs of quick notes.'],
  ['One octave', 'Notes across a whole octave, in three keys.'],
  ['Dots, rests, minor keys', 'Dotted rhythms, rests, sad keys and a few sharps and flats.'],
  ['Off-beats, more keys', 'Notes above and below the staff, ties and off-beats.'],
  ['Fast notes, all keys', 'Quick runs, big jumps and many keys.']
];
const levelName = L => (typeof Composer !== 'undefined' && Composer.LEVELS && Composer.LEVELS[L] ? Composer.LEVELS[L].name : LEVEL_INFO[L][0]);
const HAND_NAME = { R: 'Right hand', L: 'Left hand', B: 'Both hands' };

const Check = {
  MAX: 8,
  /* o: { next() } */
  open(o) {
    this.o = o || this.o || {}; this.level = 2; this.got = []; this.tok = (this.tok || 0) + 1;
    Music.stop(); Band.stop();
    UI.show(`<div class="screen pq check"><div class="topbar"><button class="btn small ghost" id="ckStop">Stop here</button><div class="star-path" id="ckPath" aria-label="Progress">${'<i>★</i>'.repeat(this.MAX)}</div>${UI.micChip()}</div>
      <div class="p-arena"></div>
      <div class="win panel" id="ckIntro"><h2>Let's find your level</h2><p>Read each short line, then play it after the count. There are no enemies and no wrong answers.</p>
        <p class="muted">About two minutes. Stop whenever you like.</p><div class="row-end"><button class="btn gold big" id="ckGo">Start</button></div></div>
      <div class="ck-play" id="ckPlay" hidden><div class="plate ck-say" id="ckSay" role="status"></div>
        <div class="spell" id="spell">${spellHead()}<div class="staff-box" id="staffBox"></div></div><div class="keys-box" id="keysBox"></div></div></div>`, 'check');
    $('#ckStop').onclick = () => { Snd.fx('tap'); if (this.got.length) this.result(); else this.leave(); };
    $('#ckGo').onclick = () => { try { Snd.ensure(); } catch (e) {} $('#ckIntro').hidden = true; $('#ckPlay').hidden = false; Stage.layout(); this.phrase(); };
    Paint.mount({
      scene: 'meadow2', px: () => { const d = window.devicePixelRatio || 1, a = $('.p-arena');
        return Math.max(Math.ceil(innerWidth * d / 480 - 0.01), Math.floor(Math.min(innerWidth / 230, a ? Math.max(1, a.clientHeight / 62) : 2) * d + 0.01)) / d; },
      place: () => {
        const b = $('.p-arena').getBoundingClientRect(), r = Paint.root.getBoundingClientRect();
        this.hero = Paint.at('hero', b.left - r.left + b.width / 2 - 24 * Stage.px, b.bottom - r.top - 8, { spr: heroBattleId() });
        Paint.at('pet', b.left - r.left + b.width / 2 + 16 * Stage.px, b.bottom - r.top - 8, { spr: 'kitten' });
      }
    });
    Play.keysVisible();
  },
  /* which hand the next line reads: right first, then two lines of left, then both (from level 3) */
  hand() { const n = this.got.length; return n < 5 || (n === 7 && this.level < 3) ? 'R' : n < 7 ? 'L' : 'B'; },
  phrase() {
    const tok = this.tok, hand = this.hand(), L = this.level;
    // the old tier dial, for a composer without levels
    const tier = hand === 'L' ? 5 : hand === 'B' ? 6 : [1, 2, 3, 4, 4, 4][L - 1];
    const song = BAND_SONGS.meadow_battle, ladder = Composer.keysFor ? Composer.keysFor(L, 'major') : Composer.TIER[tier].keys.filter(k => KEYS[k].mode !== 'minor');
    const key = ladder[(Math.random() * ladder.length) | 0] || 'C', bpm = 66 + L * 3;
    const say = t => { const el = $('#ckSay'); if (el) el.textContent = t; };
    say(`Line ${this.got.length + 1} of ${this.MAX} · ${HAND_NAME[hand]} · Read it, then play.`);
    let done = false;
    Play.start({
      def: { stage: 1, level: L, hand, meter: 4, tier, bars: 2, density: 0.25 + L * 0.06, style: 'classical' }, song, key, bpm, names: Store.d.names === true,
      onPhraseDone: (rec, st) => {
        if (done || tok !== this.tok) return; done = true;
        const prob = Play.problem(st);
        setTimeout(() => {
          if (tok !== this.tok || UI.screen !== 'check') return;
          Play.stop();
          if (prob) { say(prob); this.again(); return; }
          const acc = st.n ? st.hits / st.n : 0;
          this.got.push({ hand, level: L, acc });
          if (hand === 'R') this.level = Math.max(1, Math.min(6, L + (acc >= 0.8 ? 1 : acc < 0.5 ? -1 : 0)));
          const stars = $$('#ckPath i'); if (stars[this.got.length - 1]) { stars[this.got.length - 1].className = 'on'; Snd.fx('gem'); }
          if (this.hero) { this.hero.play('cast', { once: true }); this.hero.hop(8); FX.notes(this.hero, 2); }
          say(acc >= 0.8 ? 'Lovely reading!' : acc >= 0.5 ? 'Nicely done.' : 'Good try. Here comes an easier one.');
          if (this.got.length >= this.MAX) setTimeout(() => { if (tok === this.tok && UI.screen === 'check') this.result(); }, 900);
          else setTimeout(() => { if (tok === this.tok && UI.screen === 'check') this.phrase(); }, 1100);
        }, 500);
      },
      onFail: m => { say(m); this.again(); }, onAbort: m => { say(m); this.again(); }
    });
    Play.keysVisible();
  },
  again() {
    const el = $('#ckSay'); if (!el) return;
    const b = document.createElement('button'); b.className = 'btn small gold'; b.textContent = 'Try again';
    b.onclick = () => this.phrase(); el.appendChild(b);
  },
  /* the level reached with the right hand; one step lower if the left hand found it hard */
  found() {
    const left = this.got.filter(g => g.hand === 'L'), weak = left.length && left.reduce((a, g) => a + g.acc, 0) / left.length < 0.5;
    return Math.max(1, this.level - (weak ? 1 : 0));
  },
  result() {
    const L = this.found(); Play.stop(); this.tok++;
    Store.d.read = L; Store.save();
    const p = $('#ckPlay'), i = $('#ckIntro'); if (!i) return;
    // offered once: a reader who knows an octave need not clear the two beginner lands first
    const jump = L >= 3 && !Store.d.from && !Prog.worldOpen(worldById('neon'));
    p.hidden = true; i.hidden = false; $('#ckStop').style.visibility = 'hidden';
    i.innerHTML = `<p class="muted">You read at</p><h2>Level ${L}: ${levelName(L)}</h2><p>${LEVEL_INFO[L][1]}</p><p class="muted">Battles will fit this level. You can change it in Settings at any time.</p>
      <div class="row-end">${jump ? '<button class="btn ghost" id="ckFirst">Start at the beginning</button><button class="btn gold big" id="ckJump">Start in Neon Alley</button>' : '<button class="btn gold big" id="ckOk">Good!</button>'}</div>`;
    const go = from => { Snd.fx('tap'); if (from) { Store.d.from = from; if (from === 'neon') Store.d.at = { w: from, n: 0 }; Store.save(); } this.leave(); };
    if (jump) { $('#ckJump').onclick = () => go('neon'); $('#ckFirst').onclick = () => go('meadow'); }
    else $('#ckOk').onclick = () => go();
    Stage.layout(); Snd.fx('song'); if (Stage.el) FX.confetti();
    if (this.hero) this.hero.hop(12);
  },
  leave() { this.tok++; Play.stop(); (this.o.next || (() => Title.open()))(); }
};
