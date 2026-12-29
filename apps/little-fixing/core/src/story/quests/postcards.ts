import type { QuestWords } from './types'
import { tell, voice } from '../say'

const ida = voice('Ida')
const bex = voice('Bex')

export const postcards: QuestWords = {
  name: 'Twenty-two years of postcards',
  asks: [
    ida('That drawer won’t shut. It’s the postcards. One a week, for Bex, for twenty-two years.'),
    ida('She’s reading them a handful at a time. It’s all out of order. I’m ill in one and dead well in the next.'),
  ],
  asksAgain: [ida('That drawer still won’t shut. I leaned on it. It leaned back.')],
  about: 'Ida wrote Bex a postcard every week for twenty-two years. The drawer has had enough.',
  yes: [ida('Good. You can have a look. Not at the ones from March. I was in a mood.')],
  notNow: [ida('Then sit down. I wasn’t going anywhere. That’s rather the point of the drawer.')],
  steps: [
    {
      kind: 'look',
      label: 'Look in the drawer',
      next: 'Look in the drawer of postcards, in the observatory',
      waiting: 'By the door, under the soup. Pull it, then stand back.',
      says: [
        tell('Eleven hundred and forty-four postcards. They all say “Dear Bex”. Most of them get on to the weather.'),
        tell('One only says: “Saw your light on. Good.”'),
      ],
    },
    {
      kind: 'choose',
      question: 'A rack, so Bex can read along? Or all of them up on the wall?',
      next: 'Tell Ida how the postcards should go',
      waiting: 'You’re thinking. Good. I’ll put the soup on.',
    },
    {
      kind: 'make',
      part: 'postcard-rack',
      thing: 'the drawer',
      carry: 'the rack',
      where: 'in the observatory',
      broken: 'A drawer with its mouth full. It would like a word, and it can’t get one out.',
      waiting: 'Measure a card. They’re all the same. I bought eleven hundred. I got a price.',
      measured: 'As wide as a postcard, and lots of them. It’s dry in here, and nobody’ll do more than turn a page.',
      watching: ['Bex'],
      fitted: [
        tell('The first one goes in. September. “Dear Bex, there’s a very good view.” You do the rest together.'),
      ],
      cracked: 'It’s given way at 2011. It was a heavy year. There was a lot of soup in it. Another, when you can.',
      looksWrong: { droops: 'It’s sagging in the middle, round about 2009. Ida says that’s about right.' },
    },
  ],
  answers: {
    'in-order': {
      label: 'In order, for Bex to read',
      about: 'From the first week to the last',
      says: [ida('From the beginning. Yes. That’s how it happened. She may as well have it how it happened.')],
      ends: [
        bex('I’ve started again from the first one. I do one a night. There’s twenty-two years of it to go.'),
        ida('She writes back. On the other side. I’ve had to buy more postcards.'),
      ],
      after: 'Twenty-two years of postcards, in order. There’s a bus ticket in at Tuesday. Bex does the voice.',
      called: 'the postcards',
    },
    'on-the-wall': {
      label: 'All over the wall',
      about: 'Every week of it at once',
      says: [ida('On the wall. Where people can see. Hm. I’d have to look at it. Go on, then.')],
      ends: [
        ida('I thought it’d look like a lot of nothing. It doesn’t. It looks like somebody keeping in touch.'),
        bex('You can see my light go on in 2009. It’s there every week after that. She’s drawn it in.'),
      ],
      after: 'A wall of postcards, from the skirting to the stars. Stand back far enough, and it’s a lighthouse.',
      called: 'the postcards',
    },
  },
}
