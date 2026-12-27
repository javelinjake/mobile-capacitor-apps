import type { VillageStory } from '../types'
import { looks, neat, says } from './bench'
import { finale } from './finale'
import { parts } from './parts'
import { atHome, people } from './people'
import { scenes } from './scenes'

/** Everything said in Nether Creak, and everything said about it at home. */
export const netherCreak: VillageStory = {
  known: {
    nobodyKnows: 'Further down the line. Arthur says it’s two villages, and they’re not speaking.',
    before: 'Round a mill pond, and nothing in it goes round.',
    after: 'Round a mill pond, and all of it goes round. The ferry lands on both sides.',
  },
  gift: {
    before: 'Perpetua says that if the wheel ever turned, there’d be more turning than they’d know what to do with.',
    after: 'Mill power, by a wire over the hill. One of your printers is twice as quick. And a frog to print, from Osk.',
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
