import type { Go, Pad, Stop, Touch } from '../src'
import { newStop, playAll as playEach, settle } from '../src'

/** The quickest machine there is: nobody can do better than 1.27 with it. */
export const QUICKEST: Go = { stopsAfter: 1500, jackUp: 120, nutOff: 300, tyre: 150, nutOn: 450, jackDown: 100 }

const ms = (seconds: number) => Math.round(seconds * 1000)

export const hold = (pad: Pad, at: number): Touch => ({ pad, kind: 'down', at: ms(at) })
export const letGo = (pad: Pad, at: number): Touch => ({ pad, kind: 'up', at: ms(at) })
export const swipe = (at: number): Touch => ({ pad: 'tyre', kind: 'swipe', at: ms(at) })
/** The old tyre swiped off at one moment, and the new one sitting on the hub by another. */
export const swipeBoth = (offAt: number, onBy: number): Touch[] => [swipe(offAt), swipe(onBy - 0.15)]

/** Plays touches in order on the quickest machine, then lets it finish whatever it was doing. */
export function playAll(touches: readonly (Touch | Touch[])[], go: Go = QUICKEST): Stop {
  return settle(playEach(newStop(go), touches.flat()), 60_000)
}

/** The stop in the designs: 2.187, part by part. */
export const DESIGNED: Go = { ...QUICKEST, nutOff: 340, nutOn: 510 }
export const designedTouches: Touch[] = [
  hold('jack', 0.094),
  hold('gun', 0.305),
  letGo('gun', 0.7),
  swipe(0.82),
  swipe(1.197),
  hold('gun', 1.455),
  letGo('gun', 2.0),
  letGo('jack', 2.087),
]
