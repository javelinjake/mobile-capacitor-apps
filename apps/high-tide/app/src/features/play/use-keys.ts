import type { Spade } from './use-spade'
import { useEffect, useRef } from 'react'

/** How far one press of an arrow moves the spade, in units, and with Shift. */
const NUDGE = 10
const BIG_NUDGE = 40
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export interface KeysOptions {
  /** Whether there is any digging to be done, or the tide is in. */
  isOn: boolean
  spade: Spade
  onUndo: () => void
  onTide: () => void
  onPause: () => void
}

const isIn = (target: EventTarget | null, selector: string) => target instanceof Element && target.closest(selector) !== null

/**
 * A whole beach from a keyboard: arrows move the spade, Space starts and ends a scoop, P and D swap between piling and
 * digging, U takes the last one back, T brings the tide and Escape pauses. Keys that a button or the Pile and Dig pair
 * would use stay theirs while they have the focus.
 */
export function useKeys({ isOn, spade, onUndo, onTide, onPause }: KeysOptions) {
  function press(event: KeyboardEvent) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('[aria-modal="true"]'))
      return
    if (event.key === 'Escape') {
      if (spade.hasStarted)
        spade.putDown()
      else
        onPause()
      return
    }
    if (!isOn)
      return
    const arrow = ARROWS[event.key]
    if (arrow && !isIn(event.target, '[role="radio"]')) {
      const by = event.shiftKey ? BIG_NUDGE : NUDGE
      event.preventDefault()
      spade.move(arrow[0] * by, arrow[1] * by)
      return
    }
    if (event.key === ' ' && !isIn(event.target, 'button, a') && spade.press()) {
      event.preventDefault()
      return
    }
    const letters: Record<string, () => void> = {
      p: () => spade.setDigging(false),
      d: () => spade.setDigging(true),
      u: onUndo,
      t: onTide,
    }
    letters[event.key.toLowerCase()]?.()
  }

  // Always the newest one, without putting the listener on and taking it off with every change.
  const latest = useRef(press)
  useEffect(() => {
    latest.current = press
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => latest.current(event)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])
}
