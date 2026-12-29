import { useEffect } from 'react'

/** A second tap sooner than this was meant for what was there before. */
const SOON_MS = 400
/** And no further away than a thumb lands twice in the same place. */
const NEAR_PX = 30

const PRESSABLE = 'button, a, label, input, select, textarea, [role="button"]'
const pressable = (target: EventTarget | null) => target instanceof Element ? target.closest(PRESSABLE) ?? target : null

/**
 * Stops the second half of a double tap from pressing whatever has just appeared under the thumb: a sheet closes and the
 * same tap packs up the day, or a dialog opens and is answered before it is read. A second tap in the same place, soon
 * after the first, is dropped when it lands on something else.
 *
 * The same button can still be pressed as fast as you like, and so can two in different places. For a button that stays
 * put but means something new each time (paying for the next job, asking for a price again) add `data-one-tap`, and it is
 * dropped there too. Keys, screen readers and a mouse are never touched: this is for thumbs, which cover what they press.
 */
export function guardDoubleTaps(): () => void {
  let last: { at: number, x: number, y: number, on: Element | null } | null = null
  let isSecond = false

  // Asked as the finger lands, so the click a label passes on to its field belongs to the tap it came from.
  function down({ timeStamp, clientX, clientY, pointerType }: PointerEvent) {
    isSecond = last !== null && pointerType !== 'mouse' && timeStamp - last.at < SOON_MS && Math.hypot(clientX - last.x, clientY - last.y) < NEAR_PX
  }

  function click(event: MouseEvent) {
    if (event.detail === 0)
      return
    const { timeStamp: at, clientX: x, clientY: y } = event
    const on = pressable(event.target)
    const isDropped = isSecond && (on !== last?.on || on?.closest('[data-one-tap]') != null)
    // Somebody still tapping has still not looked, so the wait starts again.
    last = { at, x, y, on: isDropped ? last!.on : on }
    if (isDropped) {
      event.preventDefault()
      event.stopImmediatePropagation()
    }
  }

  window.addEventListener('pointerdown', down, true)
  window.addEventListener('click', click, true)
  return () => {
    window.removeEventListener('pointerdown', down, true)
    window.removeEventListener('click', click, true)
  }
}

/** `guardDoubleTaps` for a whole app. Once, in `App`. */
export function useDoubleTapGuard() {
  useEffect(guardDoubleTaps, [])
}
