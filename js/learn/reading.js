/* ==== READING: the two dials of a battle (level and hand) in words a child can read ==== */
'use strict';
const Reading = {
  level: () => Math.max(1, Math.min(6, (typeof Store !== 'undefined' && Store.d.read) || 1)),
  /* the level of the land where this bard starts: 1, or 3 when a strong reader began in Neon Alley */
  base() { const w = typeof WORLDS !== 'undefined' && typeof Store !== 'undefined' && Store.d.from && WORLDS.find(x => x.id === Store.d.from); return w && w.nodes[0].level || 1; },
  /* the dials of a battle for this bard. node.level is the dial for a beginner. The first land is played at the bard's own reading level,
     and the lands after it climb from there: all the way to 6, but no faster than there is room (a level 4 reader does not jump to 6 at once) */
  of(node) {
    const read = Reading.level(), old = node.level ? null : Composer.OLD[node.tier || 1], base = Reading.base(), up = (old ? old[0] : node.level) - base;
    const level = Math.max(1, Math.min(6, read + (up > 0 ? Math.round(up * Math.min(1, (6 - read) / Math.max(1, 4 - base))) : up)));
    let hand = node.hand || (old ? old[1] : 'R');
    if (hand === 'A' && read >= 3) hand = 'B';   // strong readers get both hands at once
    return { level, hand, meter: node.meter || 4, stage: node.stage || 1, bars: node.bars || 1, density: node.density === undefined ? 0.4 : node.density };
  },
  title: d => `Level ${d.level} · ${Composer.HANDS[d.hand].name}`,
  chips(d, key) {
    const out = [{ R: 'Treble clef', L: 'Bass clef', A: 'Hands take turns', B: 'Hands together' }[d.hand]];
    if (key && KEYS[key]) out.push(d.level <= 2 ? `${LETTERS[KEYS[key].l]}${KEYS[key].a < 0 ? ' flat' : ''} position` : keyLabel(key));
    const light = d.density !== undefined && d.density < 0.3 && d.level > 1;
    out.push(['Long and short notes', 'Eighth notes', 'Four eighth notes', 'Dots and rests', 'Off-beats', 'Fast notes'][d.level - 1 - (light ? 1 : 0)]);
    if (d.meter === 3) out.push('3 beats in a bar');
    return out;
  },
  NEWS: {
    treble: 'New: the treble clef. Your right hand reads it.',
    bass: 'New: the bass clef. The left hand reads it.',
    turns: 'New: two staves. Your hands take turns.',
    both: 'New: both hands play at the same time.',
    three: 'New: three beats in every bar.',
    swing: 'New: swing. Eighth notes go long, then short.',
    positions: 'New: your hand moves to new places, like G and F.',
    eighths: 'New: eighth notes. Two of them fit in one beat.',
    octave: 'New: a whole octave. Your hand can move now.',
    run4: 'New: four eighth notes in a row.',
    dots: 'New: dots and rests. Count the quiet parts too.',
    offbeat: 'New: notes that start between the beats.',
    sixteenth: 'New: very fast notes. Four of them fit in one beat.',
    minor: 'New: songs in minor keys. They sound a bit sad.',
    stage2: 'New: the music does not wait. Read during the count.',
    stage3: 'New: you and the band take turns.',
    stage4: 'New: the next line shows up while you play.',
    stage5: 'New: the music scrolls. Keep reading ahead.',
    bars2: 'New: two bars at a time.',
    bars4: 'New: four bars at a time.'
  },
  /* what a battle asks of the reader, most important first */
  features(world, node) {
    const d = Reading.of(node), f = [];
    f.push({ R: 'treble', L: 'bass', A: 'turns', B: 'both' }[d.hand]);
    if (d.meter === 3) f.push('three');
    if (world.style === 'jazz') f.push('swing');
    const full = d.density >= 0.3;
    if (d.level >= 2) { f.push('positions'); if (full) f.push('eighths'); }
    if (d.level >= 3) { f.push('octave'); if (full) f.push('run4'); }
    if (d.level >= 4) f.push('dots');
    if (d.level >= 5) f.push('offbeat');
    if (d.level >= 6) f.push('sixteenth');
    const song = typeof BAND_SONGS !== 'undefined' && BAND_SONGS[node.song || world.songs[node.boss ? 'boss' : 'battle']];
    if (song && song.mode === 'minor') f.push('minor');
    for (let s = 2; s <= d.stage; s++) if (s === d.stage) f.push('stage' + s);
    if (d.bars >= 2) f.push('bars' + d.bars);
    return f;
  },
  /* one short sentence about what is new in battle i of this land. Walks the whole road: each battle
     announces one thing at most, and a thing not yet announced waits for the next battle that has it */
  news(world, i) {
    const told = new Set();
    for (const w of WORLDS) for (let k = 0; k < w.nodes.length; k++) {
      const fresh = Reading.features(w, w.nodes[k]).find(x => !told.has(x));
      if (fresh) told.add(fresh);
      if (w === world && k === i) return fresh ? Reading.NEWS[fresh] : k === 0 ? `New land: ${w.name}. Its songs have their own sound.` : '';
    }
    return '';
  },
  /* should this note's name be printed? auto: until it was answered right 4 times */
  names(note) {
    const v = Store.d.names;
    if (v !== 'auto') return !!v;
    const r = Store.d.notes[typeof note === 'number' ? note : note.midi];
    return !r || (r[2] || 0) < 4;
  }
};
