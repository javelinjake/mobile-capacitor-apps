import type { Tile } from '@ld/little-fixing-core'
import type { PointerEvent } from 'react'
import { useRef, useState } from 'react'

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
  onLean: (lean: Tile | null) => void
  onTap?: (x: number, y: number) => void
}

/**
 * Follows one thumb on a pad, wherever it slides, until it lifts. Points are the pad's own, so a pad drawn larger needs a
 * larger lean. A second finger on the same pad is ignored.
 */
export function useThumb({ from, onLean, onTap }: Options) {
  const [thumb, setThumb] = useState<Thumb | null>(null)
  const held = useRef<{ pointer: number, centre: Tile, start: Tile, scale: number, isTap: boolean } | null>(null)

  function move(event: PointerEvent<HTMLElement>) {
    const now = held.current
    if (now?.pointer !== event.pointerId)
      return
    const { left, top } = event.currentTarget.getBoundingClientRect()
    const lean = { x: (event.clientX - left) / now.scale - now.centre.x, y: (event.clientY - top) / now.scale - now.centre.y }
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
        const { left, top, width } = pad.getBoundingClientRect()
        const scale = width / pad.offsetWidth || 1
        const centre = from === 'pad'
          ? { x: pad.offsetWidth / 2, y: pad.offsetHeight / 2 }
          : { x: (event.clientX - left) / scale, y: (event.clientY - top) / scale }
        held.current = { pointer: event.pointerId, centre, start: { x: event.clientX, y: event.clientY }, scale, isTap: true }
        // Keeps hearing the thumb after it slides off. A phone can refuse, and the pad still works while the thumb is on it.
        try {
          pad.setPointerCapture(event.pointerId)
        }
        catch {}
        move(event)
      },
      onPointerMove: move,
      onPointerUp: lift,
      onPointerCancel: lift,
      onLostPointerCapture: lift,
    },
  }
}
