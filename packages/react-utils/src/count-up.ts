import { useEffect, useRef, useState } from 'react'

/**
 * A number that counts up to `value` when it grows, so a player sees a reward arrive in their balance. Anything else is
 * at once: the first render, a smaller value (spending), and every change while `jump` is true (reduced motion). Only
 * for the figure on screen: name it with the real value for a screen reader.
 */
export function useCountUp(value: number, { ms = 700, jump = false }: { ms?: number, jump?: boolean } = {}): number {
  const [shown, setShown] = useState(value)
  const at = useRef(value)

  useEffect(() => {
    const from = at.current
    const show = (next: number) => {
      at.current = next
      setShown(next)
    }
    if (jump || value <= from) {
      show(value)
      return
    }
    let frame = 0
    let start: number | null = null
    const step = (time: number) => {
      start ??= time
      const part = Math.min(1, (time - start) / ms)
      // Quick at first and slow to finish, so the last digits can be read.
      show(part === 1 ? value : Math.round(from + (value - from) * (1 - (1 - part) ** 3)))
      if (part < 1)
        frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, ms, jump])

  // Never the old figure after a drop: money spent is gone on the same frame.
  return jump || value < shown ? value : shown
}
