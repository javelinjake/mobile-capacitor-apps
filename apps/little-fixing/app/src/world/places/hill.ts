import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from './types'
import { dome } from './dome'
import { observatory } from './observatory'

export const hill = { observatory, dome } satisfies Partial<Record<RoomId, Place>>
