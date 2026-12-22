/* ==== SONGS: original music for each world, written in scale steps (0 = do) and roman-numeral chords ====
   form: the song's sections, played by the band on the enemy's turn (and on the map)
   solo: chord progressions the player's phrases are written over (1, 2 or 4 bars), so a right phrase is the tune with the band
   count: the chord under the count-in bar */
'use strict';
const BAND_SONGS = {
  /* Melody Meadow: a bright classical march (strings, flute, harp) */
  meadow_battle: { title: 'Meadow March', mode: 'major', kit: 'classical', style: 'classical', count: 'V',
    form: [
      { name: 'A', chords: ['I', 'V', 'vi', 'IV', 'I', 'V', 'IV V', 'I'],
        lead: '4/1 2/0.5 4/0.5 7/1 4/1  6/1.5 5/0.5 4/1 1/1  2/0.5 4/0.5 5/1 7/1 5/1  3/1 5/0.5 3/0.5 0/2  4/1 2/0.5 4/0.5 7/1 9/1  8/1.5 7/0.5 6/1 4/1  5/1 3/1 4/1 6/1  7/2 r/2',
        counter: '2/4 1/4 0/4 0/4 2/4 1/4 0/2 -1/2 0/4' },
      { name: 'B', chords: ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'V', 'V'],
        lead: '9/1 7/1 5/1 7/1  8/1.5 7/0.5 5/2  7/1 4/1 2/1 4/1  6/1 4/1 1/2  2/0.5 4/0.5 5/1 9/1 7/1  8/1 7/1 5/1 3/1  4/1 6/1 8/1 6/1  4/3 r/1',
        counter: '0/4 0/4 0/4 -1/4 0/4 0/4 -1/4 -1/4' }
    ],
    solo: {
      1: [['I'], ['IV I'], ['V I'], ['I'], ['ii V']],
      2: [['I', 'V I'], ['IV', 'V I'], ['vi', 'IV V'], ['I', 'IV V'], ['ii', 'V I'], ['I', 'vi V']],
      4: [['I', 'IV', 'V', 'I'], ['I', 'vi', 'IV V', 'I'], ['I', 'V', 'vi', 'IV V'], ['IV', 'V', 'iii', 'vi']]
    } },
  /* the Meadow guardian: the same tune turned dark and driving (borrowed chords, timpani rolls) */
  meadow_boss: { title: 'The Clockwork Conductor', mode: 'major', kit: 'castle', style: 'classical', count: 'V',
    form: [
      { name: 'A', chords: ['I', 'bVI', 'bVII', 'I', 'I', 'bVI', 'IV', 'V'],
        lead: '0/0.5 4/0.5 7/1 4/0.5 7/0.5 9/1  b9/1 7/1 b5/2  b6/0.5 8/0.5 10/1 8/1 b6/1  7/3 r/1  0/0.5 4/0.5 7/1 9/1 11/1  b12/1.5 11/0.5 b9/2  10/1 9/1 7/1 5/1  8/2 6/2' },
      { name: 'B', chords: ['vi', 'IV', 'V', 'I', 'vi', 'IV', 'V', 'V'],
        lead: '9/2 12/1 9/1  10/1.5 9/0.5 7/2  8/1 6/1 4/1 6/1  7/4  9/1 7/1 9/1 12/1  12/2 10/1 9/1  8/1 9/1 10/1 11/1  11/3 r/1' }
    ],
    solo: {
      1: [['I'], ['V I'], ['IV I']],
      2: [['I', 'V I'], ['IV', 'V I'], ['vi', 'V I'], ['ii', 'V I']],
      4: [['I', 'IV', 'V', 'I'], ['vi', 'IV', 'V', 'I'], ['I', 'vi', 'ii V', 'I']]
    } }
};

/* ---- solo progressions shared by songs of a mode ---- */
const SOLO_MAJOR = {
  1: [['I'], ['V I'], ['IV I'], ['I']],
  2: [['I', 'V I'], ['IV', 'V I'], ['ii', 'V I'], ['vi', 'IV V'], ['I', 'IV V']],
  4: [['I', 'IV', 'V', 'I'], ['I', 'vi', 'ii V', 'I'], ['IV', 'V', 'iii', 'vi'], ['I', 'V', 'vi', 'IV V']]
};
const SOLO_MINOR = {
  1: [['i'], ['V i'], ['iv i']],
  2: [['i', 'V i'], ['iv', 'V i'], ['VI', 'iv V'], ['i', 'iio V']],
  4: [['i', 'iv', 'V', 'i'], ['i', 'VI', 'iv V', 'i'], ['i', 'VII', 'VI', 'V']]
};
Object.assign(BAND_SONGS, {
  /* Bamboo Isles: Japanese fusion. Koto and flute over the "royal road" progression (IV V iii vi) */
  bamboo_battle: { title: 'Lantern Shore', mode: 'major', kit: 'pentatonic', style: 'pentatonic', count: 'V',
    form: [
      { name: 'A', chords: ['IV', 'V', 'iii', 'vi', 'IV', 'V', 'I', 'I'],
        lead: '5/1.5 4/0.5 5/1 7/1  8/1.5 7/0.5 4/2  2/1 4/0.5 5/0.5 4/1 2/1  5/3 r/1  3/1 5/1 7/1 9/1  8/1.5 7/0.5 8/1 11/1  9/1 8/1 7/2  7/3 r/1',
        counter: '0/4 -1/4 -3/4 -2/4 0/4 -1/4 0/4 0/4' },
      { name: 'B', chords: ['vi', 'IV', 'V', 'I', 'vi', 'IV', 'V', 'V'],
        lead: '9/1 11/1 12/1 11/1  10/1.5 9/0.5 7/2  8/1 7/1 4/1 5/1  7/2 4/2  5/0.5 7/0.5 9/1 7/1 5/1  5/1 7/1 5/1 4/1  4/1.5 5/0.5 8/1 7/1  8/4' }
    ],
    solo: { 1: [['I'], ['V I'], ['IV I'], ['vi']], 2: [['IV', 'V I'], ['vi', 'IV V'], ['I', 'V I'], ['IV V', 'iii vi'], ['ii', 'V I']], 4: [['IV', 'V', 'iii', 'vi'], ['IV', 'V', 'I', 'I'], ['vi', 'IV', 'V', 'I']] } },
  bamboo_boss: { title: 'The Static Kitsune', mode: 'major', kit: 'pentatonic', style: 'pentatonic', count: 'V',
    form: [
      { name: 'A', chords: ['vi', 'vi', 'IV', 'V', 'vi', 'vi', 'IV V', 'vi'],
        lead: '5/0.5 7/0.5 9/1 7/0.5 5/0.5 4/1  5/2 r/1 2/1  3/0.5 5/0.5 7/1 10/1 8/1  8/1 6/1 4/2  12/1 11/1 9/1 7/1  9/1.5 8/0.5 9/2  7/1 5/1 6/1 8/1  5/4' },
      { name: 'B', chords: ['IV', 'V', 'I', 'vi', 'IV', 'V', 'I', 'I'],
        lead: '10/1 9/1 7/1 9/1  11/2 8/2  9/1 7/1 4/1 7/1  9/2 5/2  7/1 9/1 10/1 12/1  11/1.5 10/0.5 8/2  9/1 8/1 7/1 4/1  7/4' }
    ],
    solo: { 1: [['I'], ['V I'], ['IV I']], 2: [['IV', 'V I'], ['vi', 'IV V'], ['I', 'V I'], ['IV V', 'iii vi']], 4: [['IV', 'V', 'iii', 'vi'], ['vi', 'IV', 'V', 'I']] } },

  /* Neon Alley: swing jazz. Sax and vibes, walking bass, ride cymbal. The phrases are written over ii V I */
  jazz_battle: { title: 'Rainy Street Swing', mode: 'major', kit: 'jazz', style: 'jazz', count: 'V7',
    form: [
      { name: 'A', chords: ['Imaj7', 'vi7', 'ii7', 'V7', 'Imaj7', 'vi7', 'ii7 V7', 'Imaj7'],
        lead: '4/0.5 2/0.5 4/0.5 6/0.5 7/1 4/1  5/0.5 4/0.5 2/0.5 0/0.5 2/2  1/0.5 3/0.5 5/0.5 7/0.5 5/0.5 3/0.5 1/1  6/1 4/1 1/1 3/1  2/0.5 4/0.5 7/0.5 9/0.5 8/1 7/1  5/1 r/0.5 4/0.5 5/1 7/1  8/1 7/1 6/0.5 5/0.5 4/1  4/0.5 2/0.5 0/3' },
      { name: 'B', chords: ['IVmaj7', 'IVmaj7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'V7'],
        lead: '5/0.5 7/0.5 9/1 7/0.5 5/0.5 3/1  2/2 r/2  6/0.5 8/0.5 6/0.5 4/0.5 2/2  5/1 #7/1 9/1 11/1  8/1.5 7/0.5 5/1 3/1  4/0.5 6/0.5 8/0.5 10/0.5 11/2  9/1 8/0.5 7/0.5 4/1 2/1  6/2 r/2' }
    ],
    solo: { 1: [['Imaj7'], ['V7 Imaj7'], ['ii7 V7']], 2: [['ii7', 'V7 Imaj7'], ['Imaj7', 'ii7 V7'], ['vi7', 'ii7 V7'], ['IVmaj7', 'V7 Imaj7']], 4: [['ii7', 'V7', 'Imaj7', 'Imaj7'], ['Imaj7', 'vi7', 'ii7', 'V7'], ['iii7', 'VI7', 'ii7 V7', 'Imaj7']] } },
  jazz_boss: { title: 'Maestro Moonlight', mode: 'major', kit: 'jazz', style: 'jazz', count: 'V7',
    form: [
      { name: 'A', chords: ['ii7', 'V7', 'Imaj7', 'VI7', 'ii7', 'V7', 'Imaj7', 'Imaj7'],
        lead: '1/0.5 3/0.5 5/0.5 7/0.5 8/1 7/1  6/0.5 5/0.5 4/0.5 3/0.5 1/1 -1/1  0/1 2/1 4/1 6/1  5/1 #7/1 9/1 #7/1  8/0.5 7/0.5 5/0.5 3/0.5 1/2  4/0.5 6/0.5 8/0.5 10/0.5 11/1 10/1  9/2 6/1 7/1  7/3 r/1' },
      { name: 'B', chords: ['IVmaj7', 'iv7', 'iii7', 'VI7', 'ii7', 'V7', 'Imaj7', 'V7'],
        lead: '9/1 7/1 5/1 3/1  3/0.5 b5/0.5 7/0.5 b9/0.5 7/2  6/1 4/1 2/1 4/1  #7/1 9/1 11/1 9/1  8/1 10/1 12/1 10/1  11/1.5 10/0.5 8/1 6/1  7/1 9/1 11/1 9/1  11/4' }
    ],
    solo: { 1: [['Imaj7'], ['V7 Imaj7']], 2: [['ii7', 'V7 Imaj7'], ['Imaj7', 'ii7 V7'], ['iii7 VI7', 'ii7 V7']], 4: [['ii7', 'V7', 'Imaj7', 'Imaj7'], ['Imaj7', 'vi7', 'ii7', 'V7'], ['iii7', 'VI7', 'ii7 V7', 'Imaj7']] } },

  /* Carnival Coast: a bossa nova in minor, then a samba in major for the guardian */
  latin_battle: { title: 'Coral Bossa', mode: 'minor', kit: 'latin', style: 'latin', count: 'V7',
    form: [
      { name: 'A', chords: ['i', 'iv', 'V7', 'i', 'VI', 'iv', 'V7', 'i'],
        lead: '4/1.5 2/0.5 r/0.5 4/0.5 7/1  5/1.5 3/0.5 r/0.5 5/0.5 7/1  #6/1.5 4/0.5 1/1 3/1  2/0.5 0/0.5 2/1 4/2  5/1.5 7/0.5 r/0.5 9/0.5 7/1  10/1.5 9/0.5 7/1 5/1  4/1 #6/1 8/1 10/1  9/1 7/3' },
      { name: 'B', chords: ['iv', 'VII', 'III', 'VI', 'iio', 'V7', 'i', 'V7'],
        lead: '7/1 8/0.5 7/0.5 5/1 3/1  6/1.5 4/0.5 8/2  9/1 7/0.5 6/0.5 4/2  5/1 4/1 5/1 7/1  8/1 7/1 5/1 3/1  4/1 #6/1 8/1 10/1  2/1 4/1 7/2  #6/2 4/2' }
    ],
    solo: SOLO_MINOR },
  latin_boss: { title: 'The Coral Dragon', mode: 'major', kit: 'latin', style: 'latin', count: 'V7',
    form: [
      { name: 'A', chords: ['I', 'vi', 'ii', 'V7', 'I', 'vi', 'ii V7', 'I'],
        lead: '4/0.5 7/1 4/0.5 9/1 7/1  5/0.5 9/1 7/0.5 5/1 4/1  3/0.5 5/1 8/0.5 7/1 5/1  4/1.5 3/0.5 1/1 -1/1  0/0.5 4/1 7/0.5 9/1 11/1  12/0.5 11/1 9/0.5 7/1 5/1  8/1 7/1 6/1 8/1  7/3 r/1' },
      { name: 'B', chords: ['IV', 'V', 'iii', 'vi', 'ii', 'V7', 'I', 'I'],
        lead: '5/0.5 7/1 9/0.5 10/1 9/1  8/1.5 6/0.5 4/2  6/0.5 8/1 6/0.5 4/1 2/1  5/3 r/1  3/0.5 5/1 7/0.5 8/1 10/1  11/1 10/1 8/1 6/1  7/1 9/1 7/1 4/1  7/4' }
    ],
    solo: { 1: [['I'], ['V7 I'], ['IV I']], 2: [['I', 'V7 I'], ['ii', 'V7 I'], ['IV', 'V I'], ['vi', 'ii V7']], 4: [['I', 'vi', 'ii V7', 'I'], ['IV', 'V', 'iii', 'vi'], ['I', 'IV', 'V7', 'I']] } },

  /* Volcano Stage: rock. Overdriven guitar riffs in minor; a big major anthem for the guardian */
  rock_battle: { title: 'Lava Road', mode: 'minor', kit: 'rock', style: 'rock', count: 'V',
    form: [
      { name: 'A', chords: ['i', 'VI', 'VII', 'i', 'i', 'VI', 'VII', 'V'],
        lead: '0/0.5 0/0.5 2/0.5 4/0.5 7/1 4/1  5/0.5 5/0.5 7/0.5 9/0.5 7/2  6/0.5 6/0.5 8/0.5 10/0.5 8/1 6/1  7/3 r/1  7/0.5 9/0.5 11/1 9/0.5 7/0.5 4/1  5/1 7/1 9/1 12/1  10/1.5 9/0.5 8/1 6/1  #6/2 4/2' },
      { name: 'B', chords: ['iv', 'i', 'VII', 'III', 'iv', 'VI', 'V', 'V'],
        lead: '3/1 5/1 7/1 10/1  9/1.5 7/0.5 4/2  6/1 8/1 10/1 13/1  11/1.5 9/0.5 6/2  10/1 8/0.5 7/0.5 5/1 3/1  5/1 7/1 9/1 7/1  #6/1 8/1 11/1 #13/1  11/4' }
    ],
    solo: { 1: [['i'], ['VII i'], ['V i']], 2: [['i', 'VII i'], ['VI', 'VII i'], ['iv', 'V i'], ['i', 'VI V']], 4: [['i', 'VI', 'VII', 'i'], ['i', 'iv', 'V', 'i'], ['VI', 'VII', 'V', 'i']] } },
  rock_boss: { title: 'The Magma Titan', mode: 'major', kit: 'rock', style: 'rock', count: 'V',
    form: [
      { name: 'A', chords: ['I', 'bVII', 'IV', 'I', 'I', 'bVII', 'IV', 'V'],
        lead: '0/0.5 4/0.5 7/1 7/0.5 9/0.5 7/1  b6/1 8/1 10/1 8/1  5/0.5 7/0.5 9/1 10/1 9/1  7/3 r/1  11/1 9/1 7/1 4/1  b6/0.5 8/0.5 10/1 b13/1 10/1  12/1 10/1 7/1 5/1  8/2 11/2' },
      { name: 'B', chords: ['vi', 'IV', 'I', 'V', 'vi', 'IV', 'V', 'V'],
        lead: '9/1.5 7/0.5 5/2  10/1 9/1 7/1 5/1  7/1 9/1 11/1 12/1  11/2 8/2  12/1 11/1 9/1 7/1  10/1.5 9/0.5 7/2  4/1 8/1 11/1 8/1  11/4' }
    ],
    solo: { 1: [['I'], ['bVII I'], ['IV I']], 2: [['I', 'bVII I'], ['IV', 'V I'], ['vi', 'IV V'], ['I', 'IV V']], 4: [['I', 'bVII', 'IV', 'I'], ['vi', 'IV', 'V', 'I'], ['I', 'V', 'vi', 'IV V']] } },

  /* Frost Cathedral: baroque. Organ and harpsichord in flowing eighths; the left hand reads the bass */
  baroque_battle: { title: 'Snow Steps Canon', mode: 'major', kit: 'baroque', style: 'baroque', count: 'V',
    form: [
      { name: 'A', chords: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'],
        lead: '7/0.5 6/0.5 7/0.5 4/0.5 2/0.5 4/0.5 0/1  1/0.5 4/0.5 6/0.5 8/0.5 6/1 4/1  2/0.5 5/0.5 7/0.5 9/0.5 7/1 5/1  4/0.5 2/0.5 4/0.5 6/0.5 4/2  3/0.5 5/0.5 7/0.5 10/0.5 12/1 10/1  7/0.5 9/0.5 11/0.5 9/0.5 7/1 4/1  5/0.5 7/0.5 5/0.5 3/0.5 5/1 7/1  8/2 6/2' },
      { name: 'B', chords: ['I', 'IV', 'viio', 'iii', 'vi', 'ii', 'V', 'I'],
        lead: '9/1 7/0.5 9/0.5 11/1 9/1  10/1 9/0.5 7/0.5 5/1 3/1  6/0.5 8/0.5 10/0.5 8/0.5 6/1 3/1  4/0.5 6/0.5 8/0.5 6/0.5 4/2  5/0.5 7/0.5 9/0.5 12/0.5 9/1 7/1  8/0.5 10/0.5 12/0.5 10/0.5 8/1 5/1  4/0.5 6/0.5 8/0.5 11/0.5 10/1 8/1  7/4' }
    ],
    solo: SOLO_MAJOR },
  baroque_boss: { title: 'The Frozen Organist', mode: 'minor', kit: 'baroque', style: 'baroque', count: 'V',
    form: [
      { name: 'A', chords: ['i', 'V', 'i', 'iv', 'VI', 'iio', 'V', 'V'],
        lead: '7/0.5 #6/0.5 7/1 4/0.5 2/0.5 0/1  #6/0.5 4/0.5 1/0.5 4/0.5 #6/2  7/0.5 9/0.5 11/0.5 9/0.5 7/1 4/1  5/0.5 7/0.5 10/0.5 7/0.5 5/1 3/1  9/1 7/1 5/1 9/1  8/1 5/1 3/1 1/1  #6/0.5 8/0.5 11/0.5 8/0.5 #6/1 4/1  #6/4' },
      { name: 'B', chords: ['i', 'VII', 'III', 'VI', 'iv', 'V', 'i', 'V'],
        lead: '11/1 9/1 7/1 4/1  6/1 8/1 10/1 13/1  13/1 11/1 9/1 6/1  5/1 9/1 12/1 9/1  10/1.5 9/0.5 7/1 5/1  4/1 #6/1 8/1 11/1  9/1 8/0.5 7/2.5  #6/2 8/2' }
    ],
    solo: SOLO_MINOR },

  /* Starlight Arcade: chiptune. Square-wave leads and bright arpeggios; both hands at last */
  chip_battle: { title: 'Pixel Peaks', mode: 'major', kit: 'chip', style: 'chip', count: 'V',
    form: [
      { name: 'A', chords: ['I', 'vi', 'IV', 'V', 'I', 'vi', 'IV V', 'I'],
        lead: '7/0.5 4/0.5 7/0.5 9/0.5 11/1 9/1  9/0.5 7/0.5 5/0.5 7/0.5 9/2  10/0.5 9/0.5 7/0.5 5/0.5 7/1 10/1  8/3 r/1  4/0.5 7/0.5 9/0.5 11/0.5 14/1 11/1  12/1 11/0.5 9/0.5 7/2  10/1 9/1 8/1 11/1  7/2 r/2' },
      { name: 'B', chords: ['IV', 'V', 'iii', 'vi', 'ii', 'V', 'I', 'V'],
        lead: '5/1 7/1 10/1 9/1  11/1.5 10/0.5 8/2  6/1 8/1 11/1 8/1  9/3 r/1  8/0.5 10/0.5 12/0.5 10/0.5 8/2  11/0.5 8/0.5 6/0.5 8/0.5 11/2  9/1 11/1 14/1 11/1  8/2 6/2' }
    ],
    solo: SOLO_MAJOR },
  chip_boss: { title: 'The Mecha Maestro', mode: 'minor', kit: 'chip', style: 'chip', count: 'V',
    form: [
      { name: 'A', chords: ['i', 'i', 'VI', 'VII', 'i', 'i', 'iv', 'V'],
        lead: '0/0.5 4/0.5 7/0.5 4/0.5 9/0.5 7/0.5 4/1  7/0.5 9/0.5 11/1 9/1 7/1  5/0.5 9/0.5 12/0.5 9/0.5 5/1 7/1  6/0.5 10/0.5 13/0.5 10/0.5 8/2  11/1 9/0.5 7/0.5 4/1 7/1  9/1 11/1 14/2  12/1 10/1 7/1 5/1  #6/1 8/1 11/1 #13/1' },
      { name: 'B', chords: ['VI', 'VII', 'III', 'VI', 'iv', 'V', 'i', 'V'],
        lead: '12/1.5 11/0.5 9/2  10/1.5 8/0.5 6/2  9/1 11/1 13/1 11/1  12/2 9/2  10/1 12/1 14/1 12/1  11/1 #13/1 11/1 8/1  7/2 11/2  #6/2 8/2' }
    ],
    solo: SOLO_MINOR },

  /* Noise King's Castle: brass, organ and choir. The last battles scroll and never stop */
  castle_battle: { title: 'Hall of Echoes', mode: 'minor', kit: 'castle', style: 'classical', count: 'V',
    form: [
      { name: 'A', chords: ['i', 'VI', 'iv', 'V', 'i', 'VI', 'iio', 'V'],
        lead: '4/1 7/1 9/1 7/1  9/1.5 7/0.5 5/2  10/1 9/1 7/1 5/1  4/2 #6/2  7/0.5 9/0.5 11/1 9/0.5 7/0.5 4/1  12/1.5 11/0.5 9/2  8/1 10/1 12/1 10/1  11/4' },
      { name: 'B', chords: ['VI', 'VII', 'i', 'i', 'iv', 'VII', 'V', 'V'],
        lead: '5/1 9/1 12/1 9/1  6/1 10/1 13/1 10/1  11/1.5 9/0.5 7/2  7/0.5 #6/0.5 7/0.5 9/0.5 11/2  10/1 12/1 14/1 12/1  13/1.5 12/0.5 10/2  #13/1 11/1 8/1 #6/1  4/4' }
    ],
    solo: SOLO_MINOR },
  castle_boss: { title: 'The Noise King', mode: 'minor', kit: 'castle', style: 'classical', count: 'V',
    form: [
      { name: 'A', chords: ['i', 'bII', 'V', 'i', 'i', 'VI', 'bII', 'V'],
        lead: '0/0.5 0/0.5 7/1 7/0.5 #6/0.5 7/1  b1/1 3/1 5/1 3/1  #6/1 4/1 1/1 #6/1  7/3 r/1  7/0.5 9/0.5 11/0.5 14/0.5 11/1 9/1  12/1 9/1 5/1 9/1  b8/1 10/1 12/1 10/1  11/2 #13/2' },
      { name: 'B', chords: ['iv', 'V', 'i', 'VI', 'iv', 'bII', 'V', 'V'],
        lead: '10/1.5 9/0.5 7/1 5/1  4/1 #6/1 8/1 11/1  9/1.5 8/0.5 7/2  5/1 7/1 9/1 12/1  14/1 12/1 10/1 7/1  b8/1.5 7/0.5 5/2  #6/1 8/1 11/1 #13/1  11/4' }
    ],
    solo: SOLO_MINOR }
});
