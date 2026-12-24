import { useAppState } from '@ld/native/react'
import { useEffect, useRef } from 'react'

/**
 * Does something once, this many seconds after the screen first shows it. With the app in the background it doesn't
 * count, and it starts again when the app's back, so nothing in the ending goes past unseen. A new `about` starts it again.
 */
export function useWait(seconds: number, then: () => void, about: string | number = '') {
  const { isActive } = useAppState()
  const latest = useRef(then)
  useEffect(() => {
    latest.current = then
  })
  useEffect(() => {
    if (!isActive)
      return
    const timer = setTimeout(() => latest.current(), seconds * 1000)
    return () => clearTimeout(timer)
  }, [seconds, about, isActive])
}
