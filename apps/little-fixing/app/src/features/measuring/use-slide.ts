import type { PointerEvent } from 'react'
import { useEffect, useRef, useState } from 'react'

/** A thumb that moves no further than this before it lifts was a tap. */
const TAP = 8
/** Once it has snapped it holds on for a little longer than it takes to get there, so a thumb that trembles is one touch. */
const HOLDS_ON = 1.6
/** Seconds to slide all the way by itself. */
const GLIDE = 0.45

interface Options {
  /** Points the jaw travels from its start until it touches. Less than 0 when it moves to the right. */
  travel: number
  /** Nearer than this to the right place, and it snaps to it. */
  snap: number
  /** As far past it as it goes, which is less than 0. */
  least: number
  /** Goes straight there, for anyone who would rather things did not move by themselves. */
  isCalm: boolean
  onTouch: () => void
}

/**
 * How far open the callipers are: 1 to begin with, 0 when they touch, and less when they have gone past. They snap to 0
 * when they are near it. A thumb slides them from wherever it comes down on the picture, so it need not cover the
 * reading, and a tap sends them to it.
 */
export function useSlide({ travel, snap, least, isCalm, onTouch }: Options) {
  const [gap, setGap] = useState(1)
  const now = useRef(1)
  const held = useRef<{ pointer: number, startX: number, startGap: number, isTap: boolean } | null>(null)
  const frame = useRef(0)

  const rest = () => cancelAnimationFrame(frame.current)

  function put(gapNow: number) {
    now.current = gapNow
    setGap(gapNow)
  }

  function moveTo(to: number) {
    const isOnIt = now.current === 0
    const isNear = Math.abs(to) <= (isOnIt ? snap * HOLDS_ON : snap)
    put(isNear ? 0 : Math.max(least, Math.min(1, to)))
    if (isNear && !isOnIt)
      onTouch()
  }

  /** Slides there by itself. */
  function glideTo(to: number) {
    rest()
    if (isCalm)
      return moveTo(to)
    const from = now.current
    const end = Math.max(least, Math.min(1, to))
    const seconds = Math.max(0.12, Math.abs(end - from) * GLIDE)
    let start: number | null = null
    const step = (time: number) => {
      start ??= time
      const through = Math.min(1, (time - start) / 1000 / seconds)
      // Only where it stops counts: on the way to somewhere else it goes straight over the right place.
      if (through === 1)
        return moveTo(end)
      put(from + (end - from) * through * (2 - through))
      frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  /** A new thing on the bench, with the callipers open and nobody holding them. */
  function reset() {
    rest()
    held.current = null
    put(1)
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
