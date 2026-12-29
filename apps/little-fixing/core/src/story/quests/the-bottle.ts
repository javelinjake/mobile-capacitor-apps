import type { QuestWords } from './types'
import { tell, voice } from '../say'

const mags = voice('Mags')

export const theBottle: QuestWords = {
  name: 'The bottle',
  asks: [
    mags('There’s a bottle on the town beach! Letter in it! I saw it from the boat! I waved!'),
    mags('Can’t stop for it, I’d run aground on somebody’s sandcastle! You’ve got the legs for it!'),
  ],
  asksAgain: [mags('Bottle’s still there! I waved again! I think it waved back! It might have been the tide!')],
  about: 'There’s a bottle on the sand below the high street, with a letter in it.',
  yes: [mags('Good! Bring it here! Don’t read it! Read it a bit!')],
  notNow: [mags('Right you are! It’s got this far without us!')],
  steps: [
    {
      kind: 'find',
      label: 'Pick up the bottle',
      next: 'Find the bottle, on the beach below the high street',
      waiting: 'Town beach! Down the steps! Look for something that isn’t a cat!',
      says: [
        tell('A green bottle, with a letter in it. The stopper’s gone, and the sea’s been reading over the top.'),
        tell('It smells of salt, and slightly of ginger beer.'),
      ],
    },
    {
      kind: 'give',
      label: 'Give Mags the bottle',
      next: 'Take the bottle to Mags, at the harbour',
      waiting: 'Have you got it? Is it a map? Don’t tell me! Is it?',
      says: [
        mags('“To whoever finds this. I’m nine. I live by the sea. What’s it like where you are?”'),
        mags('No name! It’s got a drawing of a dog! Look at that dog! That’s a GOOD dog!'),
        mags('It wants a stopper, whatever we do with it! One more tide and that dog’s soup!'),
      ],
    },
    {
      kind: 'make',
      part: 'bottle-stopper',
      thing: 'the bottle',
      carry: 'the stopper',
      where: 'by Mags’s boat',
      broken: 'A green bottle, with nothing in the top of it but weather.',
      waiting: 'Measure the neck! I’ve had my thumb in it since you left!',
      measured: 'One narrow neck, a bit chipped. It wants to be pushed in hard, and then not come out.',
      fitted: [
        tell('In it goes, with a squeak. Mags holds it upside down over her own head to check.'),
        mags('Dry! Well, I was wet already! But it wasn’t the bottle!'),
      ],
      mended: 'The bottle, with a stopper in it. The dog’s keeping dry.',
      cracked: 'Stopper’s split! Caught it just in time! The dog’s fine! The dog’s on my hot water bottle! Another?',
      looksWrong: {
        'droops': 'The stopper has gone soft at the top. The dog’s still dry. It looks a little bit worried.',
        'too-loose': 'The stopper rattles in the neck. The dog in the drawing looks as if it’s heard something.',
      },
    },
    {
      kind: 'choose',
      question: 'You’ve both written something on the back. It could go on its way, or stop here on the boat.',
      next: 'Decide about the bottle, with Mags',
      waiting: 'Well? In it goes, or up it goes?',
    },
  ],
  answers: {
    send: {
      label: 'Send it on its way',
      about: 'Out on the next tide, with two answers in it',
      says: [
        mags('That’s it! Off you go! Mind the ferry!'),
        tell('It goes out past the wall, bobbing. Mags waves until it’s a dot. Then she waves at the dot.'),
      ],
      ends: [mags('Drew it a cat, on the back! So they’ve got one of each now!')],
      after: 'An empty bollard, with a ring where a bottle stood. Mags checks the horizon every morning, for a dog.',
      called: 'the bollard',
    },
    keep: {
      label: 'Keep it on the boat',
      about: 'It’s come a long way already',
      says: [
        mags('Right! You’re crew! Best bunk! That’s the one without the leak!'),
        tell('She ties it on with a bow. It’s a very good bow. She says she’s only ever done the one.'),
      ],
      ends: [mags('I tell it where we’re going, every morning! It asked what it’s like! So I say!')],
      after: 'A green bottle, tied on with a bow. It gets told the weather before anybody else does.',
    },
  },
}
