import { useEffect, useState } from 'react'

/** How long the buttons on a screen that has just appeared stay asleep: long enough for a tap meant for the game. */
export const SETTLE_MS = 800

/**
 * False for a moment after the component mounts, then true. A result screen appears under the player's thumb while
 * they are still tapping the game; until it settles, its buttons do nothing, so a late tap cannot play again, spend
 * energy or leave. `active: false` skips the wait.
 */
export function useSettle(active = true, ms = SETTLE_MS) {
  const [settled, setSettled] = useState(!active)
  useEffect(() => {
    if (settled)
      return
    const timer = setTimeout(() => setSettled(true), ms)
    return () => clearTimeout(timer)
  }, [settled, ms])
  return settled
}
