import type { VillageStory } from '../types'
import { looks, neat, says } from './bench'
import { finale } from './finale'
import { parts } from './parts'
import { atHome, people } from './people'
import { scenes } from './scenes'

/** Everything said in Great Wobbling, and everything said about it at home. */
export const greatWobbling: VillageStory = {
  known: {
    nobodyKnows: 'The end of the line, up a mountain. Arthur’s got a chalk mark on the floor for where you should stand.',
    before: 'On stilts, up a mountain. It leans to whichever side you’re on, and nobody minds. They all say so.',
    after: 'On stilts, up a mountain, and as still as a table. They’ve kept the name.',
  },
  gift: {
    before: 'Morwenna keeps looking along the cable, past the top, and asking how far it is to your garden.',
    after: 'Post by cable car. Order plastic by five, and it’s on your step at seven that night. And a boat to print.',
  },
  parts,
  looks,
  says,
  neat,
  people,
  atHome,
  scenes,
  finale,
}
