import type { Beach, Place, Scoop } from '@ld/high-tide-core'
import type { PointerEvent } from 'react'
import type { Overlay } from '@/lib/drawing/paint-beach'
import type { View } from '@/lib/drawing/view'
import type { Dug } from '@/lib/tide/session'
import { LONG, makeScoop, SAND, SHORE, WIDE } from '@ld/high-tide-core'
import { useState } from 'react'
import { toBeach } from '@/lib/drawing/view'

export interface SpadeOptions {
  beach: Beach
  view: View | undefined
  isOn: boolean
  /** Tap where a scoop starts, then where it ends. */
  isTapping: boolean
  scoopsLeft: number
  onScoop: (scoop: Scoop) => Dug
}

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export interface Spade {
  isDigging: boolean
  setDigging: (isDigging: boolean) => void
  overlay: Overlay
  /** For whatever is over the sand to be dragged on. */
  pointer: Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel', (event: PointerEvent<HTMLElement>) => void>
  hasStarted: boolean
  /** How the last scoop went. */
  last?: Dug
  /** For a keyboard: moves the spade by so many units, and brings it out if it is not there. */
  move: (across: number, down: number) => void
  /** Starts a scoop where the spade is, or ends the one that was started. False when there is no spade out. */
  press: () => boolean
  /** Lets go of a scoop that was started, with nothing dug. */
  putDown: () => void
}

/** Everything that can hold the spade: a finger dragging, a finger tapping twice, or a keyboard. */
export function useSpade({ beach, view, isOn, isTapping, scoopsLeft, onScoop }: SpadeOptions): Spade {
  const [isDigging, setDigging] = useState(false)
  const [from, setFrom] = useState<Place>()
  const [to, setTo] = useState<Place>()
  /** Where the keyboard's spade is. Not shown until an arrow has been pressed. */
  const [spade, setSpade] = useState<Place>()
  const [last, setLast] = useState<Dug>()

  function putDown() {
    setFrom(undefined)
    setTo(undefined)
  }

  function start(place: Place) {
    setLast(scoopsLeft > 0 ? undefined : 'none-left')
    if (scoopsLeft > 0)
      setFrom(place)
  }

  function finish(end: Place) {
    if (from)
      setLast(onScoop(makeScoop(from, end, isDigging)))
    putDown()
  }

  const placeOf = ({ clientX, clientY, currentTarget }: PointerEvent<HTMLElement>): Place | undefined => {
    const box = currentTarget.getBoundingClientRect()
    return view && toBeach(view, clientX - box.left, clientY - box.top)
  }

  const isDragging = from !== undefined && !isTapping && spade === undefined
  const live = from && makeScoop(from, to ?? from, isDigging)
  return {
    isDigging,
    setDigging,
    overlay: {
      ...(live ? { live, ring: { x: live.x1, y: live.y1, r: SAND.longest } } : {}),
      ...(isOn && spade ? { spade } : {}),
    },
    pointer: {
      onPointerDown(event) {
        const place = placeOf(event)
        if (!isOn || !event.isPrimary || event.button !== 0 || !place)
          return
        setSpade(undefined)
        if (isTapping) {
          if (from)
            finish(place)
          else
            start(place)
          return
        }
        // A browser that cannot follow a finger off the edge still gets the part that was on the beach.
        event.currentTarget.setPointerCapture?.(event.pointerId)
        start(place)
      },
      onPointerMove(event) {
        if (isDragging && event.isPrimary)
          setTo(placeOf(event))
      },
      onPointerUp(event) {
        if (isDragging && event.isPrimary)
          finish(placeOf(event) ?? from)
      },
      // The phone took the finger for something else, so nothing was meant by it.
      onPointerCancel() {
        if (isDragging)
          putDown()
      },
    },
    hasStarted: from !== undefined,
    last,
    move(across, down) {
      // It comes out in front of the castle, which is where most walls go.
      const at = spade ?? { x: beach.castle.x, y: beach.castle.y - beach.castle.r - 40 }
      const next = { x: within(at.x + across, 0, WIDE), y: within(at.y + down, SHORE, LONG) }
      setSpade(next)
      if (from)
        setTo(next)
    },
    press() {
      if (!spade)
        return false
      if (from)
        finish(spade)
      else
        start(spade)
      return true
    },
    putDown,
  }
}
