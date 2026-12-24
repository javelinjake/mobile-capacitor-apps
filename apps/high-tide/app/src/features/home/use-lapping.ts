import type { Beach, Scoop } from '@ld/high-tide-core'
import { createFixedStep } from '@ld/game'
import { startTide, stepTide } from '@ld/high-tide-core'
import { useState } from 'react'

/** Little waves of a few sizes, over and over, none of them big enough to reach anything. */
const SIZES = [0.55, 0.75, 0.5, 0.65, 0.85, 0.6]
const WAVES = Array.from({ length: 600 }, (_, index) => SIZES[index % SIZES.length]!)

/** A beach with the sea just lapping at it, for behind the name of the game. */
export function useLapping(beach: Beach, scoops: readonly Scoop[]) {
  const [sea] = useState(() => {
    // The river is left out, because it would have the castle in a minute.
    const start = () => startTide({ ...beach, waves: WAVES, springs: undefined, isDouble: undefined, isQuick: undefined }, scoops)
    const steps = createFixedStep(1000 / 60, 4)
    let tide = start()
    return {
      getTide: () => tide,
      onFrame(milliseconds: number) {
        if (tide.isOver)
          tide = start()
        steps.advance(milliseconds, () => stepTide(tide))
      },
    }
  })
  return sea
}
