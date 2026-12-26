import type { Over } from '@ld/little-fixing-core'
import type { PointerEvent } from 'react'
import type { Spot } from './plan'
import { useRef } from 'react'

/** A thumb that moves no further than this before it lifts was a tap. */
const TAP = 9

/**
 * A thumb on the glass. It slides the claw from wherever it comes down, so it need not cover what it is after, and a tap
 * sends the claw to whatever was tapped.
 */
export function useDrag({ step, getOver, onSlide, onTap }: {
  /** Points on the screen for one notch along, and one back. */
  step: { across: number, back: number }
  getOver: () => Over
  onSlide: (to: Spot) => void
  onTap: (event: PointerEvent<HTMLElement>) => void
}) {
  const held = useRef<{ pointer: number, x: number, y: number, from: Over, isTap: boolean } | null>(null)

  /** It stops over the nearest square, and never between two. */
  function lift(event: PointerEvent<HTMLElement>, hasFinished: boolean) {
    const thumb = held.current
    if (thumb?.pointer !== event.pointerId)
      return
    held.current = null
    if (thumb.isTap && hasFinished)
      onTap(event)
    else
      onSlide(getOver())
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (held.current || event.button > 0)
        return
      held.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, from: getOver(), isTap: true }
      // Keeps hearing the thumb after it slides off. A phone can refuse, and it still works while the thumb is on it.
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      }
      catch {}
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const thumb = held.current
      if (thumb?.pointer !== event.pointerId)
        return
      const [along, down] = [event.clientX - thumb.x, event.clientY - thumb.y]
      if (Math.hypot(along, down) > TAP)
        thumb.isTap = false
      if (!thumb.isTap)
        onSlide({ across: thumb.from.across + along / step.across, back: thumb.from.back - down / step.back })
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => lift(event, true),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => lift(event, false),
    onLostPointerCapture: (event: PointerEvent<HTMLElement>) => lift(event, false),
  }
}
