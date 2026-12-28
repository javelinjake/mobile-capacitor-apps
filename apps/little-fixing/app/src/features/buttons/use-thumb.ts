import type { Tile } from '@ld/little-fixing-core'
import type { PointerEvent } from 'react'
import { useRef, useState } from 'react'
import { offSquare } from './near'

/** A thumb that moves no further than this before it lifts was a tap. */
const TAP = 8

export interface Thumb {
  /** Where the middle is, in the pad's own points. */
  centre: Tile
  /** How far the thumb is from it. */
  lean: Tile
}

interface Options {
  /** Lean is measured from the middle of the pad, or from where the thumb came down. */
  from: 'pad' | 'thumb'
  /** How far off the pad a thumb can land and still have hold of it, in points on the screen. Any further and it does nothing. */
  reach?: number
  /** A thumb has taken hold, this far from the middle. */
  onLand?: (lean: Tile) => void
  onLean: (lean: Tile | null) => void
  onTap?: (x: number, y: number) => void
}

interface Held {
  pointer: number
  centre: Tile
  start: Tile
  scale: number
  isTap: boolean
}

/** How far a thumb is from the middle. */
function leanOf({ clientX, clientY, currentTarget }: PointerEvent<HTMLElement>, { centre, scale }: Held): Tile {
  const { left, top } = currentTarget.getBoundingClientRect()
  return { x: (clientX - left) / scale - centre.x, y: (clientY - top) / scale - centre.y }
}

/**
 * Follows one thumb that came down on a pad, or just beside it, wherever it slides, until it lifts. Points are the pad's
 * own, so a pad drawn larger needs a larger lean. A second finger on the same pad is ignored.
 */
export function useThumb({ from, reach = Number.POSITIVE_INFINITY, onLand, onLean, onTap }: Options) {
  const [thumb, setThumb] = useState<Thumb | null>(null)
  const held = useRef<Held | null>(null)

  function move(event: PointerEvent<HTMLElement>) {
    const now = held.current
    if (now?.pointer !== event.pointerId)
      return
    const lean = leanOf(event, now)
    if (Math.hypot(event.clientX - now.start.x, event.clientY - now.start.y) > TAP)
      now.isTap = false
    setThumb({ centre: now.centre, lean })
    onLean(lean)
  }

  function lift(event: PointerEvent<HTMLElement>) {
    const now = held.current
    if (now?.pointer !== event.pointerId)
      return
    held.current = null
    setThumb(null)
    onLean(null)
    if (now.isTap && event.type === 'pointerup')
      onTap?.(event.clientX, event.clientY)
  }

  return {
    thumb,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (held.current)
          return
        const pad = event.currentTarget
        const box = pad.getBoundingClientRect()
        const { left, top, width } = box
        if (offSquare(box, event.clientX, event.clientY) > reach)
          return
        const scale = width / pad.offsetWidth || 1
        const centre = from === 'pad'
          ? { x: pad.offsetWidth / 2, y: pad.offsetHeight / 2 }
          : { x: (event.clientX - left) / scale, y: (event.clientY - top) / scale }
        const now = { pointer: event.pointerId, centre, start: { x: event.clientX, y: event.clientY }, scale, isTap: true }
        held.current = now
        // Keeps hearing the thumb after it slides off. A phone can refuse, and the pad still works while the thumb is on it.
        try {
          pad.setPointerCapture(event.pointerId)
        }
        catch {}
        onLand?.(leanOf(event, now))
        move(event)
      },
      onPointerMove: move,
      onPointerUp: lift,
      onPointerCancel: lift,
      onLostPointerCapture: lift,
    },
  }
}
