import { useEffect, useRef } from 'react'

const RETRY = 30_000

function format(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours > 0 ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${minutes}:${String(seconds).padStart(2, '0')}`
}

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

  return <span className="tabular-nums">{done ? 'Now' : format(to - now)}</span>
}
