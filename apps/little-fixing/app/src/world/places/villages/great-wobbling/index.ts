import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from '../../types'
import { cafe } from './cafe'
import { platform } from './platform'
import { top } from './top'

/** The three rooms of Great Wobbling, in the order you find them. */
export const greatWobbling = {
  'great-wobbling': platform,
  'spirit-level': cafe,
  'top-station': top,
} satisfies Partial<Record<RoomId, Place>>
