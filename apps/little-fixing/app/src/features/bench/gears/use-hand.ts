import type { Board, Cog, Peg } from '@ld/little-fixing-core'
import type { PointerEvent } from 'react'
import type { GearsPlan, Spot, Under } from './plan'
import { useRef, useState } from 'react'
import { useLifted } from '../fingers'
import { nearestPeg, under } from './plan'

/** Points a finger can wander and still have only tapped. */
const TAP = 8
/** Pixels above a finger that the gear is, so that you can see where it is going. A mouse hides nothing. */
const ABOVE = 10

/**
 * A finger on the gears. It drags one from the tray or from a peg, and lets go of it over another peg, or over nothing to put
 * it back. A tap does the same in two goes, which is also what the buttons do for a keyboard: the gear, and then the peg.
 */
export function useHand({ plan, board, on, full, pixel, heldSlot, onPick, onPress, onDrop }: {
  plan: GearsPlan
  board: Board
  on: readonly Cog[]
  full: readonly boolean[]
  /** Points to one art pixel. */
  pixel: number
  /** The place in the tray that the one in your hand belongs in. */
  heldSlot: number | null
  /** Takes it in your hand, from the tray or off its peg. */
  onPick: (from: NonNullable<Under>) => void
  /** A tap, wherever it was. */
  onPress: (on: Under) => void
  /** Let go over a peg, or over nothing. */
  onDrop: (peg: Peg | null) => void
}) {
  /** Where the gear in your hand is, while a finger has it. */
  const [at, setAt] = useState<Spot | null>(null)
  const finger = useRef<{ id: number, start: Spot, from: Under, isDragging: boolean } | null>(null)
  const { lift, isStray } = useLifted()

  const spot = (event: PointerEvent<HTMLElement>, isAbove: boolean): Spot => {
    const { left, top } = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - left) / pixel, y: (event.clientY - top) / pixel - (isAbove && event.pointerType !== 'mouse' ? ABOVE : 0) }
  }
  const isGear = (from: Under) => from?.kind === 'slot' ? full[from.index] : from?.kind === 'peg' && on.some(({ across, down }) => across === from.peg.across && down === from.peg.down)

  return {
    at,
    isStray,
    /** Escape, or anything else that puts it back. */
    drop() {
      finger.current = null
      setAt(null)
    },
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (finger.current || event.button > 0)
          return
        const start = spot(event, false)
        finger.current = { id: event.pointerId, start, from: under(plan, board, on, start), isDragging: false }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const now = finger.current
        if (now?.id !== event.pointerId)
          return
        if (!now.isDragging) {
          const { x, y } = spot(event, false)
          if (Math.hypot(x - now.start.x, y - now.start.y) * pixel < TAP || !now.from || !isGear(now.from))
            return
          finger.current = { ...now, isDragging: true }
          if (!(now.from.kind === 'slot' && now.from.index === heldSlot))
            onPick(now.from)
        }
        setAt(spot(event, true))
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        const now = finger.current
        if (now?.id !== event.pointerId)
          return
        finger.current = null
        lift(event)
        setAt(null)
        if (now.isDragging)
          onDrop(nearestPeg(plan, board, spot(event, true)))
        else
          onPress(now.from)
      },
      onPointerCancel(event: PointerEvent<HTMLElement>) {
        const now = finger.current
        if (now?.id !== event.pointerId)
          return
        finger.current = null
        setAt(null)
        if (now.isDragging)
          onDrop(null)
      },
    },
  }
}
