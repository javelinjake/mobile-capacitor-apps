import type { Turning } from '@ld/little-fixing-core'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { sound } from '@/lib/sound'
import { ENDS, isOver, teethBy } from './motion'

/**
 * Turns them for a few seconds and stops by itself, with a tick for every tooth, so that taking one off or turning them again
 * stops the noise as well. It paints whenever anything has changed too. With "Steady lights" on it only shows how it ends.
 */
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
      const before = teethBy(ms.current, turned)
      ms.current = now - start
      const teeth = teethBy(ms.current, turned)
      if (teeth > before)
        sound.play(teeth % 4 ? 'gear-tick' : 'gear-tock')
      latest.current(ms.current)
      if (!isOver(ms.current, turned))
        frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [turned, isCalm])
}
