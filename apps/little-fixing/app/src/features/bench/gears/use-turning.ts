import type { Turning } from '@ld/little-fixing-core'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { ENDS, isOver } from './motion'

/** Turns them for a few seconds and stops by itself. It paints whenever anything has changed too. With "Steady lights" on it only shows how it ends. */
export function useTurning(turned: Turning | null, isCalm: boolean, onPaint: (ms: number) => void) {
  const ms = useRef(0)
  const latest = useRef(onPaint)
  useLayoutEffect(() => {
    latest.current = onPaint
    if (!turned)
      ms.current = 0
    onPaint(isCalm ? ENDS : ms.current)
  }, [onPaint, turned, isCalm])

  useEffect(() => {
    if (!turned || isCalm)
      return
    let start: number | null = null
    let frame = requestAnimationFrame(function next(now) {
      start ??= now
      ms.current = now - start
      latest.current(ms.current)
      if (!isOver(ms.current, turned))
        frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [turned, isCalm])
}
