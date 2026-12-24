import type { Tide } from '@ld/high-tide-core'
import { ACROSS, SEA } from '@ld/high-tide-core'

/** How loud the sea is while nothing is happening. */
export const CALM = 0.18
/** A wave this high is as loud as it gets. The biggest on a Storms beach are about here. */
const LOUDEST_WAVE = 3.6
const MIDDLE = Math.floor(ACROSS / 2)

/** How loud the sea is at a moment, from 0 to 1: how high the water stands at the edge of the sand. */
export function seaLoudness({ water, step }: Pick<Tide, 'water' | 'step'>, calmDepth: number): number {
  if (step === 0)
    return CALM
  const rise = Math.max(0, water[(SEA - 1) * ACROSS + MIDDLE]! - calmDepth)
  return Math.min(1, CALM + (1 - CALM) * rise / LOUDEST_WAVE)
}

/** How deep it is there before the first wave. */
export const calmDepthOf = ({ water }: Pick<Tide, 'water'>) => water[(SEA - 1) * ACROSS + MIDDLE]!
