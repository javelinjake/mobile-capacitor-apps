import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from '../../types'
import { ferryHouse } from './ferry-house'
import { mill } from './mill'
import { pond } from './pond'

/** The three rooms of Nether Creak, in the order you find them. */
export const netherCreak = {
  'nether-creak': pond,
  'mill': mill,
  'ferry-house': ferryHouse,
} satisfies Partial<Record<RoomId, Place>>
