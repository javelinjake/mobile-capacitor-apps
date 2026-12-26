import type { Pond } from '@ld/little-fixing-core'
import { chooseDuck, fromTheHook, holdWater, letWaterGo, lowerHook, moveWater, nearestDuck } from '@ld/little-fixing-core'
import { useCallback, useEffect, useRef, useState } from 'react'

/** The longest a frame can say it took, in milliseconds. Coming back from another app is not a minute on the water. */
const LONGEST_FRAME = 100

export interface Frame {
  pond: Pond
  /** Milliseconds this frame took, and since there was a duck on the hook. */
  ms: number
  after: number
}

/**
 * The water going round. `onFrame` is called for every frame while anything can move, and once whenever something changes,
 * so the picture follows it without the page being drawn again sixty times a second. With the water held and everything
 * calm, nothing runs at all.
 */
export function usePond(begin: Pond, { isCalm, onFrame, onDuckBy, onDip, onMissed, onCaught }: {
  isCalm: boolean
  onFrame: (frame: Frame) => void
  /** One has just gone by under the hook. */
  onDuckBy: () => void
  onDip: () => void
  onMissed: (pond: Pond) => void
  onCaught: (pond: Pond) => void
}) {
  /** As it was when something last happened. The water itself is in `now`, and it is a little further on. */
  const [pond, setPond] = useState(begin)
  const now = useRef(begin)
  const after = useRef(0)
  const call = useRef({ onFrame, onDuckBy, onDip, onMissed, onCaught })
  useEffect(() => {
    call.current = { onFrame, onDuckBy, onDip, onMissed, onCaught }
  })

  /** Whatever has happened, happens: heard, kept and drawn. */
  const become = useCallback((next: Pond) => {
    const before = now.current
    now.current = next
    if (next.hook === 'in' && before.hook !== 'in')
      call.current.onDip()
    if (next.misses > before.misses)
      call.current.onMissed(next)
    if (next.caught !== null && before.caught === null)
      call.current.onCaught(next)
    if (next.hook !== before.hook || next.over !== before.over || next.isHeld !== before.isHeld || next.caught !== before.caught)
      setPond(next)
  }, [])

  const isMoving = !isCalm || (!pond.isHeld && pond.caught === null)
  useEffect(() => {
    if (!isMoving)
      return
    let before = performance.now()
    let frame = requestAnimationFrame(function next(at) {
      const ms = Math.max(0, Math.min(LONGEST_FRAME, at - before))
      before = at
      const was = now.current
      become(moveWater(was, ms))
      const { caught, isHeld } = now.current
      if (caught !== null)
        after.current += ms
      else if (!isHeld && hasGoneBy(was, now.current))
        call.current.onDuckBy()
      call.current.onFrame({ pond: now.current, ms, after: after.current })
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [isMoving, become])

  // The picture as it is before anything has moved, and again whenever the page is drawn.
  useEffect(() => {
    call.current.onFrame({ pond: now.current, ms: 0, after: after.current })
  })

  return {
    pond,
    lower: useCallback(() => become(lowerHook(now.current)), [become]),
    hold: useCallback(() => become(holdWater(now.current)), [become]),
    letGo: useCallback(() => become(letWaterGo(now.current)), [become]),
    choose: useCallback((duck: number) => become(chooseDuck(now.current, duck)), [become]),
    /** Where the water has got to, for a thumb on the picture. */
    getNow: useCallback(() => now.current, []),
  }
}

/** The same duck, on one side of the hook and then on the other. */
function hasGoneBy(before: Pond, after: Pond): boolean {
  const duck = nearestDuck(after)
  return fromTheHook(before, duck) < 0 && fromTheHook(after, duck) >= 0
}
