import type { QuestWords } from './types'
import { tell, voice } from '../say'

const olwen = voice('Olwen')

export const lostTune: QuestWords = {
  name: 'The lost tune',
  asks: [
    olwen('That organ’s got eleven tunes and twelve slots! There’s one she knows and can’t play!'),
    olwen('She hums it when she thinks we’ve gone. My gran punched the card. Nobody’s seen it since.'),
  ],
  asksAgain: [olwen('She’s humming it again! I’d join in, but I don’t know the middle! Nobody knows the middle!')],
  about: 'The fair organ knows a tune that nobody has a card for.',
  yes: [olwen('Good! Gran kept things in toffee tins! She sat right at the end, with the good view!')],
  notNow: [olwen('She’ll keep! She’s kept it sixty years! She’s got the lungs for it!')],
  steps: [
    {
      kind: 'find',
      label: 'Look under the bench',
      next: 'Find the toffee tin, at the very end of the pier',
      waiting: 'Right to the end! Keep going till it’s only you and Denmark!',
      says: [
        tell('A toffee tin, stuck under the bench with a toffee. In it there’s a drawing of a card, full of holes.'),
        tell('It’s smudged, and there are two tunes on it. One says “for closing”. One says “for Gerald”.'),
      ],
    },
    {
      kind: 'choose',
      question: 'There’s one empty slot in the organ. One tune’s slow, and one’s mostly quacking.',
      next: 'Tell Olwen which tune to bring back',
      waiting: 'Two of them! She never said there were two! Which one do we wake up?',
    },
    {
      kind: 'make',
      part: 'organ-card',
      thing: 'the twelfth slot',
      carry: 'the card',
      where: 'on the fair organ, on the pier',
      broken: 'A row of cards down the side of the organ, and one slot with nothing in it.',
      waiting: 'Last slot along! Mind your fingers! She’s only just got her teeth back!',
      measured: 'As wide as the slot. The organ pulls it through hard, by the holes, and it mustn’t tear.',
      fitted: [tell('The organ takes the card, stops to read it, and breathes in.')],
      cracked: 'She’s chewed the end off it! She was enjoying herself! Can’t blame her! Another card?',
      looksWrong: {
        'droops': 'The new card has gone wavy. The organ gets to the end of the tune a little bit seasick.',
        'sticks-out': 'A corner of the new card sticks out. There’s an extra note in every verse. People wait for it.',
      },
      saysWrong: { 'sticks-out': olwen('There’s a bit sticking out! It plays a note nobody ever wrote! We’ll call it the ENCORE!') },
    },
  ],
  answers: {
    slow: {
      label: 'The slow one',
      about: '“For closing”, when the lights go out',
      says: [olwen('The slow one. Oh. That’s what she played when she locked the gates. I’d forgotten.')],
      ends: [
        olwen('That’s it. That’s all of it. I was six. I was asleep on a coat.'),
        olwen('I’ll play it last thing. Then nobody has to be told to go home. They’ll just know.'),
      ],
      after: 'The fair organ, with twelve cards. At closing time it plays the slow one, and people walk home in step.',
      called: 'the organ’s cards',
    },
    silly: {
      label: 'The silly one',
      about: '“For Gerald”. Mostly quacking',
      says: [olwen('The daft one! She wrote a tune for a DUCK! That’s where I get it from!')],
      ends: [
        olwen('Look at them all go round! They’re in time! Thirty ducks, and every one of them in time!'),
        olwen('Gerald’s not moved. He’s listening. Somebody wrote him a tune. You’d want a minute as well.'),
      ],
      after: 'The fair organ, with twelve cards. The last one’s mostly quacking. Grown men ask for it by name.',
      called: 'the organ’s cards',
    },
  },
}
