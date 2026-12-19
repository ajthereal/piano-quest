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
