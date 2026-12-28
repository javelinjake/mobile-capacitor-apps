import type { VillageId } from '@ld/little-fixing-core'
import type { Brush } from '@/world/art/paint'
import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

/** Each village as the map has it, about 60 tall. `x` is the middle, and `ground` where it stands. A new one is a file like the other, and a line here. */
export const villagesOnTheMap: Record<VillageId, (brush: Brush, x: number, ground: number) => void> = {
  'much-rattling': muchRattling,
  'nether-creak': netherCreak,
  'great-wobbling': greatWobbling,
}
