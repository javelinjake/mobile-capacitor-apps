import { countdownBeat } from '@ld/native'
import { useEffect, useRef } from 'react'
import { haptics } from '@/lib/feedback/haptics'

/**
 * Ticks the phone as a timer runs down through its last `fromSeconds` seconds, stronger as it nears zero (the
 * strengths come from `countdownBeat`). It fires once as each whole second starts, however often the screen redraws,
 * and never for the second it first sees, so a player who joins late is not buzzed for a second already under way.
 */
export function useCountdownHaptics(remainingMs: number, enabled = true, fromSeconds = 10) {
  const last = useRef<number | null>(null)
  const seconds = Math.ceil(remainingMs / 1000)
  useEffect(() => {
    if (!enabled) {
      last.current = null
      return
    }
    if (last.current !== null && seconds < last.current && seconds >= 1 && seconds <= fromSeconds)
      countdownBeat(haptics, seconds)
    last.current = seconds
  }, [seconds, enabled, fromSeconds])
}
