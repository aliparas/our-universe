// ─────────────────────────────────────────────────────────────
//  THIS IS THE ONLY FILE YOU NEED TO EDIT.
//  Everything here is placeholder text. Swap in your own.
// ─────────────────────────────────────────────────────────────

export const story = {
  // The two suns. `words` are the sentences that orbit each one.
  // Keep each sentence under about 45 characters. Any language works.
  me: {
    name: 'Sam',
    color: '#ffb25c',
    words: [
      'I miss you',
      'text me when you get home',
      'did you eat?',
      'five more minutes',
      'you left your hoodie here',
      'look at the moon right now',
      'I saved you the last one',
      'come back soon',
    ],
  },
  you: {
    name: 'Noor',
    color: '#8fb4ff',
    words: [
      'I miss you too',
      'I got home safe',
      'guess what happened today',
      'you hang up first',
      'no, you hang up first',
      'I am never giving that hoodie back',
      'I am looking at it too',
      'almost there',
    ],
  },

  since: 'since 14 February 2022',

  // Each memory becomes one planet.
  //   photo: a file inside public/photos (jpg, png, webp or svg)
  //   voice: optional, a file inside public/voice, for example '/voice/first-call.mp3'
  //   color: the planet's colour before it is opened
  memories: [
    {
      date: '14 February 2022',
      title: 'The first coffee',
      note: 'You were twenty minutes late and I pretended I had just arrived too. We stayed until they put the chairs on the tables.',
      photo: '/photos/1.svg',
      color: '#e08a5b',
      voice: null,
    },
    {
      date: '3 June 2022',
      title: 'Our beach day',
      note: 'We forgot towels, sunscreen and the car park ticket. Still the best day of that summer.',
      photo: '/photos/2.svg',
      color: '#4fa7a5',
      voice: null,
    },
    {
      date: '19 November 2022',
      title: 'Stuck in the rain',
      note: 'One umbrella, two people, zero dry shoes. You laughed the whole way home.',
      photo: '/photos/3.svg',
      color: '#6f86c9',
      voice: null,
    },
    {
      date: '8 April 2023',
      title: 'That mountain road',
      note: 'The map said two hours. It took six. You were in charge of the music and played one song eleven times.',
      photo: '/photos/4.svg',
      color: '#7fae72',
      voice: null,
    },
    {
      date: '27 October 2023',
      title: 'The airport',
      note: 'I hate this place. I also know exactly where to stand to see you first when you come back.',
      photo: '/photos/5.svg',
      color: '#c77f9b',
      voice: null,
    },
    {
      date: '31 December 2023',
      title: 'Midnight on a call',
      note: 'Two cities, two sets of fireworks, one very bad connection. You froze on the best possible face.',
      photo: '/photos/6.svg',
      color: '#a184d6',
      voice: null,
    },
    {
      date: '2 August 2024',
      title: 'Home',
      note: 'Nothing happened that day. We cooked, burned the rice, and watched half a film. I think about it more than any other day.',
      photo: '/photos/7.svg',
      color: '#d9b45f',
      voice: null,
    },
  ],

  // Only used in the Instagram reel (npm run reel).
  reel: {
    hook: 'I turned our memories into a universe',
    letter: 'It started with two suns on opposite sides of the sky. Look where they are now.',
    short: [1, 5, 7],   // the memories the 30 second version opens, counted from the top of the list
  },

  // Shown when every memory has been opened and the suns have met.
  letter: {
    greeting: 'Noor,',
    paragraphs: [
      'This is placeholder text. Write your letter here.',
      'I kept trying to explain what it feels like when you are far away, and I never got it right. So I made this instead. Every planet is a day I would live again.',
      'It started with two suns on opposite sides of the sky. Look where they are now.',
    ],
    signoff: 'Yours, Sam',
  },
};
