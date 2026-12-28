import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from '../../types'
import { clockTower } from './clock-tower'
import { lane } from './lane'
import { teaRoom } from './tea-room'

/** The three rooms of Much Rattling, in the order you find them. */
export const muchRattling = {
  'much-rattling': lane,
  'tea-room': teaRoom,
  'clock-tower': clockTower,
} satisfies Partial<Record<RoomId, Place>>
