import type { Sprite } from './types'
import { isTideOut } from '@ld/little-fixing-core'
import { paintBeachSign, paintFootprints, paintWayDown } from '../art/beach/ways'
import { whileIt } from './harbour-helpers'
import { still } from './helpers'

/** The two ways to the beach, as you see them from the high street and from the harbour. */

/** Not on the first four mornings. There is enough to look at. */
const isOpen = { now: whileIt(isTideOut) }

export const alongTheSand: Sprite[] = [
  still('footprints', 218, 366, paintFootprints, { ...isOpen, layer: 'floor' }),
  still('beach-sign', 214, 350, () => paintBeachSign('right'), isOpen),
]

export const downBelowTheRoad: Sprite[] = [
  still('way-down', 476, 528, paintWayDown, { layer: 'floor' }),
  still('beach-sign', 506, 454, () => paintBeachSign('left')),
]
