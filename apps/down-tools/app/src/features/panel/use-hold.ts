import { useEffect, useRef } from 'react'

const AFTER_MS = 420
const EVERY_MS = 130

/**
 * A button that goes on being pressed while it is held down. The first press is the click, so keys and screen readers
 * work and a scroll that starts on it buys nothing.
 */
export function useHold(press: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const repeated = useRef(false)
  const latest = useRef(press)
  latest.current = press

  const stop = () => {
    if (timer.current)
      clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])

  return {
    onPointerDown: () => {
      repeated.current = false
      stop()
      const again = () => {
        repeated.current = true
        latest.current()
        timer.current = setTimeout(again, EVERY_MS)
      }
      timer.current = setTimeout(again, AFTER_MS)
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
    onClick: () => {
      if (!repeated.current)
        latest.current()
      repeated.current = false
    },
  }
}
