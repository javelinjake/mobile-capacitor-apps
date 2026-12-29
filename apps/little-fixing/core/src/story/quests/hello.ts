import type { QuestWords } from './types'
import { tell, voice } from '../say'

const arthur = voice('Arthur')

export const hello: QuestWords = {
  name: 'HELLO',
  asks: [
    arthur('Attention please. This is about the stones. HELLO, in white. I do them every spring.'),
    arthur('From a train they’re a bit flat. A passenger asked me why the grass was shouting.'),
  ],
  asksAgain: [arthur('Further to our earlier announcement, the stones are still flat. There’s no cause for alarm.')],
  about: 'Arthur’s HELLO is made of stones. He’d like proper letters, that stand up.',
  yes: [arthur('Thank you. Kindly proceed to the stones. Please mind the daisies.')],
  notNow: [arthur('This request has been delayed. We apologise to nobody. It’s quite all right.')],
  steps: [
    {
      kind: 'look',
      label: 'Look at the stones',
      next: 'Look at the white stones, at the station',
      waiting: 'They’re across the lines. You can’t miss them. The trains did, for twenty-two years.',
      says: [
        tell('HELLO, in white stones. One of the Ls is mostly moss. It’s doing its best.'),
        tell('Under the O there’s an old photograph in a jam jar. The same bank, and tall white letters.'),
      ],
    },
    {
      kind: 'choose',
      question: 'You’ve got the size of them, from the photograph. It doesn’t say what the letters have to say.',
      next: 'Tell Arthur what the letters should say',
      waiting: 'I’ve been thinking about it all day. I announced it by mistake.',
    },
    {
      kind: 'make',
      part: 'platform-letters',
      thing: 'the bank',
      carry: 'the letters',
      where: 'across the lines, at the station',
      broken: 'A grass bank, and some stones saying HELLO to nobody in particular.',
      waiting: 'The photograph’s in the jam jar. Everything on this railway is filed somewhere.',
      measured: 'Arthur’s hat is by the H in the photograph. Copy that H, and the rest will match. It’ll rain on all of them.',
      fitted: [tell('Up they go, one at a time. You stand back. So does Arthur. He goes back quite a long way.')],
      cracked: 'One of the letters has come down. I’d rather not say what it says now. Could we have it again?',
      looksWrong: {
        'droops': 'The last letter is leaning on the one next to it. They look like old friends on a long walk.',
        'sticks-out': 'A bit sticks out of one letter. There’s a wagtail sitting on it. It thinks that’s what it’s for.',
      },
      saysWrong: { 'sticks-out': arthur('A bit of one letter is sticking out. It is now the most punctual thing on the platform.') },
    },
  ],
  answers: {
    hello: {
      label: 'HELLO',
      about: 'The same as ever, only taller',
      says: [arthur('HELLO. Yes. I’ve been saying it for years. It would be rude to change the subject.')],
      ends: [
        arthur('You can read that from the bend. I’ve been to the bend. I read it out loud.'),
        arthur('Somebody waved, from the train. The whole carriage did. I waved back with both flags.'),
      ],
      after: 'HELLO, in tall white letters. Everybody on the train says it back. You can see their mouths go.',
      called: 'the letters',
    },
    stay: {
      label: 'STAY A BIT',
      about: 'For anybody who’s only passing',
      says: [arthur('STAY A BIT. Oh. You can’t put that in an announcement. You can put it on a bank.')],
      ends: [
        arthur('Four people got off who weren’t going to. They said they’d only come to look at the sign.'),
        arthur('I’ve given them tea. They asked when the next train was. I’m afraid I took my time.'),
      ],
      after: 'STAY A BIT, in tall white letters. The two o’clock’s been going out emptier than it came in.',
      called: 'the letters',
    },
  },
}
