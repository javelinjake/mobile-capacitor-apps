import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from './types'
import { bathroom } from './bathroom'
import { garage } from './garage'

export const homeMore = { bathroom, garage } satisfies Partial<Record<RoomId, Place>>
