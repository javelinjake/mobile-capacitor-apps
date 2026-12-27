import type { MouseEvent } from 'react'
import { useRef } from 'react'

/**
 * A button that answers as the finger comes down, not as it lifts, for whatever is all about the moment. A key, or a screen
 * reader, only ever clicks, and a key’s click says so. So a finger that slid off before it lifted never costs the next press.
 */
export function usePressDown(press: () => void) {
  const wasPointed = useRef(false)
  return {
    onPointerDown: () => {
      wasPointed.current = true
      press()
    },
    onClick: ({ detail }: MouseEvent) => {
      if (!wasPointed.current || detail === 0)
        press()
      wasPointed.current = false
    },
  }
}
