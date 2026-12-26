import type { BigDayWords } from './types'
import { JOKES } from '../../games/christmas-dinner/rules'
import { tell, voice } from '../say'
import { ends } from './christmas-dinner-ends'
import { jokes, novelties } from './christmas-dinner-jokes'
import { after, before, during, missed, nextDay } from './christmas-dinner-says'

const sunita = voice('Sunita')
const kit = voice('Kit')

/** December, the day after the Longest Night. Everybody in one café, five crackers, and the jokes that were in them. */
export const christmasDinner: BigDayWords = {
  news: {
    Sunita: [
      'It’s Christmas dinner here on Sunday, love, at twelve. Everybody’s coming. I’ve pushed the tables together.',
      'We never have enough hats. The paper ones go in the gravy. You could print some. I’d like to see gravy try.',
    ],
    Bex: [
      'Christmas dinner’s on Sunday, at the café, from twelve. All of us. In there. I’ve measured it. We’ll fit.',
      'If you did want to print something, it’s hats. Paper hats, only not paper. Mine lasted four minutes last year.',
    ],
    Marta: [
      'There’s dinner for everybody on Sunday, at the Mug. Twelve o’clock. There’ll be crackers. There always are.',
      'Somebody ought to print the hats this year. Wren ate one. She says it was lettuce. It was purple.',
    ],
    Kit: [
      'Sunday, twelve, Christmas dinner, at the café. I’m on potatoes. It’s basically the most trusted I’ve been.',
      'You could print the hats. I made them last time, out of chip paper. People got really hungry.',
    ],
    Len: [
      'Dinner’s at the café on Sunday. Twelve. You’ll want to be hungry. I start on the Thursday.',
      'You could print some paper hats, that aren’t paper. I’ve a big head. It’s the cap that keeps it in.',
    ],
  },
  morning: 'It’s Christmas dinner, at the café, from twelve. You can smell it from here, and it’s only just got light.',
  starts: 'Pull a cracker',
  next: 'It’s Christmas dinner, at the café',
  asks: [
    sunita('There you are, love! Sit down, sit down. Nobody’s allowed a sprout until somebody’s pulled a cracker.'),
    sunita('There’s five by your plate. There’s a joke in every one. The worse it is, the better. You’ll see.'),
  ],
  brought: [tell('You hand round the hats you printed. They fit everybody. They’re paper hats in every way but one.')],
  lent: [
    kit('There’s hats! I made them again. They’re chip paper. There’s one with a bit of batter on it. That’s yours.'),
    tell('Kit’s hats go round the table. They’re warm, and you can see through them where the vinegar was.'),
  ],
  things: {
    table: {
      label: 'Look at the table',
      before: 'It’s three tables in one cloth, laid for twenty-one. Somebody’s put out a very small fork for the cat.',
      after: 'Bits of cracker, all the way down. Somebody’s made the sprouts that were left into a small, green family.',
    },
  },
  ends,
  left: [sunita('Off you pop, love. I’ll keep your pudding warm. It’s on fire, so that’s not hard.')],
  before,
  during,
  after,
  nextDay,
  missed,
  prints: {
    'dinner-hats': { carry: 'the hats', about: 'They’re for Christmas dinner, on Sunday: paper hats for twenty-one people, and none of them made of paper.' },
  },
  also: {
    jokes: JOKES.flatMap(({ id, who }) => [jokes[id].asks, ...Object.values(jokes[id].says)].map(voice(who))),
    endings: Object.values(jokes).flatMap(joke => Object.values(joke.ends)).map(ending => tell(ending)),
    novelties: Object.values(novelties).map(thing => tell(thing)),
    pudding: [
      sunita('Lights out! Somebody get the lights! No, love, the OTHER lights! Olwen!'),
      tell('It comes in on fire, very small and very blue, and for a moment there are twenty-one faces and nothing else.'),
    ],
  },
}
