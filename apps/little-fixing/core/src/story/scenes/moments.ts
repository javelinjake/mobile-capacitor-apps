import type { Scene } from '../types'
import { tell, voice } from '../say'
import { after, all, any, between, daysAfter, isMusicOut, lit, not, seen, today, trainIsIn } from '../when'

const olwen = voice('Olwen')
const ines = voice('Ines')
const arthur = voice('Arthur')
const tomasz = voice('Tomasz')
const joyce = voice('Joyce')
const lall = voice('Mrs Lall')
const fitz = voice('Fitz')
const pat = voice('Pat')
const sunita = voice('Sunita')
const cole = voice('Mr Cole')
const dov = voice('Dov')
const noor = voice('Noor')
const kit = voice('Kit')

/** Small scenes, where somebody ends up somewhere other than where they started. */
export const moments: Scene[] = [
  {
    id: 'olwen-licence',
    rooms: ['pier'],
    cast: ['Olwen'],
    when: after('big-wheel-gear'),
    says: [
      olwen('Twenty years I’ve paid the licence on this pier. For a wheel that didn’t turn.'),
      olwen('They said, Olwen, what for? I said, just in case.'),
      olwen('Well. There it is, up there, going round. That’s the case.'),
    ],
  },
  {
    // The first visitor asks what no local has asked in years.
    id: 'first-train',
    rooms: ['station'],
    cast: ['Ines', 'Arthur'],
    when: after('ticket-machine-gear'),
    says: [
      arthur('The train now arriving is a train. There’s somebody on it. There’s somebody on it!'),
      ines('Hello. Why’s your lighthouse off?'),
      arthur('We regret that there is no answer to that at this time.'),
    ],
  },
  {
    // The first train goes as he says it. On any other day it has gone already, or it is still there and he has to wait.
    id: 'tomasz-stays',
    rooms: ['station'],
    cast: ['Tomasz', 'Arthur'],
    when: all(after('guards-whistle'), seen('first-train'), any(today('ticket-machine-gear'), not(trainIsIn))),
    says: [
      tomasz('PEEP! She’s gone without me! Lovely sight! I’ve never seen her from the outside.'),
      arthur('The train has left without its guard.'),
      arthur('The guard is standing next to me. Waving.'),
    ],
  },
  {
    // "Oh, somebody is": it was Joyce on the bench.
    id: 'joyce-stays',
    rooms: ['station'],
    cast: ['Joyce', 'Arthur'],
    when: after('bench-end-caps'),
    says: [
      joyce('I only came up for a cup of tea. That was three pots ago.'),
      arthur('Would the last customer in the buffet please stay exactly where she is.'),
      joyce('I’ll just see this one out, then.'),
    ],
  },
  {
    id: 'ines-writes',
    rooms: ['cafe'],
    with: 'Ines',
    cast: ['Ines'],
    when: daysAfter('suitcase-wheel', 2),
    says: [
      ines('I wrote about this place. Two thousand words. I only sat down to write a list.'),
      ines('I said the chips were good and the lighthouse was off. People are coming to see both.'),
    ],
  },
  {
    // Any Tuesday but the one you mended it.
    id: 'lall-tuesday',
    rooms: ['street'],
    cast: ['Mrs Lall'],
    when: isMusicOut,
    says: [
      tell('A music box, through an open window. It’s the whole tune, twice.'),
      lall('It is Tuesday. It is not anybody’s birthday. I simply wound it.'),
      lall('I had been saving it, you see. One forgets what for.'),
    ],
  },
  {
    id: 'fitz-cup',
    rooms: ['allotments'],
    cast: ['Fitz', 'Pat'],
    when: daysAfter('marrow-cradle', 1),
    says: [
      fitz('I’ve won. I’ve looked at it from every side. Here, Pat. Take it away.'),
      pat('There’s soil in it.'),
      fitz('That’s compost. That’s the good compost. Don’t make me say anything else.'),
    ],
  },
  {
    // While she is there for the teas at ten and three, and not at eight in the morning in an empty canteen.
    id: 'sunita-canteen',
    rooms: ['works'],
    with: 'Sunita',
    cast: ['Sunita'],
    when: all(daysAfter('canteen-urn-tap', 1), between(10, 15)),
    says: [
      sunita('First sitting, love. Eleven people. Mum used to do ninety, but she’d have counted eleven.'),
      sunita('That’s her mug. She only had the one rule. Nobody drinks it standing up. So sit down, love.'),
    ],
  },
  {
    id: 'cole-unbearable',
    rooms: ['arcade'],
    cast: ['Mr Cole'],
    when: after('ghost-train-jaw', 'pattern-drawer-pulls'),
    says: [
      cole('They’ve found the drawing of my ghost. In those drawers. Somebody did his smile nine times.'),
      cole('Nine times, to get it right. I’ve told everyone. I’ve told the ducks. I’m being unbearable.'),
    ],
  },
  {
    // The press that made the mark on everything.
    id: 'dov-gives-back',
    rooms: ['works'],
    cast: ['Dov'],
    when: all(after('pattern-drawer-pulls'), (_, save) => save.place.startsWith('works')),
    says: [
      dov('I bought this out of here when it shut. Never switched it on. It didn’t seem right.'),
      dov('It’s yours. No? Fine, it’s yours and I carry it in. You drive a hard bargain.'),
      tell('It’s an iron press, about the size of a toaster. It makes two letters. M F.'),
    ],
  },
  {
    id: 'noor-unsigns',
    rooms: ['harbour'],
    with: 'Noor',
    cast: ['Noor'],
    when: daysAfter('lens-gear', 1),
    says: [
      noor('There is no form for unsigning a form. So I wrote one. It’s one line long.'),
      noor('Harbour open at night. Signed, me. I went over the full stop twice.'),
    ],
  },
  {
    id: 'kits-plan',
    with: 'Kit',
    when: lit,
    says: [
      kit('I’m still going. I’ve just changed the plan. The old plan was only the going bit.'),
      kit('You can see the way out at night now. So you can see the way back. So I’ll do both.'),
    ],
  },
]
