import { useEffect, useRef } from 'react'

/**
 * Calls `onSecond(secondsLeft)` once each time a countdown ticks over to a new whole second, from `from` seconds left
 * down to 1 (the last ten of an answer clock, say). `remainingMs` comes from the caller's clock and may update many
 * times a second; each second fires once, however often it renders. Nothing fires above `from` or at 0.
 */
export function useSecondTick(remainingMs: number | null, onSecond: (secondsLeft: number) => void, from = 10): void {
  const last = useRef<number | null>(null)
  const callback = useRef(onSecond)
  callback.current = onSecond
  const seconds = remainingMs === null ? null : Math.ceil(Math.max(0, remainingMs) / 1000)
  useEffect(() => {
    if (seconds === null) {
      last.current = null
      return
    }
    if (seconds === last.current)
      return
    last.current = seconds
    if (seconds >= 1 && seconds <= from)
      callback.current(seconds)
  }, [seconds, from])
}
