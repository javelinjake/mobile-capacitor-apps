import { useEffect, useRef, useState } from 'react'
import { useKeptRoom } from './use-kept-room'

/** What a page says at its foot as you do one thing after another on it, so that it can stay open. It goes with `SaidFoot`. */
export function useSaid(first: string) {
  const [said, setSaid] = useState({ words: first, times: 0 })
  const words = useRef<HTMLParagraphElement>(null)
  useKeptRoom(words, said)
  // The button you pressed may have gone with whatever it was for. The words about it are the next place to be.
  useEffect(() => {
    if (document.activeElement === document.body)
      words.current?.focus({ preventScroll: true })
  }, [said])
  /** The same thing twice is still said twice. */
  const say = (line: string) => setSaid(({ times }) => ({ words: line, times: times + 1 }))
  return { said, words, say }
}

export type Said = ReturnType<typeof useSaid>
