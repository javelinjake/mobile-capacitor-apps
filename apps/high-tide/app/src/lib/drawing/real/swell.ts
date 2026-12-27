import type { BeachPlan } from '@ld/high-tide-core'
import { SHORE, WAVES } from '@ld/high-tide-core'

/** A wave on its way in: how far down the beach its top is, and how big it looks. */
export interface Crest { y: number, size: number }
export const MOST_CRESTS = 3

/** Units a step, which has each one breaking on the sand as the rules start to push. */
const SPEED = 1.7
const BREAKS_AFTER = 16
const GOES_ON_FOR = 14

/**
 * The waves out at sea. The rules raise and lower the whole sea at once, and only the beach has moving water, so these are
 * drawn: each comes in from the top of the screen and reaches the sand just as its push does.
 */
export function crestsAt({ waves, isQuick, isDouble }: BeachPlan, step: number): Crest[] {
  const apart = isQuick ? WAVES.quickApart : WAVES.apart
  const biggest = 3.4
  const crests: Crest[] = []
  const first = Math.max(0, Math.floor((step - WAVES.first) / apart) - 1)
  for (let wave = first; wave < Math.min(waves.length, first + 5); wave++) {
    for (const late of isDouble ? [0, WAVES.secondPush] : [0]) {
      const breaks = WAVES.first + wave * apart + late + BREAKS_AFTER
      const until = breaks - step
      if (until > 170 || until < -GOES_ON_FOR)
        continue
      // It grows as the water under it gets shallower, and it is not there at all until the tide has started.
      const near = Math.min(1, Math.max(0, 1 - until / 170))
      const ending = Math.min(1, (until + GOES_ON_FOR) / GOES_ON_FOR)
      crests.push({ y: SHORE - 4 - until * SPEED, size: Math.min(1, waves[wave]! / biggest) * (0.35 + 0.65 * near) * ending * Math.min(1, step / 30) })
    }
  }
  return crests.slice(0, MOST_CRESTS)
}
