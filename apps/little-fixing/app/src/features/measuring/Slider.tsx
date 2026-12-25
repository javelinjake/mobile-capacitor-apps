import type { ChangeEvent, Ref } from 'react'
import { useRef } from 'react'

const FULL = 100
const STEP = 0.5
/** What one press of an arrow key, or one swipe with a screen reader, moves it. */
const NUDGE = 10

/** The same callipers as a slider: for a thumb that would rather not cover the picture, a keyboard and a screen reader. */
export function Slider({ ref, label, describedBy, gap, isOpenOnTheRight, spoken, onSlide }: {
  ref: Ref<HTMLInputElement>
  label: string
  describedBy: string
  /** 1 as it starts, 0 when it touches. */
  gap: number
  /** The end it starts at. It slides the same way as the jaw in the picture. */
  isOpenOnTheRight: boolean
  /** The reading, in words. */
  spoken: string
  onSlide: (gap: number) => void
}) {
  const isHeld = useRef(false)
  // On a whole step, as the browser keeps it, so what it says next is only ever a real move.
  const value = Math.round(FULL * (isOpenOnTheRight ? gap : 1 - gap) / STEP) * STEP

  function hold() {
    isHeld.current = true
    const letGo = () => {
      isHeld.current = false
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('pointercancel', letGo)
    }
    window.addEventListener('pointerup', letGo)
    window.addEventListener('pointercancel', letGo)
  }

  function change(event: ChangeEvent<HTMLInputElement>) {
    const to = Number(event.target.value)
    const moved = to - value
    // The browser says it twice: as it moves, and once it has.
    if (moved === 0)
      return
    // Fine steps under a thumb. A key moves it by one of those too, which would take a hundred presses.
    const isNudge = !isHeld.current && Math.abs(moved) < NUDGE
    const next = (isNudge ? value + Math.sign(moved) * NUDGE : to) / FULL
    onSlide(isOpenOnTheRight ? next : 1 - next)
  }

  return (
    <input
      ref={ref}
      type="range"
      data-autofocus
      className="range range-primary lf-slide"
      min={0}
      max={FULL}
      step={STEP}
      value={value}
      aria-label={label}
      aria-describedby={describedBy}
      aria-valuetext={spoken}
      onPointerDown={hold}
      onChange={change}
    />
  )
}
