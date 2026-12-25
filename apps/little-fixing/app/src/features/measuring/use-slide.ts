import type { PointerEvent } from 'react'
import { useEffect, useRef, useState } from 'react'

/** A thumb that moves no further than this before it lifts was a tap. */
const TAP = 8
/** Nearer than this and it touches: less than half a pixel of the picture. */
const NEAR = 0.012
/** How far the jaws have to open again before touching counts as touching again. A thumb that trembles is one touch. */
const LET_GO = 0.12
/** Seconds to slide all the way by itself. */
const GLIDE = 0.45

const clamp = (gap: number) => gap < NEAR ? 0 : Math.min(1, gap)

interface Options {
  /** Points the jaw travels from its start until it touches. Less than 0 when it moves to the right. */
  travel: number
  /** Goes straight there, for anyone who would rather things did not move by themselves. */
  isCalm: boolean
  onTouch: () => void
}

/**
 * How far open the callipers are: 1 to begin with, and 0 when they touch, which is as far as they go. A thumb slides
 * them from wherever it comes down on the picture, so it need not cover the reading, and a tap sends them to it.
 */
export function useSlide({ travel, isCalm, onTouch }: Options) {
  const [gap, setGap] = useState(1)
  const now = useRef(1)
  const hasTouched = useRef(false)
  const held = useRef<{ pointer: number, startX: number, startGap: number, isTap: boolean } | null>(null)
  const frame = useRef(0)

  const rest = () => cancelAnimationFrame(frame.current)

  function moveTo(to: number) {
    const next = clamp(to)
    now.current = next
    setGap(next)
    if (next > LET_GO)
      hasTouched.current = false
    if (next === 0 && !hasTouched.current) {
      hasTouched.current = true
      onTouch()
    }
  }

  /** Slides there by itself. */
  function glideTo(to: number) {
    rest()
    if (isCalm)
      return moveTo(to)
    const from = now.current
    const seconds = Math.max(0.12, Math.abs(to - from) * GLIDE)
    let start: number | null = null
    const step = (time: number) => {
      start ??= time
      const through = Math.min(1, (time - start) / 1000 / seconds)
      moveTo(from + (to - from) * through * (2 - through))
      if (through < 1)
        frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  /** A new thing on the bench, with the callipers open and nobody holding them. */
  function reset() {
    rest()
    held.current = null
    hasTouched.current = false
    now.current = 1
    setGap(1)
  }

  // A thumb on the picture as the phone turns is holding it in a place that has gone. The jaws stay as they were.
  useEffect(() => {
    held.current = null
  }, [travel])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function lift(event: PointerEvent<HTMLElement>, onTap?: () => void) {
    if (held.current?.pointer !== event.pointerId)
      return
    const { isTap } = held.current
    held.current = null
    if (isTap)
      onTap?.()
  }

  return {
    gap,
    isTouching: gap === 0,
    slideTo(to: number) {
      rest()
      moveTo(to)
    },
    glideTo,
    reset,
    /** For the picture. `gapUnder` is where a tap would send the jaw. */
    handlers: (gapUnder: (event: PointerEvent<HTMLElement>) => number) => ({
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (held.current || event.button > 0)
          return
        rest()
        held.current = { pointer: event.pointerId, startX: event.clientX, startGap: now.current, isTap: true }
        // Keeps hearing the thumb after it slides off. A phone can refuse, and it still works while the thumb is on it.
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        }
        catch {}
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const thumb = held.current
        if (thumb?.pointer !== event.pointerId)
          return
        const moved = event.clientX - thumb.startX
        if (Math.abs(moved) > TAP)
          thumb.isTap = false
        moveTo(thumb.startGap + moved / travel)
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => lift(event, () => glideTo(gapUnder(event))),
      // A call, or the phone turning. Whatever was under the thumb stays where it had got to.
      onPointerCancel: (event: PointerEvent<HTMLElement>) => lift(event),
      onLostPointerCapture: (event: PointerEvent<HTMLElement>) => lift(event),
    }),
  }
}
