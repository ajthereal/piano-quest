/* ==== WORLDS: the data that makes the game. Each world: its genre, songs, areas, battles and boss ====
   A battle: { id, area, enemy, level (1..6), hand ('R' 'L' 'A' 'B'), meter (4 or 3), stage (gap ladder 1..5),
               bars (phrase length), density (0..1), bpm, song? (its own tune), rank (XP only), hp, atk, x, y (map, 1000x600) }
   level and hand are for reading level 1; Reading.of(node) shifts them for stronger readers.
   Rule: a battle adds one new thing at most. */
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
/* a world's 10 battles from a compact list: [enemy, level and hand, bars, density, bpm, extra] x 9, then the guardian.
   all: what every battle of the land shares. tier = rank (the old name, still read by some screens) */
const dial = code => ({ level: +code[0], hand: code[1] });
const node = (rank, stage, o) => Object.assign({ meter: 4, stage, rank, tier: rank }, o);
function nodesOf(prefix, layout, rank, all, list, boss) {
  const L = LAYOUTS[layout];
  const out = list.map((b, i) => node(rank, all.stage, Object.assign({ id: prefix + (i + 1), area: Math.floor(i / 3), enemy: b[0], bars: b[2], density: b[3], bpm: b[4], hp: 1 + (i % 3) * 0.12, atk: 6 + i, x: L[i][0], y: L[i][1] }, all, dial(b[1]), b[5])));
  out.push(node(rank, all.stage, Object.assign({ id: prefix + '_boss', area: 2, boss: true, hp: 1.6, atk: 16, x: L[9][0], y: L[9][1] }, all, boss, dial(boss.code))));
  return out;
}
/* the meadow sits on its own painted map: [id, enemy, level and hand, bars, density, bpm, stage, hp, atk, x, y, extra] */
const meadow = list => list.map(([id, enemy, code, bars, density, bpm, stage, hp, atk, x, y, extra], i) =>
  node(i < 3 ? 1 : 2, stage, Object.assign({ id, area: Math.min(2, Math.floor(i / 3)), enemy, bars, density, bpm, hp, atk, x, y }, dial(code), extra)));
const WALTZ = { meter: 3, song: 'crystal_waltz' }, JAZZ_WALTZ = { meter: 3, song: 'rooftop_waltz' };

const WORLDS = [
  { id: 'meadow', name: 'Melody Meadow', genre: 'Classical', lesson: 'Right hand, left hand, taking turns, and three beats in a bar', style: 'classical',
    songs: { battle: 'meadow_battle', boss: 'meadow_boss' }, map: 'map', color: '#6ab04c',
    guardian: { name: 'the Clockwork Conductor', song: 'the Song of Order', spell: 'Steady Beat' },
    areas: [{ name: 'Whispering Meadow', bg: 'meadow' }, { name: 'Echo Woods', bg: 'woods' }, { name: 'Crystal Caverns', bg: 'caves' }],
    nodes: meadow([
      ['m1', 'slime', '1R', 1, 0.2, 72, 1, 0.8, 5, 90, 520, { secs: 58 }],
      ['m2', 'beetle', '1R', 2, 0.25, 72, 1, 1, 6, 230, 470, { secs: 78 }],
      ['m3', 'toad', '1R', 2, 0.35, 76, 1, 1.2, 7, 330, 380, { secs: 92 }],
      ['w1', 'bat', '1L', 1, 0.2, 72, 1, 1, 8, 450, 450],
      ['w2', 'moth', '1L', 2, 0.4, 76, 1, 1.1, 9, 560, 380],
      ['w3', 'wolf', '1A', 2, 0.35, 76, 1, 1.2, 10, 520, 260],
      ['c1', 'crab', '1R', 2, 0.3, 76, 1, 1.1, 11, 660, 200, WALTZ],
      ['c2', 'golem', '1L', 2, 0.4, 80, 2, 1.2, 12, 790, 270, WALTZ],
      ['c3', 'wyrm', '1A', 2, 0.5, 80, 2, 1.3, 13, 890, 190, WALTZ],
      ['meadow_boss', 'conductor', '1A', 2, 0.6, 84, 2, 1.6, 14, 800, 80, { boss: true }]
    ]) },
  { id: 'bamboo', name: 'Bamboo Isles', genre: 'Japanese fusion', lesson: 'Your hand moves to G and F, and eighth notes', style: 'pentatonic',
    songs: { battle: 'bamboo_battle', boss: 'bamboo_boss' }, map: 'map_bamboo', color: '#3fae8c',
    guardian: { name: 'the Kitsune of the Koto', song: 'the Song of Wind', spell: 'Pentatonic Breeze' },
    areas: [{ name: 'Lantern Shore', bg: 'bamboo1', fb: 'meadow', filter: 'hue-rotate(-25deg) saturate(1.2)' }, { name: 'Bamboo Grove', bg: 'bamboo2', fb: 'woods', filter: 'hue-rotate(15deg) saturate(1.3) brightness(1.1)' }, { name: 'Moonlit Shrine', bg: 'bamboo3', fb: 'caves', filter: 'hue-rotate(-40deg) saturate(1.2)' }],
    nodes: nodesOf('b', 1, 3, { stage: 2 }, [
      ['kappa', '2R', 1, 0.25, 76],
      ['dragonfly', '2R', 1, 0.45, 76],
      ['oni', '2L', 1, 0.35, 80],
      ['kappa', '2L', 2, 0.45, 80],
      ['dragonfly', '2A', 2, 0.4, 84],
      ['oni', '2A', 2, 0.5, 84],
      ['kappa', '2R', 2, 0.6, 88],
      ['dragonfly', '2L', 2, 0.6, 88],
      ['oni', '2A', 4, 0.5, 88]
    ], { enemy: 'kitsune', code: '2A', bars: 2, density: 0.65, bpm: 92 }) },
  { id: 'neon', name: 'Neon Alley', genre: 'Jazz', lesson: 'A whole octave, swing, and a jazz waltz', style: 'jazz',
    songs: { battle: 'jazz_battle', boss: 'jazz_boss' }, map: 'map_neon', color: '#7b5cff',
    guardian: { name: 'Maestro Moonlight', song: 'the Song of Swing', spell: 'Swing Step' },
    areas: [{ name: 'Rain Street', bg: 'neon1', fb: 'castle', filter: 'hue-rotate(200deg) saturate(1.4)' }, { name: 'Velvet Club', bg: 'neon2', fb: 'caves', filter: 'hue-rotate(60deg) saturate(1.6)' }, { name: 'Rooftop Moon', bg: 'neon3', fb: 'castle', filter: 'hue-rotate(230deg) brightness(1.1)' }],
    nodes: nodesOf('n', 2, 3, { stage: 3 }, [
      ['scatcat', '3R', 1, 0.25, 84, { stage: 2 }],
      ['pigeon', '3R', 2, 0.4, 88, { stage: 2 }],
      ['rat', '3L', 2, 0.4, 88],
      ['scatcat', '3L', 2, 0.5, 92],
      ['pigeon', '3A', 2, 0.45, 92],
      ['rat', '3A', 2, 0.55, 96],
      ['scatcat', '3R', 2, 0.4, 92, JAZZ_WALTZ],
      ['pigeon', '3L', 2, 0.45, 92, JAZZ_WALTZ],
      ['rat', '3A', 2, 0.55, 96, JAZZ_WALTZ]
    ], { enemy: 'owl', code: '3A', bars: 4, density: 0.6, bpm: 100 }) },
  { id: 'coast', name: 'Carnival Coast', genre: 'Latin', lesson: 'Minor keys, dots, rests, sharps and flats', style: 'latin',
    songs: { battle: 'latin_battle', boss: 'latin_boss' }, map: 'map_coast', color: '#ff8c42',
    guardian: { name: 'the Coral Dragon', song: 'the Song of Rhythm', spell: 'Syncopation Splash' },
    areas: [{ name: 'Sunset Beach', bg: 'coast1', fb: 'meadow', filter: 'hue-rotate(-60deg) saturate(1.5) brightness(1.1)' }, { name: 'Market Plaza', bg: 'coast2', fb: 'meadow', filter: 'sepia(.5) hue-rotate(-20deg) saturate(1.6)' }, { name: 'Coral Reef', bg: 'coast3', fb: 'caves', filter: 'hue-rotate(160deg) saturate(1.5) brightness(1.2)' }],
    nodes: nodesOf('c', 0, 4, { stage: 3 }, [
      ['parrot', '4R', 2, 0.35, 84],
      ['jelly', '4R', 2, 0.45, 84],
      ['maracacrab', '4L', 2, 0.45, 88],
      ['parrot', '4L', 2, 0.5, 88],
      ['jelly', '4A', 2, 0.5, 92],
      ['maracacrab', '4A', 2, 0.55, 92],
      ['parrot', '4R', 2, 0.6, 96],
      ['jelly', '4L', 2, 0.6, 96],
      ['maracacrab', '4A', 2, 0.65, 96]
    ], { enemy: 'coraldragon', code: '4A', bars: 4, density: 0.6, bpm: 100 }) },
  { id: 'volcano', name: 'Volcano Stage', genre: 'Rock', lesson: 'Read ahead: the next phrase shows up while you play', style: 'rock',
    songs: { battle: 'rock_battle', boss: 'rock_boss' }, map: 'map_volcano', color: '#e5383b',
    guardian: { name: 'the Magma Titan', song: 'the Song of Fire', spell: 'Power Chord' },
    areas: [{ name: 'Ash Road', bg: 'volcano1', fb: 'castle', filter: 'hue-rotate(40deg) saturate(1.4)' }, { name: 'Lava Falls', bg: 'volcano2', fb: 'caves', filter: 'hue-rotate(110deg) saturate(1.8)' }, { name: 'Crater Stage', bg: 'volcano3', fb: 'castle', filter: 'hue-rotate(20deg) saturate(1.8) brightness(1.1)' }],
    nodes: nodesOf('v', 1, 4, { stage: 4 }, [
      ['imp', '4R', 1, 0.35, 88],
      ['snail', '4R', 2, 0.4, 92],
      ['drake', '4L', 2, 0.45, 96],
      ['imp', '4L', 2, 0.5, 96],
      ['snail', '4A', 2, 0.55, 100],
      ['drake', '4A', 2, 0.55, 100],
      ['imp', '4R', 2, 0.6, 104],
      ['snail', '4L', 2, 0.6, 104],
      ['drake', '4A', 2, 0.65, 108]
    ], { enemy: 'titan', code: '4A', bars: 2, density: 0.7, bpm: 112 }) },
  { id: 'frost', name: 'Frost Cathedral', genre: 'Baroque', lesson: 'Both hands together, slowly, mostly in three', style: 'baroque',
    songs: { battle: 'baroque_battle', boss: 'baroque_boss' }, map: 'map_frost', color: '#8ecae6',
    guardian: { name: 'the Frozen Organist', song: 'the Song of Depth', spell: 'Bass Line' },
    areas: [{ name: 'Snow Steps', bg: 'frost1', fb: 'meadow', filter: 'hue-rotate(160deg) saturate(.5) brightness(1.35)' }, { name: 'Organ Hall', bg: 'frost2', fb: 'castle', filter: 'hue-rotate(170deg) saturate(.8) brightness(1.3)' }, { name: 'Bell Tower', bg: 'frost3', fb: 'caves', filter: 'hue-rotate(180deg) saturate(.6) brightness(1.4)' }],
    nodes: nodesOf('f', 2, 5, { stage: 2, meter: 3 }, [
      ['icicle', '1B', 1, 0.25, 72, { stage: 1 }],
      ['frostowl', '1B', 1, 0.4, 72, { stage: 1 }],
      ['gargoyle', '1B', 2, 0.35, 76],
      ['icicle', '2B', 2, 0.4, 76],
      ['frostowl', '2B', 2, 0.45, 80],
      ['gargoyle', '2B', 2, 0.5, 80],
      ['icicle', '3B', 2, 0.5, 84],
      ['frostowl', '3B', 2, 0.55, 84],
      ['gargoyle', '3B', 2, 0.6, 88]
    ], { enemy: 'organist', code: '2B', meter: 4, bars: 2, density: 0.55, bpm: 84 }) },
  { id: 'arcade', name: 'Starlight Arcade', genre: 'Chiptune', lesson: 'Both hands together, and the left hand moves', style: 'chip',
    songs: { battle: 'chip_battle', boss: 'chip_boss' }, map: 'map_arcade', color: '#2ee6a6',
    guardian: { name: 'the Mecha Maestro', song: 'the Song of Harmony', spell: 'Two-Hand Chord' },
    areas: [{ name: 'Pixel Plains', bg: 'arcade1', fb: 'meadow', filter: 'hue-rotate(90deg) saturate(1.8)' }, { name: 'Circuit City', bg: 'arcade2', fb: 'castle', filter: 'hue-rotate(130deg) saturate(2)' }, { name: 'Starship Deck', bg: 'arcade3', fb: 'caves', filter: 'hue-rotate(260deg) saturate(1.5) brightness(1.1)' }],
    nodes: nodesOf('a', 0, 6, { stage: 3 }, [
      ['glitch', '2B', 2, 0.25, 72],
      ['bitbat', '2B', 2, 0.3, 72],
      ['robo', '2B', 2, 0.35, 76],
      ['glitch', '3B', 2, 0.4, 76],
      ['bitbat', '3B', 2, 0.45, 80],
      ['robo', '3B', 2, 0.5, 80],
      ['glitch', '3B', 2, 0.5, 84],
      ['bitbat', '3B', 2, 0.55, 84],
      ['robo', '3B', 2, 0.6, 88]
    ], { enemy: 'mecha', code: '3B', bars: 2, density: 0.6, bpm: 92, ease: 0.85 }) },
  { id: 'castle', name: "Noise King's Castle", genre: 'Everything', lesson: 'The scrolling chart: read ahead under pressure', style: 'classical',
    songs: { battle: 'castle_battle', boss: 'castle_boss' }, map: 'map_castle', color: '#9d4edd',
    guardian: { name: 'the Noise King', song: 'every Great Song', spell: 'The Grand Finale' },
    areas: [{ name: 'Castle Gate', bg: 'castle1', fb: 'castle', filter: 'none' }, { name: 'Hall of Echoes', bg: 'castle2', fb: 'castle', filter: 'hue-rotate(30deg) brightness(1.1)' }, { name: 'The Throne', bg: 'castle3', fb: 'castle', filter: 'hue-rotate(-20deg) saturate(1.4)' }],
    nodes: nodesOf('k', 2, 6, { stage: 5 }, [
      ['knight', '3B', 2, 0.45, 80],
      ['wyvern', '3B', 2, 0.5, 80],
      ['specter', '3B', 2, 0.5, 84],
      ['knight', '4B', 2, 0.45, 84],
      ['wyvern', '4B', 2, 0.5, 88],
      ['specter', '4B', 2, 0.55, 88],
      ['knight', '4B', 2, 0.6, 92],
      ['wyvern', '4B', 2, 0.6, 92],
      ['specter', '4B', 2, 0.65, 96]
    ], { enemy: 'king', code: '4B', bars: 2, density: 0.7, bpm: 96 }) }
];
const worldById = id => WORLDS.find(w => w.id === id) || WORLDS[0];
const worldIndex = id => Math.max(0, WORLDS.findIndex(w => w.id === id));
