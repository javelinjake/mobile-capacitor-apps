import type { MouseEvent, PointerEvent } from 'react'
import type { Box } from '@/lib/layout'
import { useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { NEAR_BUTTON, offRound } from './near'
import { QuietCorner } from './QuietCorner'

/** A and B. They work the moment the thumb lands, so A never waits for the other thumb to let go of a direction. */
export function Pair({ isSwapped, isGlass, quiet, hint, onA, onB }: {
  isSwapped: boolean
  isGlass: boolean
  /** Sideways: the corner of the screen they have to themselves. */
  quiet?: Box
  /** What A will do, for a screen reader. */
  hint: string | null
  onA: () => void
  onB: () => void
}) {
  const a = useRef<HTMLButtonElement>(null)
  const b = useRef<HTMLButtonElement>(null)
  /** The one a thumb just beside it is pressing, so that it sinks as it would under the thumb. */
  const [held, setHeld] = useState<'A' | 'B' | null>(null)
  const land = (act: () => void) => {
    haptics.tick()
    act()
  }
  const press = (act: () => void) => ({
    onPointerDown: () => land(act),
    onClick: (event: MouseEvent) => {
      if (event.detail === 0)
        act()
    },
  })

  /** A thumb that missed: the nearer of the two, if it is near enough to be meant. */
  function pressNearer({ clientX, clientY }: PointerEvent) {
    const off = (button: HTMLButtonElement | null) => button ? offRound(button.getBoundingClientRect(), clientX, clientY) : Number.POSITIVE_INFINITY
    const [offA, offB] = [off(a.current), off(b.current)]
    if (Math.min(offA, offB) > NEAR_BUTTON)
      return
    setHeld(offA <= offB ? 'A' : 'B')
    land(offA <= offB ? onA : onB)
  }
  const letGo = () => setHeld(null)

  const round = 'pointer-events-auto absolute touch-none rounded-full leading-none'
  return (
    <div
      className="pointer-events-none relative h-[162px] w-[174px]"
      data-hold
      data-haptics="none"
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={letGo}
    >
      {quiet ? <QuietCorner box={quiet} onPointerDown={pressNearer} /> : null}
      <button
        ref={b}
        type="button"
        data-press
        data-held={held === 'B' || undefined}
        aria-label="B: back, or your notebook"
        className={`${round} top-0 size-[66px] text-[38px] ${isSwapped ? 'right-0' : 'left-0'} ${isGlass ? 'lf-glass' : 'lf-round bg-button-b text-secondary-content'}`}
        {...press(onB)}
      >
        B
      </button>
      <button
        ref={a}
        type="button"
        data-press
        data-held={held === 'A' || undefined}
        aria-label={hint ? `A: ${hint}` : 'A'}
        className={`${round} bottom-0 size-[98px] text-[56px] ${isSwapped ? 'left-0' : 'right-0'} ${isGlass ? 'lf-glass' : 'lf-round bg-button-a text-secondary-content'}`}
        {...press(onA)}
      >
        A
      </button>
    </div>
  )
}
