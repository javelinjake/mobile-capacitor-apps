import type { QuestWords } from './types'
import { tell, voice } from '../say'

const sunita = voice('Sunita')

/** The first one, in May: how a side quest goes. */
export const wobblyTable: QuestWords = {
  name: 'The wobbly table',
  asks: [
    sunita('See that table in the corner, love? One leg’s short. It’s been short since before I had the place.'),
    sunita('I’ve lost nineteen bowls of soup off it. I’m not counting. Dev’s counting.'),
  ],
  asksAgain: [sunita('That table’s had another bowl, love. Whenever you like. There’s no hurry, only soup.')],
  about: 'Sunita’s corner table has one short leg, and a long history with soup.',
  yes: [sunita('You’re a love. Have a lean on it. Not in anything you’re fond of.')],
  notNow: [sunita('No rush, love. It’ll still be wobbling.')],
  steps: [
    {
      kind: 'look',
      label: 'Lean on the table',
      next: 'Lean on the corner table, in The Chipped Mug',
      waiting: 'It’s the one in the corner, love. Put your elbow on it. You’ll see.',
      says: [
        tell('You lean on it. It leans back. A teaspoon sets off for the door.'),
        tell('One leg’s short, by about a beer mat. Under it there are eleven beer mats.'),
      ],
    },
    {
      kind: 'choose',
      question: 'One foot would level it. Four feet, one a bit thicker, would level it and lift it.',
      next: 'Tell Sunita which feet the table gets',
      waiting: 'What do you think then, love?',
    },
    {
      kind: 'make',
      part: 'table-foot',
      thing: 'the corner table',
      // One foot, or four, whichever you said.
      carry: 'the footwear',
      where: 'in The Chipped Mug',
      broken: 'The corner table. It’s wobbling, and nobody’s even touched it.',
      waiting: 'Measure the short one, love. It’s the one that looks sorry.',
      measured: 'One table leg, round at the end. That floor gets mopped twice a day, so it needs to hold on.',
      fitted: [tell('It goes on with a push. You let go of the table. The table stays where it is.')],
      cracked: 'It’s off again, love. I had a trifle on it. Don’t ask. Could we have another?',
      looksWrong: { droops: 'One foot has started to sag. The soup has noticed. It’s leaning over to look.' },
    },
  ],
  answers: {
    level: {
      label: 'Just the short leg',
      about: 'Level, like all the others',
      says: [sunita('One foot. Lovely. It’ll be the only one in here that isn’t wearing slippers.')],
      ends: [
        sunita('Look at that. A full bowl, right up to the top, and it’s just sitting there.'),
        sunita('I might cry, love. Not on the table. I’ll go and do it on a wobbly one.'),
      ],
      after: 'The corner table. It’s as level as a pond. There’s a bowl of soup on it, showing off.',
    },
    tall: {
      label: 'A foot on every leg',
      about: 'Level, and the tallest in the room',
      says: [sunita('All four? It’ll be up with the gods, love. Go on. I’ve always wanted a tall one.')],
      ends: [
        sunita('Ooh, it’s like a bar. In a hotel. I feel like I ought to be wearing a hat.'),
        sunita('Mrs Lall’s asked for it on Thursdays. She says one can see everybody’s shoes.'),
      ],
      after: 'The tallest table in the room. There’s a waiting list. The list is on the table, so nobody can reach it.',
    },
  },
}
