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
