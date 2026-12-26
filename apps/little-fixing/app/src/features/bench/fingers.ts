import type { RefObject } from 'react'
import { useCallback, useEffect, useRef } from 'react'

/** What the pages where you drag something have in common. */

/** Milliseconds after a finger lifts in which the browser presses what was under it too. */
const PRESS_AFTER = 500

/**
 * A finger that lifts has done what it did, and then the browser presses the button under it as well. `isStray` is whether
 * a press is only that one. A key and a screen reader press the same buttons, and theirs count.
 */
export function useLifted(): { lift: (event: { timeStamp: number }) => void, isStray: (event: { timeStamp: number }) => boolean } {
  const at = useRef(Number.NEGATIVE_INFINITY)
  return {
    lift: useCallback((event) => {
      at.current = event.timeStamp
    }, []),
    isStray: useCallback(event => event.timeStamp - at.current < PRESS_AFTER, []),
  }
}

/** Escape puts down what you are in the middle of, and keeps the page open. The page itself listens closer in than React does, so this does too. */
export function useEscape(within: RefObject<HTMLElement | null>, isBusy: boolean, onEscape: () => void) {
  const latest = useRef(onEscape)
  useEffect(() => {
    latest.current = onEscape
  })
  useEffect(() => {
    const on = within.current
    if (!on || !isBusy)
      return
    const listen = (event: KeyboardEvent) => {
      if (event.key !== 'Escape')
        return
      event.stopPropagation()
      latest.current()
    }
    on.addEventListener('keydown', listen)
    return () => on.removeEventListener('keydown', listen)
  }, [within, isBusy])
}
