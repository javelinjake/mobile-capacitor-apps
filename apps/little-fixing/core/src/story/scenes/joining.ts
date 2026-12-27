import type { Scene } from '../types'
import { tell, voice } from '../say'
import { all, helps, isEvening } from '../when'

const bex = voice('Bex')
const dev = voice('Dev')
const marta = voice('Marta')
const tomasz = voice('Tomasz')
const wren = voice('Wren')

/** Five people ask to work with you. Nobody is hired. */
export const joining: Scene[] = [
  {
    id: 'bex-joins',
    rooms: ['shop'],
    with: 'Bex',
    cast: ['Bex'],
    when: helps('Bex'),
    says: [
      bex('You can’t be in here and out there. I’ve watched you try.'),
      bex('I’ll do the till. I’ve had an apron in my bag since Tuesday.'),
      tell('Bex minds the shop now, and puts your next plate on when a printer’s done.'),
    ],
  },
  {
    // The first evening there are enough printers to need looking after. The fifth is the first one in the works.
    id: 'dev-joins',
    rooms: ['shop', 'works'],
    with: 'Dev',
    cast: ['Dev'],
    when: all(helps('Dev'), isEvening),
    says: [
      dev('I saw all your lights on from the bus stop. I stood there for a bit. It looked warm.'),
      dev('I could put the next ones on, nights. I’d only be somewhere else, awake.'),
      tell('Dev puts your next plates on overnight from now on. Lay them out, and they’ll wait.'),
    ],
  },
  {
    id: 'marta-joins',
    rooms: ['street'],
    with: 'Marta',
    cast: ['Marta'],
    when: helps('Marta'),
    says: [
      marta('I’ve seen how you tape a box. I’m not saying anything. I’m just going to do it for you.'),
      marta('I got a child into a snowsuit every day for four winters. I can wrap anything.'),
      // Not a word about who carries them: with the belt in, Tomasz does.
      tell('Marta tapes up the boxes from now on.'),
    ],
  },
  {
    id: 'tomasz-joins',
    rooms: ['works'],
    with: 'Tomasz',
    cast: ['Tomasz'],
    when: helps('Tomasz'),
    says: [
      tomasz('The parcels are early, and they’re just sitting there. Being early. I could take them to Pat.'),
      tomasz('I’ve got a bike and a hat. I’d be late, but they’re early, so it comes out about right.'),
      tell('Tomasz takes the parcels to Pat from now on.'),
    ],
  },
  {
    id: 'wren-joins',
    rooms: ['works'],
    with: 'Wren',
    cast: ['Wren'],
    when: helps('Wren'),
    says: [
      wren('I took your callipers apart and put them back. There’s a bit left over. It’s only a small bit.'),
      wren('Can I do the ones you’ve already done? I know where they all go. I’m asking properly.'),
      tell('If something you’ve mended gives way, print another and Wren will fit it.'),
    ],
  },
]
