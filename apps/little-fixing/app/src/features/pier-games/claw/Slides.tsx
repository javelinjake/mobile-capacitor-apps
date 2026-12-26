import type { Over } from '@ld/little-fixing-core'
import type { MouseEvent, PointerEvent } from 'react'
import { slideBy } from '@ld/little-fixing-core'
import { useEffect, useRef } from 'react'
import { haptics } from '@/lib/feedback'
import { WAYS } from './ways'

/** Milliseconds a thumb is down before it goes on by itself, and then between one notch and the next. */
const HOLDS = 380
const REPEATS = 150

/** Four buttons for the claw: a notch a press, and on along for as long as you hold one. The phone ticks for the press and not for the rest. */
export function Slides({ over, isOff, onSlide }: { over: Over, isOff: boolean, onSlide: (by: Partial<Over>) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef(onSlide)
  useEffect(() => {
    latest.current = onSlide
  })
  const stop = () => clearTimeout(timer.current)
  useEffect(() => stop, [])
  // Nothing goes on moving once there is nothing to move.
  useEffect(() => {
    if (isOff)
      stop()
  }, [isOff])

  function hold(event: PointerEvent, by: Partial<Over>) {
    if (event.button > 0 || isOff)
      return
    haptics.tick('light')
    latest.current(by)
    stop()
    const again = () => {
      latest.current(by)
      timer.current = setTimeout(again, REPEATS)
    }
    timer.current = setTimeout(again, HOLDS)
  }
  /** A keyboard and a screen reader press without ever coming down on it. */
  function press({ detail }: MouseEvent, by: Partial<Over>) {
    if (detail === 0 && !isOff)
      latest.current(by)
  }

  return (
    <div className="lf-slides" data-haptics="none">
      {WAYS.map(({ label, sign, by }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          aria-disabled={isOff || slideBy(over, by) === over || undefined}
          data-hold
          className="lf-slide-key"
          onPointerDown={event => hold(event, by)}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onClick={event => press(event, by)}
        >
          <span aria-hidden="true">{sign}</span>
        </button>
      ))}
    </div>
  )
}
