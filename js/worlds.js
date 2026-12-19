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
  king: { name: 'The Noise King', spr: 'king', kind: 'king', c1: '#4a1942', c2: '#ff006e' }
};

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
    ] }
];
const worldById = id => WORLDS.find(w => w.id === id) || WORLDS[0];
const worldIndex = id => Math.max(0, WORLDS.findIndex(w => w.id === id));
