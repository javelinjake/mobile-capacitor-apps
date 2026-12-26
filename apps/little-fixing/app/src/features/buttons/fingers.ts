import type { MouseEvent, PointerEvent } from 'react'
import { useRef } from 'react'

/** A finger that moves further than this before it lifts was swiping, not pressing. */
const PRESS = 10
/** How near in points, and how soon in milliseconds, two taps are one finger tapping twice. */
const TWICE = { near: 40, soon: 450 }
/** Milliseconds after a flick in which a browser takes a tap for somebody stopping a page that slides. */
const SLIDES = 1500

interface Finger {
  /** The button it came down on, if there was one. */
  on: HTMLElement | null
  x: number
  y: number
  /** The browser will make its click: no other finger is down, and none has just flicked something. */
  isAlone: boolean
}

/** A finger that came down a moment ago. */
interface Landing {
  target: EventTarget
  x: number
  y: number
  at: number
  isLeftOver: boolean
}

/**
 * Three things a browser gets wrong for a game held in two hands, put right in one place.
 *
 * It makes a click only for a finger that was alone from start to finish, so with one thumb on an arrow the other could
 * not press anything on a page. This makes that click. Nor does it make one straight after a flick, even over something that
 * never slides, so a gear flicked onto its peg left “Turn it” dead for a second. This makes that one too.
 *
 * And it sends the click to whatever is under the finger as it lifts. A and the speech act as the thumb lands, so by then
 * that can be a page they have just opened. A click on a button the finger never came down on is dropped.
 *
 * And it has no idea what a second tap was for. Sideways, a page comes up with its main button right where A was, so tapping
 * A twice bought the garage before anybody had seen the price. What came down on something that has gone since presses
 * nothing, and nor does the tap after that, until the finger has stopped to look.
 *
 * Buttons that work as the thumb lands (the arrows, A and B) are marked `data-haptics="none"` and look after themselves.
 */
export function useFingers() {
  const fingers = useRef(new Map<number, Finger>())
  /** What the last finger came down on. Undefined once its click has come, and for a click with no finger behind it. */
  const expected = useRef<HTMLElement | null | undefined>(undefined)
  const landings = useRef<Landing[]>([])
  /** When a finger last came up from a drag that was ours. One the browser took to scroll with is cancelled instead. */
  const dragged = useRef(Number.NEGATIVE_INFINITY)

  /** The rest of a double tap: the first half has done its work, and this is something else in the same place. */
  function isLeftOver({ target, clientX: x, clientY: y, timeStamp: at }: PointerEvent): boolean {
    const recent = landings.current.filter(before => at - before.at < TWICE.soon)
    const isLeft = recent.some(before => Math.hypot(x - before.x, y - before.y) < TWICE.near && (before.isLeftOver || hasGone(before)))
    landings.current = [...recent, { target, x, y, at, isLeftOver: isLeft }]
    return isLeft
  }

  return {
    onPointerDown(event: PointerEvent) {
      if (event.isPrimary)
        fingers.current.clear()
      for (const other of fingers.current.values())
        other.isAlone = false
      const on = isLeftOver(event) ? null : pressable(event.target)
      fingers.current.set(event.pointerId, { on, x: event.clientX, y: event.clientY, isAlone: event.isPrimary && event.timeStamp - dragged.current > SLIDES })
      expected.current = on
    },
    onPointerUp(event: PointerEvent) {
      const finger = fingers.current.get(event.pointerId)
      fingers.current.delete(event.pointerId)
      const hasMoved = !!finger && Math.hypot(event.clientX - finger.x, event.clientY - finger.y) > PRESS
      if (hasMoved)
        dragged.current = event.timeStamp
      if (!finger?.on || finger.isAlone || hasMoved || pressable(event.target) !== finger.on)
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

/** Taken away since it was tapped, or under a page. */
function hasGone({ target, x, y }: Landing): boolean {
  if (!(target instanceof Element) || !target.isConnected)
    return true
  const now = document.elementFromPoint?.(x, y)
  return !!now && !now.contains(target) && !target.contains(now)
}

function pressable(target: EventTarget): HTMLElement | null {
  const on = target instanceof Element ? target.closest<HTMLElement>('button, label') : null
  return on?.closest('[data-haptics="none"]') ? null : on
}
