import type { MouseEvent, PointerEvent } from 'react'
import { haptics } from './haptics'

/**
 * For a button that has to answer the moment a finger lands, not when it lifts. Keys and screen readers still press it:
 * their click has a `detail` of 0.
 */
export function pressAtOnce(action: () => void) {
  function press() {
    haptics.tick()
    action()
  }
  return {
    'onPointerDown': (event: PointerEvent) => {
      if (event.button === 0)
        press()
    },
    'onClick': (event: MouseEvent) => {
      if (event.detail === 0)
        press()
    },
    // It ticks by itself, so the tap tick every other button gets would be a second one.
    'data-haptics': 'none',
  }
}
