import type { RefObject } from 'react'
import { useLayoutEffect } from 'react'

/**
 * Longer words at the foot of a page take more room, and keep it. If it closed up again, everything over it would move
 * under a thumb that is tapping one button again and again. `said` is what the words are: anything that changes with them.
 */
export function useKeptRoom(words: RefObject<HTMLElement | null>, said: unknown) {
  useLayoutEffect(() => {
    const line = words.current!
    line.style.minHeight = `${line.offsetHeight}px`
  }, [words, said])
}
