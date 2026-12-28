import type { Square } from '@ld/little-fixing-core'
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import type { ShapePlan, Stroke } from './plan'
import { useRef, useState } from 'react'
import { useEscape, useLifted } from '../fingers'
import { afterKey, isSameSquare, squareAt } from './plan'

/**
 * Going from one corner to another. A finger does it in one go, from where it lands to where it lifts, and a tap is one
 * square. With a keyboard you press on one corner, go to the other and press again, so the same square twice is one square
 * too. The first square says what it does: an empty one fills them in, and a full one rubs them out.
 */
export function useStroke({ square, pixel, isFull, stroke, onStroke, onDraw }: {
  /** Art pixels to a square, and points to one of those. */
  square: ShapePlan['square']
  pixel: number
  isFull: (square: Square) => boolean
  stroke: Stroke | null
  /** As it begins, wherever it gets to, and null when it is done or given up. */
  onStroke: (stroke: Stroke | null) => void
  onDraw: (stroke: Stroke) => void
}) {
  /** Where the keyboard is. */
  const [at, setAt] = useState<Square>({ across: 0, down: 0 })
  const finger = useRef<number | null>(null)
  const { lift, isStray } = useLifted()

  const grid = useRef<HTMLDivElement>(null)
  useEscape(grid, stroke !== null, () => {
    finger.current = null
    onStroke(null)
  })

  const under = (event: PointerEvent<HTMLElement>) => {
    const { left, top } = event.currentTarget.getBoundingClientRect()
    return squareAt({ x: 0, y: 0, square }, (event.clientX - left) / pixel, (event.clientY - top) / pixel)
  }
  function finish(done: Stroke) {
    onStroke(null)
    setAt(done.to)
    onDraw(done)
  }

  return {
    grid,
    at,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (finger.current !== null || event.button > 0)
          return
        finger.current = event.pointerId
        event.currentTarget.setPointerCapture?.(event.pointerId)
        const from = under(event)
        onStroke({ from, to: from, isThere: !isFull(from), isByKey: false })
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        if (finger.current !== event.pointerId || !stroke)
          return
        const to = under(event)
        if (!isSameSquare(stroke.to, to))
          onStroke({ ...stroke, to })
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        if (finger.current !== event.pointerId)
          return
        finger.current = null
        lift(event)
        if (stroke)
          finish({ ...stroke, to: under(event) })
      },
      onPointerCancel(event: PointerEvent<HTMLElement>) {
        if (finger.current !== event.pointerId)
          return
        finger.current = null
        onStroke(null)
      },
      onKeyDown(event: KeyboardEvent<HTMLElement>) {
        const to = afterKey(event.key, at)
        if (!to)
          return
        event.preventDefault()
        setAt(to)
        if (stroke)
          onStroke({ ...stroke, to })
        event.currentTarget.querySelector<HTMLElement>(`[data-square="${to.across},${to.down}"]`)?.focus()
      },
    },
    /** Pressed with a key, or by a screen reader. */
    press(event: MouseEvent<HTMLElement>, here: Square) {
      if (isStray(event))
        return
      if (stroke)
        return finish({ ...stroke, to: here })
      setAt(here)
      onStroke({ from: here, to: here, isThere: !isFull(here), isByKey: true })
    },
  }
}
