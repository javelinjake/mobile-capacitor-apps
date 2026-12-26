import type { Lay } from '@ld/little-fixing-core'
import type { PointerEvent } from 'react'
import type { Motion } from './motion'
import { useCallback, useEffect, useRef } from 'react'
import { moved, nearestLay, settledAt, START } from './motion'

/** Milliseconds of a frame after a long wait. Anything more, and it would jump. */
const LONGEST_FRAME = 50
/** The arrow nods, this far out and this often, until somebody has touched it. */
const NODS = [0, 1, 2, 3, 2, 1] as const
const NOD = 130
/** Points a finger can wander and still have only tapped. */
const TAP = 8
/** Closer to the middle than this share of the picture, a finger pushes it round instead of leading it. */
const CLOSE = 0.16
/** Degrees for each point a finger goes sideways there. */
const PUSH = 0.9

/**
 * The part under your finger. It goes round with your finger, clicks into the nearest of the three ways as it passes, and
 * comes down that way when you let go. A tap turns it to the next.
 */
export function useMotion({ lay, bends, isCalm, isNodding, onPaint, onLay }: {
  lay: Lay | null
  /** How many times somebody has bent one, so that each is a new one. */
  bends: number
  isCalm: boolean
  isNodding: boolean
  onPaint: (motion: Motion, arrowOut: number) => void
  onLay: (lay: Lay) => void
}) {
  const motion = useRef<Motion>(START)
  const finger = useRef<{ id: number, x: number, y: number, went: number, isPushing: boolean } | null>(null)
  const frame = useRef(0)
  const latest = useRef({ lay, isCalm, isNodding, onPaint, onLay })
  /** Starts the clock, if it is not already going. It stops by itself when there is nothing left to move. */
  const wake = useCallback(() => {
    if (frame.current)
      return
    let before = performance.now()
    frame.current = requestAnimationFrame(function next(now) {
      const { lay: wanted, isCalm: isStill, isNodding: nods, onPaint: paint } = latest.current
      const wants = { lay: wanted, isHeld: finger.current !== null }
      const after = isStill ? settledAt(wants, motion.current) : moved(motion.current, wants, Math.min(LONGEST_FRAME, Math.max(0, now - before)))
      const isMoving = after !== motion.current && !isStill
      before = now
      motion.current = after
      paint(after, nods && !isStill ? NODS[Math.floor(now / NOD) % NODS.length]! : 0)
      frame.current = isMoving || wants.isHeld || (nods && !isStill) ? requestAnimationFrame(next) : 0
    })
  }, [])

  useEffect(() => {
    latest.current = { lay, isCalm, isNodding, onPaint, onLay }
    wake()
  })
  useEffect(() => {
    motion.current = { ...motion.current, bending: null }
  }, [lay])
  useEffect(() => {
    if (bends > 0)
      motion.current = { ...motion.current, bending: 0 }
  }, [bends])
  useEffect(() => () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])

  const place = (event: PointerEvent<HTMLElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - left - width / 2, y: event.clientY - top - height / 2, across: Math.min(width, height) || 1 }
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (finger.current || event.button > 0)
        return
      const { x, y, across } = place(event)
      finger.current = { id: event.pointerId, x, y, went: 0, isPushing: Math.hypot(x, y) < across * CLOSE }
      event.currentTarget.setPointerCapture?.(event.pointerId)
      wake()
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const from = finger.current
      if (from?.id !== event.pointerId)
        return
      const { x, y } = place(event)
      const went = from.went + Math.hypot(x - from.x, y - from.y)
      const round = from.isPushing
        ? (x - from.x) * PUSH
        : Math.atan2(from.x * y - from.y * x, from.x * x + from.y * y) / Math.PI * 180
      finger.current = { ...from, x, y, went }
      if (went < TAP)
        return
      const turn = motion.current.turn + round
      motion.current = { ...motion.current, turn, bending: null }
      const nearest = nearestLay(turn)
      if (nearest !== latest.current.lay)
        latest.current.onLay(nearest)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => letGo(event, true),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => letGo(event, false),
  }

  function letGo(event: PointerEvent<HTMLElement>, isDone: boolean) {
    const from = finger.current
    if (from?.id !== event.pointerId)
      return
    finger.current = null
    // A tap puts it down as it is, and then turns it over to the next.
    if (isDone && from.went < TAP)
      latest.current.onLay(latest.current.lay === null ? nearestLay(motion.current.turn) : nearestLay(motion.current.turn + 120))
    wake()
  }
}
