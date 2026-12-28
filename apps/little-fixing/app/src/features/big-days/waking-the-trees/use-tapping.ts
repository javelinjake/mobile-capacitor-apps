import type { wakingGame } from '@ld/little-fixing-core'
import { wakingGame as game } from '@ld/little-fixing-core'
import { useRef, useState } from 'react'
import { useFrames } from '../use-frames'

/** A breath before he starts, and a longer one when he has just had to say something. */
const [BREATH, LONG_BREATH] = [0.25, 1.4]

export interface Tapping {
  isOn: boolean
  start: (beat: wakingGame.Beat, isAgain?: boolean) => void
  stop: () => void
}

/** Fitz tapping a beat out, in his own time. `onKnock` is each one as it comes, and `onEnd` is a moment after the last. */
export function useTapping(onKnock: (knock: number) => void, onEnd: () => void): Tapping {
  const [times, setTimes] = useState<readonly number[] | null>(null)
  const clock = useRef(0)
  const next = useRef(0)

  useFrames(times !== null, (seconds) => {
    clock.current += seconds
    while (next.current < times!.length && times![next.current]! <= clock.current)
      onKnock(next.current++)
    if (clock.current >= times!.at(-1)! + game.REST) {
      setTimes(null)
      onEnd()
    }
  })

  return {
    isOn: times !== null,
    start: (beat, isAgain = false) => {
      clock.current = isAgain ? -LONG_BREATH : -BREATH
      next.current = 0
      setTimes(game.knocksAt(beat, isAgain))
    },
    stop: () => setTimes(null),
  }
}
