import type { MouseEvent, PointerEvent } from 'react'
import type { Box } from '@/lib/layout'
import { useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { NEAR_BUTTON, offRound } from './near'
import { QuietCorner } from './QuietCorner'

type Name = 'A' | 'B'

/** A and B. They work the moment the thumb lands, so A never waits for the other thumb to let go of a direction. */
export function Pair({ isSwapped, isGlass, quiet, hint, onA, onB, onMiss }: {
  isSwapped: boolean
  isGlass: boolean
  /** Sideways: the corner of the screen they have to themselves. */
  quiet?: Box
  /** What A will do, for a screen reader. */
  hint: string | null
  onA: () => void
  onB: () => void
  /** Hears a thumb that missed them first, and whether it was near enough to one to count. True when it was for the village. */
  onMiss?: (x: number, y: number, isNear: boolean) => boolean
}) {
  const a = useRef<HTMLButtonElement>(null)
  const b = useRef<HTMLButtonElement>(null)
  /** The one that is down, whether the thumb is on it or just beside it. A phone shows nothing by itself on a `data-hold`. */
  const [held, setHeld] = useState<Name | null>(null)
  const land = (name: Name, act: () => void) => {
    haptics.tick()
    setHeld(name)
    act()
  }
  const press = (name: Name, act: () => void) => ({
    onPointerDown: () => land(name, act),
    onClick: (event: MouseEvent) => {
      if (event.detail === 0)
        act()
    },
  })

  /** A thumb that missed: the nearer of the two, if it is near enough to be meant. */
  function pressNearer({ clientX, clientY }: PointerEvent) {
    const off = (button: HTMLButtonElement | null) => button ? offRound(button.getBoundingClientRect(), clientX, clientY) : Number.POSITIVE_INFINITY
    const [offA, offB] = [off(a.current), off(b.current)]
    const isNear = Math.min(offA, offB) <= NEAR_BUTTON
    if (onMiss?.(clientX, clientY, isNear) || !isNear)
      return
    if (offA <= offB)
      land('A', onA)
    else
      land('B', onB)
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
        {...press('B', onB)}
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
        {...press('A', onA)}
      >
        A
      </button>
    </div>
  )
}
