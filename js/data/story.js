/* ==== STORY WORDS: the opening, and a talk when a bard reaches a land and when its guardian is freed ====
   Lines: [who, text]. who: 'n' narrator, 'b' the bard, 'g' the land's guardian. {name} is the bard's name. The same for every bard.
   The thread: the seven Great Songs are seven parts of ONE song. The Noise King was the first bard, who could not bear one wrong note. */
'use strict';
const OPENING = [
  { scene: 'title', act: 'sing', title: 'Melodia', lines: ['This is Melodia. Here the birds, the rivers and even the teapots sing.', 'They all sing one long song. It is a very good song.'] },
  { scene: 'meadow1', act: 'birds', title: 'One song', lines: ['Long ago, someone made that song in seven parts and shared them out.', 'Each land got one Great Song to look after. The birds were very proud.'] },
  { scene: 'castle3', act: 'king', title: 'The Noise King', lines: ['Then came the Noise King. He cannot bear even one wrong note.', 'So he decided that there should be no notes at all.'] },
  { scene: 'castle3', act: 'stolen', title: 'The stolen songs', lines: ['Whoosh! He took all seven songs and filled their guardians with noise.', 'Now the birds only say "bzzt". It is extremely annoying.'] },
  { scene: 'title', act: 'bard', title: 'Your turn', lines: ['{name}, you can learn to read music. That is real magic.', 'Read the notes, play them in time, and bring the songs home!'] }
];

const SCENES = {
  meadow: {
    freed: [
      ['g', 'Tick... tock... Ahh! My own clock again. That buzzing was stuck in my gears.'],
      ['g', 'Take the Song of Order, {name}. It is the part that keeps everyone together.'],
      ['b', 'One part? How many are there?'],
      ['g', 'Seven. They are one song in seven pieces. Do not drop any. Very hard to glue.']
    ]
  },
  bamboo: {
    arrive: [
      ['n', 'A little boat bumps into the Bamboo Isles. The lanterns glow, but the wind chimes hang still.'],
      ['g', 'I only ever needed five notes. Now I hear only static. There is even static in my tails.'],
      ['b', 'All nine of them? Hold still. I will bring your song back, one phrase at a time.'],
      ['n', 'New here: the keys of G and F, and quick eighth notes. Read them lightly, like leaves on the wind.']
    ],
    freed: [
      ['g', 'My tails feel light again! One, two, three... yes, all nine.'],
      ['g', 'The Song of Wind is yours. It fits right on top of the Song of Order.'],
      ['b', 'They really are pieces of one song!']
    ]
  },
  neon: {
    arrive: [
      ['n', 'Rain falls on Neon Alley. Every club is dark and every sign goes bzzt.'],
      ['g', 'Hoo... my swing is gone. The beat just marches. Owls do not march.'],
      ['g', 'Odd thing. The Noise King hummed our song as he took it. He knew every note. How?'],
      ['b', 'First we make it bounce again. Then we ask him.'],
      ['n', 'New here: swing eighths go long-short, long-short. Play, then let the band answer you.']
    ],
    freed: [
      ['g', 'Now THAT swings! My feathers are tapping all by themselves.'],
      ['g', 'Take the Song of Swing, {name}. If you play a wrong note, swing it. Nobody will mind.'],
      ['b', 'The Noise King would mind.'],
      ['g', 'Oh yes. Someone who minds that much must have loved music very much, once.']
    ]
  },
  coast: {
    arrive: [
      ['n', 'Carnival Coast should be dancing, but the drums on the beach are silent.'],
      ['g', 'The tide stopped... the rhythm stopped... SPLOSH.'],
      ['b', 'Hold still, Coral Dragon. I can hear the rhythm under all that noise.'],
      ['n', 'New here: more keys, minor keys, dotted notes, rests and sharps or flats inside the bar. Read every sign.']
    ],
    freed: [
      ['g', 'The waves are dancing again! Even the crabs are in time. Mostly.'],
      ['g', 'The Song of Rhythm is yours. A young bard once played it here, and cried over one late beat.'],
      ['b', 'One beat? What did he do then?'],
      ['g', 'He went away to practise all alone. He never came back to dance.']
    ]
  },
  volcano: {
    arrive: [
      ['n', 'Volcano Stage rumbles. Someone has turned every amp as loud as it goes.'],
      ['g', 'LOUDER! LOUDER! ...Sorry, what? I cannot hear the music any more.'],
      ['b', 'Music is not only loud. Watch me.'],
      ['n', 'New here: the next phrase appears while you are still playing. Keep your eyes one step ahead.']
    ],
    freed: [
      ['g', 'My ears ring with music now, not noise. What a show!'],
      ['g', 'Take the Song of Fire. The first bard wrote it, back when he was not afraid of anything.'],
      ['b', 'The first bard? I think I know where he lives now.']
    ]
  },
  frost: {
    arrive: [
      ['n', 'Snow covers Frost Cathedral. The great organ holds one cold note, on and on.'],
      ['g', 'My left hand forgot the bass line. My right hand is doing its best.'],
      ['b', 'Then my left hand will remember it for you.'],
      ['n', 'New here: both hands at once, slowly. The left hand reads the bass clef, from the bottom line up.']
    ],
    freed: [
      ['g', 'The ice is melting off my pipes! Listen to those low notes ring.'],
      ['g', 'The Song of Depth is yours, {name}. The first bard sat here and played one bar a hundred times.'],
      ['b', 'Trying to make it perfect?'],
      ['g', 'Yes. And each time he looked a little less happy.']
    ]
  },
  arcade: {
    arrive: [
      ['n', 'Starlight Arcade blinks and beeps. GAME OVER flashes on every screen.'],
      ['g', 'ERROR. HARMONY NOT FOUND. TWO HANDS REQUIRED.'],
      ['b', 'I brought two. Let us play.'],
      ['n', 'New here: the grand staff, both hands at once, and now the left hand moves too.']
    ],
    freed: [
      ['g', 'HARMONY RESTORED. SYSTEMS SINGING. THANK YOU, PLAYER ONE.'],
      ['g', 'OLD FILE FOUND. FIRST BARD. LAST MESSAGE: "I PLAYED A WRONG NOTE. NEVER AGAIN."'],
      ['b', 'It was only one note. Somebody has to tell him.']
    ]
  },
  castle: {
    arrive: [
      ['n', 'At last: the Noise King\'s Castle. Every stolen song echoes somewhere inside.'],
      ['g', 'You got all the way here? With mistakes and everything? How dare you!'],
      ['b', 'Lots of mistakes. I kept going. You made this song, didn\'t you?'],
      ['g', 'I made it perfect. Then I spoiled it. Now NOBODY gets to play it!'],
      ['n', 'New here: the music never stops. The staff scrolls past the blue line. Read ahead and keep going.']
    ],
    freed: [
      ['g', 'The noise is fading. Oh. It was so lonely in here.'],
      ['b', 'One wrong note is just one note. The song goes on. Play it with us.'],
      ['g', 'I kept the last part. I never let anyone hear it, in case I got it wrong.'],
      ['n', 'His fingers shake. He plays a wrong note. Everyone waits... and he laughs.']
    ]
  }
};
