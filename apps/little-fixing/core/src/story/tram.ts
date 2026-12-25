import type { Chat } from './types'
import { voice } from './say'
import { after, seen, wrenIsAsleep } from './when'

const len = voice('Len')
const pat = voice('Pat')
const dev = voice('Dev')
const mags = voice('Mags')
const noor = voice('Noor')
const wren = voice('Wren')
const dov = voice('Dov')
const lall = voice('Mrs Lall')
const fitz = voice('Fitz')
const joyce = voice('Joyce')
const kit = voice('Kit')
const cole = voice('Mr Cole')
const arthur = voice('Arthur')
const ines = voice('Ines')
const olwen = voice('Olwen')
const ida = voice('Ida')

/** Ten things overheard on the tram. Four of them are true from the first ride. */
export const chats: Chat[] = [
  {
    id: 'postcard',
    riders: ['Pat', 'Dev'],
    says: [
      pat('There’s a card for you, Dev. Your aunt’s knee is better. I haven’t read it.'),
      dev('Which knee?'),
      pat('Both, in the end.'),
    ],
  },
  {
    id: 'rocking',
    riders: ['Mags', 'Noor'],
    says: [
      mags('It doesn’t rock! How do you know you’re going anywhere if it doesn’t rock!'),
      noor('The view changes, Mags.'),
      mags('That’s how they get you!'),
    ],
  },
  {
    id: 'last-stop',
    riders: ['Wren', 'Marta'],
    when: (_, save) => !wrenIsAsleep(save),
    says: [
      wren('What’s after the last stop?'),
      len('The sea.'),
      wren('Did anybody check?'),
    ],
  },
  {
    // Nobody has been able to go there until now.
    id: 'half-price',
    riders: ['Dov'],
    when: after('big-wheel-gear'),
    says: [
      dov('How much to the pier? Call it half.'),
      len('It’s nothing. You’ve got a pass.'),
      dov('Half of nothing. Done. You’re a hard man, Len.'),
    ],
  },
  {
    id: 'resting',
    riders: ['Mrs Lall', 'Dev'],
    says: [
      lall('You are asleep, Dev.'),
      dev('I’m just resting them.'),
      lall('You are resting them on my shoulder. You may continue.'),
    ],
  },
  {
    id: 'two-seats',
    riders: ['Fitz', 'Joyce'],
    when: after('hose-joint'),
    says: [
      fitz('I’ve kept two seats. That one’s for the marrow.'),
      joyce('She isn’t here, Fitz.'),
      fitz('Not today. I’m measuring.'),
    ],
  },
  {
    id: 'umbrella',
    riders: ['Kit', 'Mr Cole'],
    when: after('big-wheel-gear'),
    says: [
      kit('When I leave, I’m getting this, then a train, then a completely different train.'),
      cole('I left once. I went back for my umbrella, and I was home. It was thirty years ago.'),
      kit('That won’t happen to me. I haven’t got an umbrella.'),
    ],
  },
  {
    id: 'approaching',
    riders: ['Arthur'],
    when: after('station-clock-hand'),
    says: [
      arthur('We are now approaching the next stop.'),
      len('I do that bit, Arthur.'),
      arthur('We apologise for the interruption.'),
    ],
  },
  {
    id: 'stepping-round',
    riders: ['Ines', 'Olwen'],
    when: seen('first-train'),
    says: [
      ines('Is everybody here always mending something?'),
      olwen('No! That’s new. We used to do a lot of stepping round things.'),
    ],
  },
  {
    id: 'the-squeak',
    riders: ['Ida', 'Bex'],
    when: seen('coming-down'),
    says: [
      ida('This tram used to squeak at the corner.'),
      len('You made it a washer. Must be 1998.'),
      ida('Listen to that. Nothing at all. Best thing I ever made.'),
    ],
  },
]
