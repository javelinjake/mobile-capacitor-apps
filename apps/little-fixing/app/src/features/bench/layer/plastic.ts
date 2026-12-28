import type { PlasticId } from '@ld/little-fixing-core'
import type { Stuff } from '@/world/art/mat/carve'
import { PLASTICS } from '@/world/art/mat/plastics'

/** What a line of it looks like going down. Before you have chosen, it is in the plastic everybody starts with. */
export const lineIn = (plastic: PlasticId | null): Stuff => PLASTICS[plastic ?? 'PLA']
