import type { Flick, Hold, Point, TimedPoint } from '@ld/treble-top-core'
import type { PointerEvent } from 'react'
import { aimOf, letGo, moveHold, nudge, SIGHT, takeHold } from '@ld/treble-top-core'
import { useRef, useState } from 'react'

interface Finger { id: number, hold: Hold, left: number, top: number, scale: number, isOnButton: boolean }

/** A finger that comes down on a button and then goes further than this is throwing, not pressing. */
const PRESS_WITHIN = 8

/**
 * Where a finger is, as if the screen were as wide as the one in the design. A tablet is wider, so without this the same
 * flick would be read as a harder one there.
 */
function placeOf(event: Pick<PointerEvent, 'clientX' | 'clientY' | 'timeStamp'>, { left, top, scale }: Pick<Finger, 'left' | 'top' | 'scale'>): TimedPoint {
  return { x: (event.clientX - left) / scale, y: (event.clientY - top) / scale, t: event.timeStamp }
}

/** Every place the finger has been since the last event, which is more than one on a phone that draws slower than it feels. */
function placesOf(event: PointerEvent, finger: Finger): TimedPoint[] {
  const { nativeEvent } = event
  const all = nativeEvent.getCoalescedEvents?.() ?? []
  return (all.length > 0 ? all : [nativeEvent]).map(each => placeOf(each, finger))
}

export interface Sight {
  /** On the board, in millimetres. */
  aim: Point
  isHeld: boolean
  /** Arrow keys. */
  nudgeBy: (across: number, down: number) => void
  /** For the part of the screen that is thrown from. A button in it can still be pressed, and thrown from too. */
  pad: {
    onPointerDown: (event: PointerEvent<HTMLElement>) => void
    onPointerMove: (event: PointerEvent<HTMLElement>) => void
    onPointerUp: (event: PointerEvent<HTMLElement>) => void
    onPointerCancel: () => void
  }
}

/**
 * One finger, two moves: slide slowly and the sight follows, flick up and it throws. With `onFlick` left out, as when
 * tapping to throw, a finger only slides.
 */
export function useSight({ isLeftHanded, onFlick }: { isLeftHanded: boolean, onFlick?: (aim: Point, flick: Flick) => void }): Sight {
  const [aim, setAim] = useState<Point>(isLeftHanded ? SIGHT.startLeftHanded : SIGHT.start)
  const [isHeld, setHeld] = useState(false)
  const finger = useRef<Finger | null>(null)

  function follow(event: PointerEvent): Finger | null {
    const held = finger.current
    if (!held || held.id !== event.pointerId)
      return null
    held.hold = placesOf(event, held).reduce(moveHold, held.hold)
    return held
  }

  function letItGo() {
    finger.current = null
    setHeld(false)
  }

  return {
    aim,
    isHeld,
    nudgeBy: (across, down) => setAim(now => nudge(now, across, down)),
    pad: {
      onPointerDown(event) {
        // The first finger only. A palm or a second thumb changes nothing.
        if (finger.current || event.button !== 0)
          return
        const { left, top, width } = event.currentTarget.getBoundingClientRect()
        const where = { left, top, scale: width / SIGHT.boardPixels || 1 }
        const isOnButton = event.target instanceof Element && event.target.closest('button') !== null
        finger.current = { id: event.pointerId, hold: takeHold(aim, placeOf(event, where)), isOnButton, ...where }
        // Taking the finger from a button straight away would stop it ever being pressed.
        if (!isOnButton)
          event.currentTarget.setPointerCapture?.(event.pointerId)
        setHeld(true)
      },
      onPointerMove(event) {
        const held = follow(event)
        if (!held)
          return
        const [from, to] = [held.hold.path[0]!, held.hold.path.at(-1)!]
        if (held.isOnButton && Math.hypot(to.x - from.x, to.y - from.y) > PRESS_WITHIN) {
          held.isOnButton = false
          event.currentTarget.setPointerCapture?.(event.pointerId)
        }
        if (!held.isOnButton)
          setAim(aimOf(held.hold))
      },
      onPointerUp(event) {
        const held = finger.current
        if (!held || held.id !== event.pointerId)
          return
        letItGo()
        const thrown = onFlick ? letGo(held.hold, event.timeStamp) : null
        if (!thrown)
          return
        setAim(thrown.aim)
        onFlick?.(thrown.aim, thrown.flick)
      },
      onPointerCancel: letItGo,
    },
  }
}
