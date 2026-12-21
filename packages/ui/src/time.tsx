import { useNow } from '@ld/react-utils'
import { useEffect, useRef } from 'react'

const pad = (value: number) => String(value).padStart(2, '0')

/** Whole seconds left, rounded up, so "0:01" shows until the very end and 0 means done. */
function secondsLeft(ms: number) {
  return Math.max(0, Math.ceil(ms / 1000))
}

/** `HH:MM:SS`, e.g. `04:07:09`. */
export function formatClock(ms: number): string {
  const total = secondsLeft(ms)
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`
}

/** `1h 05m` from an hour up, `m:ss` under it. */
export function formatShort(ms: number): string {
  const total = secondsLeft(ms)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  return hours > 0 ? `${hours}h ${pad(minutes)}m` : `${minutes}:${pad(total % 60)}`
}

/** An ISO 8601 duration for `<time dateTime>`, e.g. `PT4H7M9S`. */
export function isoDuration(ms: number): string {
  const total = secondsLeft(ms)
  return `PT${Math.floor(total / 3600)}H${Math.floor((total % 3600) / 60)}M${total % 60}S`
}

/**
 * Counts down to `to` (epoch ms). Pass `now` from `useServerNow` so a phone with a wrong clock still counts right;
 * without it the device clock is used. `onDone` runs once when it reaches zero (again if `to` moves and is reached).
 */
export function Countdown({
  to,
  now,
  format = 'clock',
  onDone,
  className = '',
}: {
  to: number
  now?: number
  format?: 'clock' | 'short'
  onDone?: () => void
  className?: string
}) {
  const deviceNow = useNow(1000)
  const current = now ?? deviceNow
  const remaining = Math.max(0, to - current)
  const done = remaining === 0

  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])
  useEffect(() => {
    if (done)
      onDoneRef.current?.()
  }, [done, to])

  return (
    <time className={`ld-tabular ${className}`} dateTime={isoDuration(remaining)}>
      {format === 'clock' ? formatClock(remaining) : formatShort(remaining)}
    </time>
  )
}

/** Under this much time left the timer turns to the error colour, unless `warningMs` says otherwise. */
const TIMER_WARNING_MS = 5000

/**
 * A draining answer timer: a label, the seconds left in big type and a bar that empties. Presentational: the parent
 * owns the clock (`useGameClock`, `useNow`) and passes `remainingMs`.
 */
export function TimerBar({
  totalMs,
  remainingMs,
  label = 'Time left',
  warningMs = TIMER_WARNING_MS,
  className = '',
}: {
  totalMs: number
  remainingMs: number
  label?: string
  /** Time left at which it turns to the error colour and the seconds start to pulse. */
  warningMs?: number
  className?: string
}) {
  const remaining = Math.max(0, Math.min(totalMs, remainingMs))
  const fraction = totalMs > 0 ? remaining / totalMs : 0
  const warning = remaining < warningMs

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex items-end justify-between gap-3">
        <span className="ld-label text-sm text-base-content/70">{label}</span>
        <span role="timer" data-warning={warning || undefined} className={`ld-display ld-tabular text-7xl leading-[0.9] ${warning ? 'text-error' : 'text-primary'}`}>
          {/* Keyed by the second so each one pulses in as it ticks over, once the warning starts. */}
          <span key={warning ? Math.ceil(remaining / 1000) : 'calm'} className={`inline-block ${warning ? 'ld-tick' : ''}`}>{formatShort(remaining)}</span>
        </span>
      </div>
      <div className="h-2 bg-base-300" aria-hidden="true">
        <div
          className={`h-full transition-[width] duration-200 ease-linear ${warning ? 'bg-error' : 'bg-primary'}`}
          style={{ width: `${fraction * 100}%` }}
        />
      </div>
    </div>
  )
}
