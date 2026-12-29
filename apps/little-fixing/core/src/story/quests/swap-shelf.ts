import type { QuestWords } from './types'
import { tell, voice } from '../say'

const pat = voice('Pat')

export const swapShelf: QuestWords = {
  name: 'The swap shelf',
  asks: [
    pat('People will leave books. They finish one and put it on my step, like a hedgehog.'),
    pat('It’s a wet step. I’ve just dried a murder mystery on the kettle. I know who did it now.'),
  ],
  asksAgain: [pat('That box of books is still out there. There’s a cookery one in it now. It’s gone soggy in the middle.')],
  about: 'Books people have finished with, in a box that’s mostly rain. Pat would like a shelf.',
  yes: [pat('Good. The box is just out the front. Page side down, most of it.')],
  notNow: [pat('Another day, then. I’ll move them round, so they all get a turn at the top.')],
  steps: [
    {
      kind: 'look',
      label: 'Look in the box',
      next: 'Look in the box, outside the post office',
      waiting: 'Just out the front. Follow the damp.',
      says: [
        tell('Twenty books in a wet box. Nine of them are the same one. Everybody got as far as the wedding.'),
        tell('Somebody’s already written “SWAP?” on the side. The rain’s had the P.'),
      ],
    },
    {
      kind: 'choose',
      question: 'It wants a shelf with a bit of a roof. There’s room for one here, or up the lane by the gate.',
      next: 'Tell Pat where the shelf should go',
      waiting: 'By me, or by the gate? People read in both. I’ve seen them.',
    },
    {
      kind: 'make',
      part: 'shelf-brackets',
      thing: 'the shelf',
      carry: 'the brackets',
      where: 'in the high street',
      broken: 'A plank on the ground, and twenty books hoping for the best.',
      waiting: 'The plank’s there already. It was a door. I didn’t ask whose.',
      measured: 'A plank and two screws. It’ll be out there in every sort of weather, holding up other people’s books.',
      fitted: [tell('Two brackets, one plank. You put the first book on. Somebody takes it. You’re off.')],
      cracked: 'A bracket’s gone. It was the big atlas. Nobody’s surprised, least of all the atlas. Another pair?',
      looksWrong: { droops: 'The brackets are drooping. All the books have slid down to where the thrillers are.' },
    },
  ],
  answers: {
    'post-office': {
      label: 'By the post office',
      about: 'Where Pat can keep an eye on it',
      says: [pat('By me. Then I can see who takes what. Not that I’d look. I’d only notice.')],
      ends: [
        pat('Four gone already. Kit’s got the one about France. It’s gone in the very small bag.'),
        pat('Somebody’s left a note in a poetry book. I haven’t read it. It’s very moving.'),
      ],
      after: 'The swap shelf, by the post office. Every book’s been turned to face out. Pat has views on spines.',
    },
    'gate': {
      label: 'By the allotment gate',
      about: 'Something to read among the beans',
      says: [pat('Up the lane? Fitz’ll be reading to that marrow by the weekend. You watch.')],
      ends: [
        pat('What did I say? He’s doing all the voices. She’s put on two pounds.'),
        pat('There’s soil in the cookery book. I think that’s how you know it’s a good one.'),
      ],
      after: 'The swap shelf, by the gate. There’s a courgette on it. Somebody’s swapped it for a thriller.',
    },
  },
}
