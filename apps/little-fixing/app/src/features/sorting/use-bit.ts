import type { PointerEvent } from 'react'
import type { Spot } from './layout'
import { useRef, useState } from 'react'

/** A thumb that moves no further than this before it lifts was a tap. */
const TAP = 8
/** Only how it was going at the very end counts, in milliseconds. A bit dragged about and then held still was not thrown. */
const AT_THE_END = 90

interface Held {
  pointer: number
  start: Spot
  isTap: boolean
  /** Where the thumb has just been, and when. */
  trail: (Spot & { at: number })[]
}

/**
 * A bit from the beach under a thumb. It goes where the thumb goes, and says so all the way. A tap is a tap, and letting
 * go says how far it was from where it lay and how fast it was going, in points and points a millisecond.
 */
export function useBit({ onTap, onMove, onLetGo }: {
  onTap: () => void
  onMove: (moved: Spot) => void
  onLetGo: (moved: Spot, speed: Spot) => void
}) {
  const held = useRef<Held | null>(null)
  const [moved, setMoved] = useState<Spot | null>(null)

  function putBack() {
    held.current = null
    setMoved(null)
  }

  return {
    /** How far it is from where it lay. Nothing when nobody has hold of it. */
    moved,
    putBack,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (held.current || event.button > 0)
          return
        const start = { x: event.clientX, y: event.clientY }
        held.current = { pointer: event.pointerId, start, isTap: true, trail: [{ ...start, at: event.timeStamp }] }
        // Keeps hearing the thumb wherever it goes. A phone can refuse, and it still works while the thumb is on it.
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        catch {}
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const thumb = held.current
        if (thumb?.pointer !== event.pointerId)
          return
        const next = { x: event.clientX - thumb.start.x, y: event.clientY - thumb.start.y }
        if (thumb.isTap && Math.hypot(next.x, next.y) <= TAP)
          return
        thumb.isTap = false
        thumb.trail = [...thumb.trail.filter(({ at }) => event.timeStamp - at <= AT_THE_END), { x: event.clientX, y: event.clientY, at: event.timeStamp }]
        setMoved(next)
        onMove(next)
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        const thumb = held.current
        if (thumb?.pointer !== event.pointerId)
          return
        putBack()
        if (thumb.isTap)
          return onTap()
        const trail = thumb.trail.filter(({ at }) => event.timeStamp - at <= AT_THE_END)
        const [first, last] = [trail[0], trail.at(-1)]
        const time = first && last ? last.at - first.at : 0
        const speed = first && last && time > 0 ? { x: (last.x - first.x) / time, y: (last.y - first.y) / time } : { x: 0, y: 0 }
        onLetGo({ x: event.clientX - thumb.start.x, y: event.clientY - thumb.start.y }, speed)
      },
      // A call, or the phone turning. It goes back on the belt.
      onPointerCancel: putBack,
      onLostPointerCapture: putBack,
    },
  }
}
