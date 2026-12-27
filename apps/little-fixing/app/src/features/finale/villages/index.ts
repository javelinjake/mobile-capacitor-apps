import type { VillageId } from '@ld/little-fixing-core'
import type { VillageFinale } from '../types'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

/** How each village ends. A new one is a file like the other, and a line here. */
export const finales: Record<VillageId, VillageFinale> = {
  'much-rattling': muchRattling,
  'nether-creak': netherCreak,
}
