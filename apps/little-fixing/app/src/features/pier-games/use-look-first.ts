import { useEffect, useState } from 'react'

/** Milliseconds: long enough to see what you have got before a thumb that is still tapping puts it away. */
const LOOK_FIRST = 900

/** Whether something has been so for long enough to have been looked at. */
export function useLookFirst(isSo: boolean): boolean {
  const [hasLooked, setHasLooked] = useState(false)
  useEffect(() => {
    if (!isSo)
      return
    const timer = setTimeout(() => setHasLooked(true), LOOK_FIRST)
    return () => clearTimeout(timer)
  }, [isSo])
  return isSo && hasLooked
}
