import type { Choice, Meter, Side } from '../types'
import { CONFIG } from '../config'
import { METERS } from '../types'
import { changeTo } from './decide'

/** How big a dot to show over a meter while the card is held. It never says which way the meter will go. */
export type Dot = 'none' | 'small' | 'big'

function dotFor(change: number): Dot {
  if (change === 0)
    return 'none'
  return Math.abs(change) >= CONFIG.bigDot ? 'big' : 'small'
}

export function dotsFor(choice: Choice, count: number): Record<Meter, Dot> {
  const dots = { residents: 'none', budget: 'none', echo: 'none', ducks: 'none' } as Record<Meter, Dot>
  for (const meter of METERS)
    dots[meter] = dotFor(changeTo(meter, choice, count))
  return dots
}

export interface Lean {
  side: Side
  /** True once letting go would decide it. */
  decides: boolean
  /** How solid the stamp is, from 0 to 1. */
  stamp: number
}

/** What a drag means. Right is yes and left is no. Nothing at all until it has gone far enough to be on purpose. */
export function leanOf(distance: number, cardWidth: number): Lean | undefined {
  const share = Math.abs(distance) / cardWidth
  if (share <= CONFIG.drag.dots)
    return undefined
  return {
    side: distance > 0 ? 'yes' : 'no',
    decides: share > CONFIG.drag.decide,
    stamp: Math.min(1, share / CONFIG.drag.decide),
  }
}
