/* ==== WORLDS: the data that makes the game. Each world: its genre, songs, areas, battles and boss ====
   A battle: { id, area, enemy, tier (notes dial 1..6), stage (gap ladder 1..5), bars (phrase length), density (0..1),
               bpm, hp, atk, x, y (map position, 1000x600) }
   Rule: a new world adds one gap stage or one note tier, never both at once. */
'use strict';
const ENEMIES = {
  slime: { name: 'Static Slime', spr: 'slime', kind: 'blob', c1: '#7bd389', c2: '#2d6a4f' },
  beetle: { name: 'Buzz Beetle', spr: 'beetle', kind: 'bug', c1: '#d4a373', c2: '#6b4226' },
  toad: { name: 'Grumble Toad', spr: 'toad', kind: 'toad', c1: '#90be6d', c2: '#f9c74f' },
  bat: { name: 'Clatter Bat', spr: 'bat', kind: 'bat', c1: '#6c5ce7', c2: '#2d2a55' },
  moth: { name: 'Mute Moth', spr: 'moth', kind: 'bug', c1: '#c8b6ff', c2: '#f1e6ff' },
  wolf: { name: 'Rattle Wolf', spr: 'wolf', kind: 'beast', c1: '#8d99ae', c2: '#2b2d42' },
  crab: { name: 'Crackle Crab', spr: 'crab', kind: 'crab', c1: '#e76f51', c2: '#f4a261' },
  golem: { name: 'Echo Golem', spr: 'golem', kind: 'golem', c1: '#6c757d', c2: '#adb5bd' },
  wyrm: { name: 'Feedback Wyrm', spr: 'wyrm', kind: 'wyrm', c1: '#2a9d8f', c2: '#e9c46a' },
  conductor: { name: 'The Clockwork Conductor', spr: 'conductor', fallback: 'golem', kind: 'golem', c1: '#b08d57', c2: '#4a3a2a' },
  king: { name: 'The Noise King', spr: 'king', kind: 'king', c1: '#4a1942', c2: '#ff006e' },
  // Bamboo Isles
  kappa: { name: 'Clatter Kappa', spr: 'kappa', fallback: 'toad', filter: 'hue-rotate(70deg) saturate(1.3)', kind: 'toad', c1: '#5fb7a0', c2: '#2f6d5f' },
  dragonfly: { name: 'Drone Dragonfly', spr: 'dragonfly', fallback: 'moth', filter: 'hue-rotate(110deg) saturate(1.6)', kind: 'bug', c1: '#8ad1e8', c2: '#2e6f8e' },
  oni: { name: 'Rumble Oni', spr: 'oni', fallback: 'golem', filter: 'sepia(.7) hue-rotate(-40deg) saturate(3)', kind: 'golem', c1: '#e0574a', c2: '#7a2a24' },
  kitsune: { name: 'The Static Kitsune', spr: 'kitsune', fallback: 'wolf', filter: 'sepia(.8) hue-rotate(-15deg) saturate(3) brightness(1.1)', kind: 'beast', c1: '#f2a541', c2: '#fff1dc' },
  // Neon Alley
  scatcat: { name: 'Scat Cat', spr: 'scatcat', fallback: 'wolf', filter: 'hue-rotate(240deg) saturate(1.8)', kind: 'beast', c1: '#9b6ef3', c2: '#2a1b4d' },
  pigeon: { name: 'Static Pigeon', spr: 'pigeon', fallback: 'bat', filter: 'hue-rotate(170deg) saturate(.7) brightness(1.2)', kind: 'bat', c1: '#9aa7b8', c2: '#3a4352' },
  rat: { name: 'Neon Rat', spr: 'rat', fallback: 'beetle', filter: 'hue-rotate(260deg) saturate(2)', kind: 'bug', c1: '#ff5ec4', c2: '#4a1d47' },
  owl: { name: 'Maestro Moonlight', spr: 'owl', fallback: 'moth', filter: 'hue-rotate(190deg) brightness(.85) saturate(1.5)', kind: 'bug', c1: '#3c5bd6', c2: '#ffd166' },
  // Carnival Coast
  parrot: { name: 'Squawk Parrot', spr: 'parrot', fallback: 'bat', filter: 'hue-rotate(300deg) saturate(2.4)', kind: 'bat', c1: '#ff4d4d', c2: '#2fbf71' },
  jelly: { name: 'Jangle Jelly', spr: 'jelly', fallback: 'slime', filter: 'hue-rotate(200deg) saturate(1.4) brightness(1.15)', kind: 'blob', c1: '#7fd3ff', c2: '#3a6fd8' },
  maracacrab: { name: 'Maraca Crab', spr: 'maracacrab', fallback: 'crab', filter: 'hue-rotate(35deg) saturate(1.5)', kind: 'crab', c1: '#f4c542', c2: '#c0602a' },
  coraldragon: { name: 'The Coral Dragon', spr: 'coraldragon', fallback: 'wyrm', filter: 'hue-rotate(290deg) saturate(1.8)', kind: 'wyrm', c1: '#ff7aa8', c2: '#ffd1a3' },
  // Volcano Stage
  imp: { name: 'Ember Imp', spr: 'imp', fallback: 'beetle', filter: 'sepia(.6) hue-rotate(-30deg) saturate(4)', kind: 'bug', c1: '#ff6b2c', c2: '#5a1a0a' },
  snail: { name: 'Speaker Snail', spr: 'snail', fallback: 'toad', filter: 'hue-rotate(280deg) saturate(1.2) brightness(.9)', kind: 'toad', c1: '#8a7a9a', c2: '#3a2f45' },
  drake: { name: 'Distortion Drake', spr: 'drake', fallback: 'wyrm', filter: 'hue-rotate(320deg) saturate(2.2) brightness(.9)', kind: 'wyrm', c1: '#d6333a', c2: '#ffb347' },
  titan: { name: 'The Magma Titan', spr: 'titan', fallback: 'golem', filter: 'sepia(.9) hue-rotate(-35deg) saturate(4) brightness(.9)', kind: 'golem', c1: '#3b2a2a', c2: '#ff7a1a' },
  // Frost Cathedral
  icicle: { name: 'Icicle Imp', spr: 'icicle', fallback: 'slime', filter: 'hue-rotate(150deg) saturate(.8) brightness(1.3)', kind: 'blob', c1: '#bfe9ff', c2: '#5a9bd4' },
  frostowl: { name: 'Frost Owl', spr: 'frostowl', fallback: 'moth', filter: 'hue-rotate(160deg) saturate(.6) brightness(1.25)', kind: 'bug', c1: '#e8f4ff', c2: '#6fa8dc' },
  gargoyle: { name: 'Bell Gargoyle', spr: 'gargoyle', fallback: 'golem', filter: 'hue-rotate(190deg) saturate(.8)', kind: 'golem', c1: '#7d8fa6', c2: '#2e3a4d' },
  organist: { name: 'The Frozen Organist', spr: 'organist', fallback: 'king', filter: 'hue-rotate(180deg) saturate(.9) brightness(1.15)', kind: 'king', c1: '#9fd6ff', c2: '#e8f6ff' },
  // Starlight Arcade
  glitch: { name: 'Glitch Bug', spr: 'glitch', fallback: 'beetle', filter: 'hue-rotate(150deg) saturate(2.5)', kind: 'bug', c1: '#2ee6a6', c2: '#0b4d3a' },
  bitbat: { name: 'Bit Bat', spr: 'bitbat', fallback: 'bat', filter: 'hue-rotate(80deg) saturate(2.2)', kind: 'bat', c1: '#a6ff4d', c2: '#2a4d0b' },
  robo: { name: 'Robo Rook', spr: 'robo', fallback: 'golem', filter: 'hue-rotate(80deg) saturate(1.6) brightness(1.1)', kind: 'golem', c1: '#9fb4c7', c2: '#3a4a5a' },
  mecha: { name: 'The Mecha Maestro', spr: 'mecha', fallback: 'king', filter: 'hue-rotate(80deg) saturate(1.8)', kind: 'king', c1: '#5fd3ff', c2: '#ffe14d' },
  // Noise King's Castle
  knight: { name: 'Static Knight', spr: 'knight', fallback: 'golem', filter: 'hue-rotate(250deg) saturate(1.8) brightness(.8)', kind: 'golem', c1: '#5a3a7a', c2: '#c9a0ff' },
  wyvern: { name: 'Feedback Wyvern', spr: 'wyvern', fallback: 'wyrm', filter: 'hue-rotate(240deg) saturate(1.5) brightness(.8)', kind: 'wyrm', c1: '#6a2a8a', c2: '#ff5ec4' },
  specter: { name: 'Noise Specter', spr: 'specter', fallback: 'moth', filter: 'hue-rotate(250deg) grayscale(.3) brightness(.8)', kind: 'bug', c1: '#4a3a6a', c2: '#b9a0ff' }
};
/* map layouts (1000x600) for worlds without a painted map: 3 areas of 3, then the guardian */
const LAYOUTS = [
  [[90, 500], [210, 430], [300, 330], [420, 420], [520, 330], [600, 220], [700, 300], [800, 380], [890, 280], [860, 110]],
  [[80, 150], [200, 230], [310, 160], [420, 260], [520, 360], [450, 480], [600, 520], [720, 430], [840, 500], [910, 320]],
  [[100, 320], [220, 420], [330, 330], [430, 200], [540, 130], [650, 220], [720, 360], [820, 450], [910, 370], [870, 170]]
];
/* a world's 10 battles from a compact list: [enemy, bars, density, bpm] x 9 and the guardian */
function nodesOf(prefix, layout, tier, stage, list, boss) {
  const L = LAYOUTS[layout];
  const out = list.map((b, i) => ({ id: prefix + (i + 1), area: Math.floor(i / 3), enemy: b[0], tier: b[4] || tier, stage: b[5] || stage, bars: b[1], density: b[2], bpm: b[3], hp: 1 + (i % 3) * 0.12, atk: 6 + i, x: L[i][0], y: L[i][1] }));
  out.push(Object.assign({ id: prefix + '_boss', area: 2, boss: true, tier, stage, hp: 1.6, atk: 16, x: L[9][0], y: L[9][1] }, boss));
  return out;
}

const WORLDS = [
  { id: 'meadow', name: 'Melody Meadow', genre: 'Classical', lesson: 'Clean reading on a steady beat', style: 'classical',
    songs: { battle: 'meadow_battle', boss: 'meadow_boss' }, map: 'map', color: '#6ab04c',
    guardian: { name: 'the Clockwork Conductor', song: 'the Song of Order', spell: 'Steady Beat' },
    areas: [{ name: 'Whispering Meadow', bg: 'meadow' }, { name: 'Echo Woods', bg: 'woods' }, { name: 'Crystal Caverns', bg: 'caves' }],
    nodes: [
      { id: 'm1', area: 0, enemy: 'slime', tier: 1, stage: 1, bars: 1, density: 0.2, bpm: 72, hp: 0.8, atk: 5, x: 90, y: 520 },
      { id: 'm2', area: 0, enemy: 'beetle', tier: 1, stage: 1, bars: 1, density: 0.4, bpm: 72, hp: 1, atk: 6, x: 230, y: 470 },
      { id: 'm3', area: 0, enemy: 'toad', tier: 1, stage: 1, bars: 2, density: 0.35, bpm: 76, hp: 1.2, atk: 7, x: 330, y: 380 },
      { id: 'w1', area: 1, enemy: 'bat', tier: 2, stage: 1, bars: 1, density: 0.4, bpm: 76, hp: 1, atk: 8, x: 450, y: 450 },
      { id: 'w2', area: 1, enemy: 'moth', tier: 2, stage: 1, bars: 2, density: 0.45, bpm: 80, hp: 1.1, atk: 9, x: 560, y: 380 },
      { id: 'w3', area: 1, enemy: 'wolf', tier: 2, stage: 2, bars: 1, density: 0.45, bpm: 80, hp: 1.2, atk: 10, x: 520, y: 260 },
      { id: 'c1', area: 2, enemy: 'crab', tier: 2, stage: 2, bars: 2, density: 0.45, bpm: 80, hp: 1.1, atk: 11, x: 660, y: 200 },
      { id: 'c2', area: 2, enemy: 'golem', tier: 2, stage: 2, bars: 2, density: 0.55, bpm: 84, hp: 1.2, atk: 12, x: 790, y: 270 },
      { id: 'c3', area: 2, enemy: 'wyrm', tier: 2, stage: 2, bars: 2, density: 0.65, bpm: 84, hp: 1.3, atk: 13, x: 890, y: 190 },
      { id: 'meadow_boss', area: 2, enemy: 'conductor', boss: true, tier: 2, stage: 2, bars: 2, density: 0.6, bpm: 88, hp: 1.6, atk: 14, x: 800, y: 80 }
    ] },
  { id: 'bamboo', name: 'Bamboo Isles', genre: 'Japanese fusion', lesson: 'Pentatonic tunes in G and F, eighth notes', style: 'pentatonic',
    songs: { battle: 'bamboo_battle', boss: 'bamboo_boss' }, map: 'map_bamboo', color: '#3fae8c',
    guardian: { name: 'the Kitsune of the Koto', song: 'the Song of Wind', spell: 'Pentatonic Breeze' },
    areas: [{ name: 'Lantern Shore', bg: 'bamboo1', fb: 'meadow', filter: 'hue-rotate(-25deg) saturate(1.2)' }, { name: 'Bamboo Grove', bg: 'bamboo2', fb: 'woods', filter: 'hue-rotate(15deg) saturate(1.3) brightness(1.1)' }, { name: 'Moonlit Shrine', bg: 'bamboo3', fb: 'caves', filter: 'hue-rotate(-40deg) saturate(1.2)' }],
    nodes: nodesOf('b', 1, 3, 2, [['kappa', 1, 0.35, 80], ['dragonfly', 1, 0.5, 80], ['oni', 2, 0.4, 84], ['kappa', 2, 0.5, 84], ['dragonfly', 2, 0.55, 88], ['oni', 2, 0.6, 88], ['kappa', 2, 0.6, 90], ['dragonfly', 4, 0.5, 90], ['oni', 4, 0.6, 92]],
      { enemy: 'kitsune', bars: 2, density: 0.65, bpm: 96 }) },
  { id: 'neon', name: 'Neon Alley', genre: 'Jazz', lesson: 'Swing eighths and trading with the band', style: 'jazz',
    songs: { battle: 'jazz_battle', boss: 'jazz_boss' }, map: 'map_neon', color: '#7b5cff',
    guardian: { name: 'Maestro Moonlight', song: 'the Song of Swing', spell: 'Swing Step' },
    areas: [{ name: 'Rain Street', bg: 'neon1', fb: 'castle', filter: 'hue-rotate(200deg) saturate(1.4)' }, { name: 'Velvet Club', bg: 'neon2', fb: 'caves', filter: 'hue-rotate(60deg) saturate(1.6)' }, { name: 'Rooftop Moon', bg: 'neon3', fb: 'castle', filter: 'hue-rotate(230deg) brightness(1.1)' }],
    nodes: nodesOf('n', 2, 3, 3, [['scatcat', 2, 0.35, 92], ['pigeon', 2, 0.45, 92], ['rat', 2, 0.5, 96], ['scatcat', 2, 0.5, 96], ['pigeon', 2, 0.55, 100], ['rat', 2, 0.6, 100], ['scatcat', 2, 0.6, 100], ['pigeon', 2, 0.65, 104], ['rat', 2, 0.65, 104]],
      { enemy: 'owl', bars: 4, density: 0.6, bpm: 104 }) },
  { id: 'coast', name: 'Carnival Coast', genre: 'Latin', lesson: 'More keys, minor keys, dotted notes, rests and accidentals', style: 'latin',
    songs: { battle: 'latin_battle', boss: 'latin_boss' }, map: 'map_coast', color: '#ff8c42',
    guardian: { name: 'the Coral Dragon', song: 'the Song of Rhythm', spell: 'Syncopation Splash' },
    areas: [{ name: 'Sunset Beach', bg: 'coast1', fb: 'meadow', filter: 'hue-rotate(-60deg) saturate(1.5) brightness(1.1)' }, { name: 'Market Plaza', bg: 'coast2', fb: 'meadow', filter: 'sepia(.5) hue-rotate(-20deg) saturate(1.6)' }, { name: 'Coral Reef', bg: 'coast3', fb: 'caves', filter: 'hue-rotate(160deg) saturate(1.5) brightness(1.2)' }],
    nodes: nodesOf('c', 0, 4, 3, [['parrot', 2, 0.4, 88], ['jelly', 2, 0.45, 88], ['maracacrab', 2, 0.5, 92], ['parrot', 2, 0.5, 92], ['jelly', 2, 0.55, 96], ['maracacrab', 2, 0.6, 96], ['parrot', 2, 0.6, 96], ['jelly', 2, 0.65, 100], ['maracacrab', 2, 0.65, 100]],
      { enemy: 'coraldragon', bars: 4, density: 0.6, bpm: 104 }) },
  { id: 'volcano', name: 'Volcano Stage', genre: 'Rock', lesson: 'Read ahead: the next phrase shows up while you play', style: 'rock',
    songs: { battle: 'rock_battle', boss: 'rock_boss' }, map: 'map_volcano', color: '#e5383b',
    guardian: { name: 'the Magma Titan', song: 'the Song of Fire', spell: 'Power Chord' },
    areas: [{ name: 'Ash Road', bg: 'volcano1', fb: 'castle', filter: 'hue-rotate(40deg) saturate(1.4)' }, { name: 'Lava Falls', bg: 'volcano2', fb: 'caves', filter: 'hue-rotate(110deg) saturate(1.8)' }, { name: 'Crater Stage', bg: 'volcano3', fb: 'castle', filter: 'hue-rotate(20deg) saturate(1.8) brightness(1.1)' }],
    nodes: nodesOf('v', 1, 4, 4, [['imp', 1, 0.45, 96], ['snail', 2, 0.4, 96], ['drake', 2, 0.45, 100], ['imp', 2, 0.5, 100], ['snail', 2, 0.55, 104], ['drake', 2, 0.55, 104], ['imp', 2, 0.6, 108], ['snail', 2, 0.6, 108], ['drake', 2, 0.65, 112]],
      { enemy: 'titan', bars: 2, density: 0.7, bpm: 116 }) },
  { id: 'frost', name: 'Frost Cathedral', genre: 'Baroque', lesson: 'The left hand reads the bass clef', style: 'baroque',
    songs: { battle: 'baroque_battle', boss: 'baroque_boss' }, map: 'map_frost', color: '#8ecae6',
    guardian: { name: 'the Frozen Organist', song: 'the Song of Depth', spell: 'Bass Line' },
    areas: [{ name: 'Snow Steps', bg: 'frost1', fb: 'meadow', filter: 'hue-rotate(160deg) saturate(.5) brightness(1.35)' }, { name: 'Organ Hall', bg: 'frost2', fb: 'castle', filter: 'hue-rotate(170deg) saturate(.8) brightness(1.3)' }, { name: 'Bell Tower', bg: 'frost3', fb: 'caves', filter: 'hue-rotate(180deg) saturate(.6) brightness(1.4)' }],
    nodes: nodesOf('f', 2, 5, 4, [['icicle', 1, 0.35, 80], ['frostowl', 1, 0.45, 80], ['gargoyle', 2, 0.4, 84], ['icicle', 2, 0.45, 84], ['frostowl', 2, 0.5, 88], ['gargoyle', 2, 0.55, 88], ['icicle', 2, 0.55, 92], ['frostowl', 2, 0.6, 92], ['gargoyle', 2, 0.6, 96]],
      { enemy: 'organist', bars: 2, density: 0.6, bpm: 100 }) },
  { id: 'arcade', name: 'Starlight Arcade', genre: 'Chiptune', lesson: 'Both hands together on the grand staff', style: 'chip',
    songs: { battle: 'chip_battle', boss: 'chip_boss' }, map: 'map_arcade', color: '#2ee6a6',
    guardian: { name: 'the Mecha Maestro', song: 'the Song of Harmony', spell: 'Two-Hand Chord' },
    areas: [{ name: 'Pixel Plains', bg: 'arcade1', fb: 'meadow', filter: 'hue-rotate(90deg) saturate(1.8)' }, { name: 'Circuit City', bg: 'arcade2', fb: 'castle', filter: 'hue-rotate(130deg) saturate(2)' }, { name: 'Starship Deck', bg: 'arcade3', fb: 'caves', filter: 'hue-rotate(260deg) saturate(1.5) brightness(1.1)' }],
    nodes: nodesOf('a', 0, 6, 4, [['glitch', 1, 0.35, 76], ['bitbat', 1, 0.45, 76], ['robo', 2, 0.35, 80], ['glitch', 2, 0.4, 80], ['bitbat', 2, 0.45, 84], ['robo', 2, 0.5, 84], ['glitch', 2, 0.5, 88], ['bitbat', 2, 0.55, 88], ['robo', 2, 0.6, 92]],
      { enemy: 'mecha', bars: 2, density: 0.6, bpm: 96 }) },
  { id: 'castle', name: "Noise King's Castle", genre: 'Everything', lesson: 'The scrolling chart: read ahead under pressure', style: 'classical',
    songs: { battle: 'castle_battle', boss: 'castle_boss' }, map: 'map_castle', color: '#9d4edd',
    guardian: { name: 'the Noise King', song: 'every Great Song', spell: 'The Grand Finale' },
    areas: [{ name: 'Castle Gate', bg: 'castle1', fb: 'castle', filter: 'none' }, { name: 'Hall of Echoes', bg: 'castle2', fb: 'castle', filter: 'hue-rotate(30deg) brightness(1.1)' }, { name: 'The Throne', bg: 'castle3', fb: 'castle', filter: 'hue-rotate(-20deg) saturate(1.4)' }],
    nodes: nodesOf('k', 2, 6, 5, [['knight', 2, 0.45, 88], ['wyvern', 2, 0.5, 88], ['specter', 2, 0.5, 92], ['knight', 2, 0.55, 92], ['wyvern', 2, 0.55, 96], ['specter', 2, 0.6, 96], ['knight', 2, 0.6, 100], ['wyvern', 2, 0.65, 100], ['specter', 2, 0.65, 100]],
      { enemy: 'king', bars: 2, density: 0.7, bpm: 104 }) }
];
const worldById = id => WORLDS.find(w => w.id === id) || WORLDS[0];
const worldIndex = id => Math.max(0, WORLDS.findIndex(w => w.id === id));
