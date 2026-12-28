import type { VillageStory } from '../types'
import { looks, neat, says } from './bench'
import { customers } from './customers'
import { finale } from './finale'
import { parts } from './parts'
import { atHome, people } from './people'
import { scenes } from './scenes'

/** Everything said in Much Rattling, and everything said about it at home. */
export const muchRattling: VillageStory = {
  known: {
    nobodyKnows: 'Down the line. Arthur says you’ll hear it before you see it.',
    before: 'Under the viaduct, and everything’s coming loose.',
    after: 'Under the viaduct, and as quiet as you like. On the hour, it’s worth stopping to listen.',
  },
  gift: {
    before: 'Hilda keeps looking at the lane, and then at you. It’s a long lane, she says. There’s room in it.',
    after: 'A table of your own in the lane, once a week. And a rocking horse to print, from Bea.',
  },
  parts,
  looks,
  says,
  neat,
  people,
  atHome,
  scenes,
  finale,
  customers,
}
