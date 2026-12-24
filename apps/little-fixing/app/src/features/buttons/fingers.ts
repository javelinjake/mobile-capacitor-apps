import type { MouseEvent, PointerEvent } from 'react'
import { useRef } from 'react'

/** A finger that moves further than this before it lifts was swiping, not pressing. */
const PRESS = 10

interface Finger {
  /** The button it came down on, if there was one. */
  on: HTMLElement | null
  x: number
  y: number
  isAlone: boolean
}

/**
 * Two things a browser gets wrong for a game held in two hands, put right in one place.
 *
 * It makes a click only for a finger that was alone from start to finish, so with one thumb on an arrow the other could
 * not press anything on a page. This makes that click.
 *
 * And it sends the click to whatever is under the finger as it lifts. A and the speech act as the thumb lands, so by then
 * that can be a page they have just opened. A click on a button the finger never came down on is dropped.
 *
 * Buttons that work as the thumb lands (the arrows, A and B) are marked `data-haptics="none"` and look after themselves.
 */
export function useFingers() {
  const fingers = useRef(new Map<number, Finger>())
  /** What the last finger came down on. Undefined once its click has come, and for a click with no finger behind it. */
  const expected = useRef<HTMLElement | null | undefined>(undefined)

  return {
    onPointerDown(event: PointerEvent) {
      if (event.isPrimary)
        fingers.current.clear()
      for (const other of fingers.current.values())
        other.isAlone = false
      const on = pressable(event.target)
      fingers.current.set(event.pointerId, { on, x: event.clientX, y: event.clientY, isAlone: event.isPrimary })
      expected.current = on
    },
    onPointerUp(event: PointerEvent) {
      const finger = fingers.current.get(event.pointerId)
      fingers.current.delete(event.pointerId)
      if (!finger?.on || finger.isAlone || pressable(event.target) !== finger.on)
        return
      if (Math.hypot(event.clientX - finger.x, event.clientY - finger.y) > PRESS)
        return
      // Should a browser make one after all, it is dropped below: never twice.
      expected.current = null
      finger.on.click()
    },
    onPointerCancel(event: PointerEvent) {
      fingers.current.delete(event.pointerId)
    },
    onClickCapture(event: MouseEvent) {
      // From a keyboard, a screen reader or the line above.
      if (event.detail === 0)
        return
      const { current: landedOn } = expected
      expected.current = undefined
      const on = pressable(event.target)
      if (on && landedOn !== undefined && on !== landedOn) {
        event.preventDefault()
        event.stopPropagation()
      }
    },
  }
}

function pressable(target: EventTarget): HTMLElement | null {
  const on = target instanceof Element ? target.closest<HTMLElement>('button, label') : null
  return on?.closest('[data-haptics="none"]') ? null : on
}
