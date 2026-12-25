import type { MouseEvent } from 'react'
import { haptics } from '@/lib/feedback'

/** A and B. They work the moment the thumb lands, so A never waits for the other thumb to let go of a direction. */
export function Pair({ isSwapped, isGlass, hint, onA, onB }: {
  isSwapped: boolean
  isGlass: boolean
  /** What A will do, for a screen reader. */
  hint: string | null
  onA: () => void
  onB: () => void
}) {
  const press = (act: () => void) => ({
    onPointerDown: () => {
      haptics.tick()
      act()
    },
    onClick: (event: MouseEvent) => {
      if (event.detail === 0)
        act()
    },
  })
  const round = 'pointer-events-auto absolute touch-none rounded-full leading-none'
  return (
    <div className="pointer-events-none relative h-[162px] w-[174px]" data-hold data-haptics="none">
      <button
        type="button"
        data-press
        aria-label="B: back, or your notebook"
        className={`${round} top-0 size-[66px] text-[38px] ${isSwapped ? 'right-0' : 'left-0'} ${isGlass ? 'lf-glass' : 'lf-round bg-button-b text-secondary-content'}`}
        {...press(onB)}
      >
        B
      </button>
      <button
        type="button"
        data-press
        aria-label={hint ? `A: ${hint}` : 'A'}
        className={`${round} bottom-0 size-[98px] text-[56px] ${isSwapped ? 'left-0' : 'right-0'} ${isGlass ? 'lf-glass' : 'lf-round bg-button-a text-secondary-content'}`}
        {...press(onA)}
      >
        A
      </button>
    </div>
  )
}
