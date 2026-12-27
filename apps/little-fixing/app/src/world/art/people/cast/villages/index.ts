import type { VillagePerson } from '@ld/little-fixing-core'
import type { Figure } from '../../draw'
import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

/** Everybody down the line. A new village is a file like the other, and a line here. */
export const villagers: Record<VillagePerson, Figure> = {
  ...muchRattling,
  ...netherCreak,
  ...greatWobbling,
}
