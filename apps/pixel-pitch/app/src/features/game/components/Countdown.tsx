import { useEffect, useRef } from 'react'
import { countdownWords } from '../lib/time-words'

const RETRY = 30_000

/**
 * Counts down to a server time. `now` is the server's clock (`useServerNow`), so a phone with a wrong clock still
 * counts right, and every countdown on a screen ticks on the one shared second. Calls `onDone` when it reaches zero
 * (the hub syncs then, to play the match), and again every 30 seconds while it still shows Now: the sync at kick-off
 * can fail, or come before the server has played the match, and nothing else would ask again.
 */
export function Countdown({ to, now, onDone }: { to: number, now: number, onDone?: () => void }) {
  const done = now >= to
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])
  useEffect(() => {
    if (!done)
      return
    onDoneRef.current?.()
    const retry = setInterval(() => onDoneRef.current?.(), RETRY)
    return () => clearInterval(retry)
  }, [done])

  return <span className="tabular-nums">{done ? 'Now' : countdownWords(to - now)}</span>
}
