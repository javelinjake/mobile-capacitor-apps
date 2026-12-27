import type { RoomId, VillageId } from '@ld/little-fixing-core'
import type { RoomMonths } from '../things'
import type { Surface, VillageMonths } from './types'
import { greatWobbling } from './great-wobbling'
import { muchRattling } from './much-rattling'
import { netherCreak } from './nether-creak'

export type { Surface } from './types'

/** The year in every village down the line. A new one is a file like the other, and a line here. */
const ALL: Record<VillageId, VillageMonths> = {
  'much-rattling': muchRattling,
  'nether-creak': netherCreak,
  'great-wobbling': greatWobbling,
}

const every = Object.values(ALL)
export const villageMonths: Partial<Record<RoomId, RoomMonths>> = Object.assign({}, ...every.map(({ brings }) => brings))
export const villageJugs: Partial<Record<RoomId, Surface>> = Object.assign({}, ...every.map(({ jugs }) => jugs))
export const villageKept: Partial<Record<RoomId, readonly string[]>> = Object.assign({}, ...every.map(({ kept }) => kept))
export const villageSheltered: Partial<Record<RoomId, readonly string[]>> = Object.assign({}, ...every.map(({ sheltered }) => sheltered))
