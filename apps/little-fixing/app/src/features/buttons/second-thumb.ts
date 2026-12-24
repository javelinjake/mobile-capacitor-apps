import type { PointerEvent } from 'react'
import { useRef } from 'react'

/**
 * A browser makes no click for a second finger while the first is still down, so with one thumb on an arrow the other
 * could not press anything on a page. These make that click. Buttons that work as the thumb lands (the arrows, A and B)
 * are marked `data-haptics="none"` and look after themselves.
 */
export function useSecondThumb() {
  const landed = useRef<{ pointer: number, on: HTMLElement } | null>(null)
  return {
    onPointerDown(event: PointerEvent) {
      const on = event.isPrimary ? null : pressable(event.target)
      if (on)
        landed.current = { pointer: event.pointerId, on }
    },
    onPointerUp(event: PointerEvent) {
      const now = landed.current
      if (now?.pointer !== event.pointerId)
        return
      landed.current = null
      if (pressable(event.target) === now.on)
        now.on.click()
    },
    onPointerCancel(event: PointerEvent) {
      if (landed.current?.pointer === event.pointerId)
        landed.current = null
    },
  }
}

function pressable(target: EventTarget): HTMLElement | null {
  const on = target instanceof Element ? target.closest<HTMLElement>('button, label') : null
  return on?.closest('[data-haptics="none"]') ? null : on
}
