import type { Side } from '@ld/any-other-business-core'
import type { PointerEvent } from 'react'
import { leanOf } from '@ld/any-other-business-core'
import { useState } from 'react'

interface Hold { pointer: number, startX: number, width: number, distance: number }

/**
 * Dragging the card. It follows the finger, leans one way or the other, and is voted on when let go far enough out. A
 * drag that turns into a scroll, or is taken over by the phone, puts the card back.
 */
export function useCardDrag(onVote: (side: Side, distance: number) => void) {
  const [hold, setHold] = useState<Hold | null>(null)

  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || hold)
        return
      event.currentTarget.setPointerCapture(event.pointerId)
      setHold({ pointer: event.pointerId, startX: event.clientX, width: event.currentTarget.offsetWidth, distance: 0 })
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (hold?.pointer === event.pointerId)
        setHold({ ...hold, distance: event.clientX - hold.startX })
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (hold?.pointer !== event.pointerId)
        return
      const distance = event.clientX - hold.startX
      const lean = leanOf(distance, hold.width)
      setHold(null)
      if (lean?.decides)
        onVote(lean.side, distance)
    },
    onPointerCancel: () => setHold(null),
  }

  return {
    handlers,
    isHeld: hold !== null,
    distance: hold?.distance ?? 0,
    lean: hold ? leanOf(hold.distance, hold.width) : undefined,
  }
}
