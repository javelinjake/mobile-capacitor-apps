import { useCallback, useEffect, useRef, useState } from 'react'

/** Where a loose part is knocked to, from one side of its gap to the other, and how long it stays there in milliseconds. */
const KNOCKS = [[1, 70], [-1, 90], [1, 80], [-1, 70], [0, 0]] as const

/** Picks it up and gives it a wiggle: a part with no room does not move at all, and one with a lot goes from side to side. */
export function useWiggle(isCalm: boolean): { nudge: number, wiggle: () => void } {
  const [nudge, setNudge] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const wiggle = useCallback(() => {
    clearTimeout(timer.current)
    if (isCalm)
      return
    const knock = (index: number) => {
      const [to, stays] = KNOCKS[index]!
      setNudge(to)
      if (index + 1 < KNOCKS.length)
        timer.current = setTimeout(() => knock(index + 1), stays)
    }
    knock(0)
  }, [isCalm])
  return { nudge, wiggle }
}
