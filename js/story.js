/* ==== STORY SCENES: a short talk when a bard reaches a land, and when its guardian is freed ====
   Lines: [who, text]. who: 'n' narrator, 'b' the bard, 'g' the land's guardian. {name} is the bard's name.
   The same story for both bards. */
const SCENES = {
  meadow: {
    freed: [
      ['g', 'Tick... tock... The buzzing is gone. I can hear my own clock again!'],
      ['g', 'I kept the beat of Melodia for a hundred years, until the Noise King jammed my gears.'],
      ['b', 'You were the Clockwork Conductor all along.'],
      ['g', 'Take the Song of Order, {name}. Remember: the beat never stops, so you never stop either.']
    ]
  },
  bamboo: {
    arrive: [
      ['n', 'A little boat drifts into the Bamboo Isles. The lanterns glow, but the wind chimes hang still.'],
      ['g', 'Five notes... I used to sing with only five notes. Now I hear nothing but static.'],
      ['b', 'Who said that? I will bring your song back, one phrase at a time.'],
      ['n', 'New here: the keys of G and F, and quick eighth notes. Read them lightly, like leaves on the wind.']
    ],
    freed: [
      ['g', 'My nine tails feel light again! The static is gone.'],
      ['g', 'The Song of Wind is yours, little bard. Five notes can make a whole world of music.'],
      ['b', 'Thank you, Kitsune. On to the next land!']
    ]
  },
  neon: {
    arrive: [
      ['n', 'Rain falls on Neon Alley. Every club is dark and every sign is buzzing.'],
      ['g', 'Hoo... who stole my swing? The beat goes stiff and straight, like a march.'],
      ['b', 'Then let us make it bounce again.'],
      ['n', 'New here: swing eighths go long-short, long-short. Play, then let the band answer you.']
    ],
    freed: [
      ['g', 'Now THAT swings! Long-short, long-short. My feathers are tapping.'],
      ['g', 'Take the Song of Swing, {name}. Trade solos with the band any time.'],
      ['b', 'Yes! Maestro Moonlight is back on stage.']
    ]
  },
  coast: {
    arrive: [
      ['n', 'Carnival Coast should be dancing, but the drums on the beach are silent.'],
      ['g', 'The tide stopped... the rhythm stopped... SPLASH!'],
      ['b', 'Hold still, Coral Dragon. I can hear the rhythm under all that noise.'],
      ['n', 'New here: more keys, minor keys, dotted notes, rests and sharps or flats inside the bar. Read every sign.']
    ],
    freed: [
      ['g', 'The waves are dancing again! Thank you, bard.'],
      ['g', 'The Song of Rhythm is yours. Watch the dots and the rests: the sea is full of surprises.'],
      ['b', 'Four guardians freed. The Noise King must be getting nervous.']
    ]
  },
  volcano: {
    arrive: [
      ['n', 'Volcano Stage rumbles. Someone has turned every amp as loud as it goes.'],
      ['g', 'LOUDER! LOUDER! ...Wait. I cannot hear the music any more.'],
      ['b', 'Music is not only loud. I will show you.'],
      ['n', 'New here: the next phrase appears while you are still playing. Keep your eyes one step ahead.']
    ],
    freed: [
      ['g', 'My ears ring with music now, not noise. What a show!'],
      ['g', 'Take the Song of Fire. Read ahead, and nothing can catch you by surprise.'],
      ['b', 'Rock on, Magma Titan!']
    ]
  },
  frost: {
    arrive: [
      ['n', 'Snow covers Frost Cathedral. The great organ plays one low, frozen note, over and over.'],
      ['g', 'My left hand... it has forgotten the bass line.'],
      ['b', 'Then my left hand will remember it for you.'],
      ['n', 'New here: the bass clef. Low notes for the left hand, read from the bottom line up.']
    ],
    freed: [
      ['g', 'The ice is melting from my pipes! Listen to the low notes ring.'],
      ['g', 'The Song of Depth is yours, {name}. The bass is the floor every song stands on.'],
      ['b', 'Only two lands left.']
    ]
  },
  arcade: {
    arrive: [
      ['n', 'Starlight Arcade blinks and beeps. GAME OVER signs flash on every screen.'],
      ['g', 'ERROR. HARMONY NOT FOUND. TWO HANDS REQUIRED.'],
      ['b', 'Two hands, one song. Let us play.'],
      ['n', 'New here: the grand staff. Treble clef for the right hand and bass clef for the left, both at once.']
    ],
    freed: [
      ['g', 'HARMONY RESTORED. SYSTEMS SINGING. THANK YOU, PLAYER ONE.'],
      ['g', 'The Song of Harmony is yours. Both hands together: that is how big music is made.'],
      ['b', 'Every guardian is free. Only the Noise King is left.']
    ]
  },
  castle: {
    arrive: [
      ['n', 'At last: the Noise King\'s Castle. Every stolen song echoes somewhere inside.'],
      ['g', 'So the little bard made it all the way here. My noise will drown out every note you play!'],
      ['b', 'Every guardian is singing again. You are the last one, Noise King.'],
      ['n', 'The music never stops here: the staff scrolls past the blue line. Read ahead and keep going.']
    ],
    freed: [
      ['g', 'The noise... it is fading. It was so lonely in here, with only my own racket.'],
      ['g', 'I just wanted someone to hear me.'],
      ['b', 'Then play with us. Music is better together.'],
      ['n', 'The Noise King smiles for the first time in a hundred years, and hums along.']
    ]
  }
};

const Scene = {
  /* lines: the talk; opts: { w (world), freed (guardian shown freed, not shadowed) }; done: what comes after */
  play(lines, opts, done) {
    if (!lines || !lines.length) { done && done(); return; }
    const w = opts.w, g = w.nodes.find(n => n.boss), gid = g && g.enemy, area = w.areas[opts.freed ? 2 : 0];
    let i = 0;
    UI.show(`<div class="screen scene${opts.freed ? ' freed' : ''}">
      <div class="topbar"><span class="area-name">${esc(w.name)}</span><button class="btn small ghost" id="scSkip">Skip</button></div>
      <div class="scene-stage"><div class="sc-por sc-bard">${heroSlot()}</div><div class="sc-por sc-guard">${gid ? monSlot(gid) : ''}</div></div>
      <div class="scene-box win" id="scBox"><div class="sc-name" id="scName"></div><p id="scText"></p><div class="row-end"><span class="dots" id="scDots"></span><button class="btn gold" id="scNext">Next</button></div></div>
    </div>`, 'scene');
    const bg = Assets.img('bg_' + area.bg) || (area.fb && Assets.img('bg_' + area.fb));
    if (bg) $('.scene').style.setProperty('--bg', `url("${bg}")`);
    const name = { n: '', b: Store.d.name, g: (ENEMIES[gid] || {}).name || '' };
    const finish = () => { if (Scene.done) return; Scene.done = true; done && done(); };
    Scene.done = false;
    const show = () => {
      const [who, text] = lines[i];
      $('#scName').textContent = name[who]; $('#scName').style.display = who === 'n' ? 'none' : '';
      $('#scText').textContent = text.replace(/\{name\}/g, Store.d.name);
      $('#scBox').className = 'scene-box win who-' + who;
      $('.sc-bard').classList.toggle('talk', who === 'b'); $('.sc-guard').classList.toggle('talk', who === 'g');
      $('#scDots').innerHTML = lines.map((x, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
      $('#scNext').textContent = i < lines.length - 1 ? 'Next' : 'Continue';
    };
    const next = () => { Snd.fx('tap'); if (i < lines.length - 1) { i++; show(); } else finish(); };
    $('#scNext').onclick = e => { e.stopPropagation(); next(); };
    $('#scBox').onclick = () => next();
    $('#scSkip').onclick = () => { Snd.fx('tap'); finish(); };
    show();
  },
  seen(wid, part) { const c = Store.d.chapters = Store.d.chapters || {}; return !!(c[wid] && c[wid][part]); },
  mark(wid, part) { const c = Store.d.chapters = Store.d.chapters || {}; c[wid] = Object.assign({}, c[wid], { [part]: true }); Store.save(); }
};
