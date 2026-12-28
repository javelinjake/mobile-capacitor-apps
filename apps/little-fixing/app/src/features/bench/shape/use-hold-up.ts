import { useCallback, useEffect, useRef, useState } from 'react'

export interface Held { lift: number, aside: number }
const DOWN: Held = { lift: 0, aside: 0 }
/** Off the paper, a wiggle in the hole, and back, with how long each lasts in milliseconds. */
const GOES = [[2, 0, 60], [5, 0, 130], [5, -1, 90], [5, 1, 90], [5, -1, 90], [5, 0, 120], [2, 0, 60], [0, 0, 0]] as const

/** Holds up what you have drawn to where it goes, for a moment. With "Steady lights" on it stays where it is. */
export function useHoldUp(isCalm: boolean): { held: Held, holdUp: () => void } {
  const [held, setHeld] = useState(DOWN)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const holdUp = useCallback(() => {
    clearTimeout(timer.current)
    if (isCalm)
      return
    const go = (index: number) => {
      const [lift, aside, stays] = GOES[index]!
      setHeld({ lift, aside })
      if (index + 1 < GOES.length)
        timer.current = setTimeout(() => go(index + 1), stays)
    }
    go(0)
  }, [isCalm])
  return { held, holdUp }
}
