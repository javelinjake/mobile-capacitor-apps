import type { RefObject } from 'react'
import { useEffect } from 'react'

/**
 * How fast a CSS animation runs, where 1 is as written. Changing the speed of the running animation instead of its
 * length means it never jumps back to the start.
 */
export function useSpeed(ref: RefObject<Element | null>, speed: number) {
  useEffect(() => {
    // Not in every test environment, and nothing depends on it.
    for (const animation of ref.current?.getAnimations?.() ?? [])
      animation.updatePlaybackRate(speed)
  }, [ref, speed])
}
