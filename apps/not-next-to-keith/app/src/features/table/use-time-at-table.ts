import { useCallback, useEffect, useRef } from 'react'
import { steadyNow } from '@/lib/clock'

/**
 * How long the player has been looking at this table, in seconds. It stops while the app is in the background, so a
 * wedding left over lunch does not take an hour. `before` is the time from an earlier sitting.
 */
export function useTimeAtTable(before: number): () => number {
  const earlier = useRef(before)
  const since = useRef<number | null>(null)

  const secondsNow = useCallback(() => {
    const sitting = since.current === null ? 0 : (steadyNow() - since.current) / 1000
    return Math.round(earlier.current + sitting)
  }, [])

  useEffect(() => {
    const start = () => {
      since.current ??= steadyNow()
    }
    const stop = () => {
      earlier.current = secondsNow()
      since.current = null
    }
    const onChange = () => document.visibilityState === 'visible' ? start() : stop()
    onChange()
    document.addEventListener('visibilitychange', onChange)
    return () => {
      document.removeEventListener('visibilitychange', onChange)
      stop()
    }
  }, [secondsNow])

  return secondsNow
}
