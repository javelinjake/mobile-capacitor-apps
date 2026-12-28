import type { PointerEvent } from 'react'
import type { Held, Shown } from '@/world/art/plate/paint-plate'
import type { PlatePlan } from '@/world/art/plate/plan'
import { isOverPlate, landing } from '@ld/little-fixing-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { areaOf, isOnBed, squareAt, thingAt } from '@/world/art/plate/plan'

/** Points a finger can wander and still have only tapped. */
const TAP = 7
/** Pixels that a block comes up from under a finger, so you can see where it is going, and how far for each one the finger moves. A mouse hides nothing. */
const ABOVE = 15
const QUICKLY = 1.2
/** Milliseconds after a finger lifts in which the browser presses what was under it too. */
const PRESS_AFTER = 500

/** Points between two taps, and milliseconds, for them to be meant for the same thing. It has turned since, and may not be under the finger now. */
const SAME_PLACE = 24
const SAME_GO = 900

interface Spot { x: number, y: number }
interface Finger {
  pointer: number
  /** What it came down on, and where. */
  thing: number | null
  from: Spot
  /** From the back left corner of the block, on the ground, to the finger. */
  grip: Spot
}

/** Where on a block the finger has hold of it, once it is as big as it is on the plate. */
function gripOf(plan: PlatePlan, thing: Shown, from: Spot): Spot {
  const { x, y, width, height } = areaOf(plan, thing)
  const share = (at: number, start: number, long: number) => Math.min(1, Math.max(0, (at - start) / long))
  const [across, along, up] = thing.now
  const { scale } = plan
  return { x: share(from.x, x, width) * across * scale.across, y: share(from.y, y, height) * (along * scale.along + up * scale.up) - up * scale.up }
}

/**
 * A finger on the plate. It drags a block on, along and off again, and the block says where it would land all the way. It
 * only ever lands where it fits, and a drag that ends nowhere leaves it where it was. A tap is for turning one over.
 */
export function useLifting({ plan, things, pixel, onPut, onLift, onTap, onBare }: {
  plan: PlatePlan
  things: readonly Shown[]
  /** Points to one art pixel. */
  pixel: number
  onPut: (id: number, at: Spot) => void
  /** Let go away from the plate. */
  onLift: (id: number) => void
  onTap: (id: number) => void
  /** A tap on the plate, where there is nothing: which square, and how far across it. */
  onBare: (square: Spot) => void
}) {
  const [held, setHeld] = useState<Held | null>(null)
  /** The same, for the next event, which can come before this has been drawn. */
  const latest = useRef<Held | null>(null)
  const finger = useRef<Finger | null>(null)
  const liftedAt = useRef(Number.NEGATIVE_INFINITY)
  /** The last tap that turned something. */
  const tapped = useRef<{ thing: Shown, at: Spot, when: number } | null>(null)

  const hold = (next: Held | null) => {
    latest.current = next
    setHeld(next)
  }
  const spot = (event: PointerEvent<HTMLElement>): Spot => {
    const { left, top } = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - left) / pixel, y: (event.clientY - top) / pixel }
  }
  const letGo = () => {
    finger.current = null
    hold(null)
  }

  // Escape puts back what is in your hand. The page listens for it too, to close, and would take the whole plate with it,
  // so this has to hear it first, wherever on the page the focus is.
  const isHolding = held !== null
  useEffect(() => {
    if (!isHolding)
      return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape')
        return
      event.stopPropagation()
      finger.current = null
      latest.current = null
      setHeld(null)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [isHolding])

  function drag({ from, grip }: Finger, thing: Shown, at: Spot, isMouse: boolean) {
    const moved = Math.hypot(at.x - from.x, at.y - from.y)
    if (!latest.current && moved * pixel < TAP)
      return
    const above = isMouse ? 0 : Math.min(ABOVE, moved * QUICKLY)
    const [x, y] = [at.x - grip.x, at.y - grip.y - above]
    const others = things.flatMap(({ id, at: on, now }) => on && id !== thing.id ? [{ ...on, block: now }] : [])
    const square = squareAt(plan, { x, y })
    const over = landing(plan.size, others, thing.now, square, latest.current?.over ?? null)
    hold({ id: thing.id, x: Math.round(x), y: Math.round(y), over, isNoRoom: !over && isOverPlate(plan.size, thing.now, square) })
  }

  /** One tap after another keeps turning the same one, even when it has turned out from under your finger. */
  function tap(under: number | null, at: Spot, when: number) {
    const last = tapped.current
    const isAgain = last && when - last.when < SAME_GO && Math.hypot(at.x - last.at.x, at.y - last.at.y) * pixel < SAME_PLACE
    const thing = things.find(({ id }) => id === (isAgain ? last.thing.id : under))
    tapped.current = thing ? { thing: isAgain ? last.thing : thing, at, when } : null
    if (!thing)
      return isOnBed(plan, at) ? onBare(squareAt(plan, at)) : undefined
    // Once it has nowhere to go it is beside the plate, and a tap here is no longer for it.
    if (!isAgain || !last.thing.at || thing.at)
      onTap(thing.id)
  }

  return {
    held,
    /** Whether a press is only the one that a browser makes of a finger that has done what it did. A key and a screen reader press the same buttons, and theirs count. */
    isStray: useCallback((event: { timeStamp: number }) => event.timeStamp - liftedAt.current < PRESS_AFTER, []),
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (finger.current || event.button > 0 || (event.target as HTMLElement).closest('[data-more]'))
          return
        const from = spot(event)
        const id = thingAt(plan, things, from)
        const thing = things.find(one => one.id === id)
        finger.current = { pointer: event.pointerId, thing: id, from, grip: thing ? gripOf(plan, thing, from) : { x: 0, y: 0 } }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const now = finger.current
        const thing = things.find(({ id }) => id === now?.thing)
        if (now?.pointer === event.pointerId && thing)
          drag(now, thing, spot(event), event.pointerType === 'mouse')
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        const [now, was] = [finger.current, latest.current]
        // Even after Escape: the browser presses whatever is under it all the same.
        liftedAt.current = event.timeStamp
        if (now?.pointer !== event.pointerId)
          return
        letGo()
        const at = spot(event)
        if (was)
          tapped.current = null
        if (was?.over)
          onPut(was.id, was.over)
        else if (was && !was.isNoRoom)
          onLift(was.id)
        else if (!was && Math.hypot(at.x - now.from.x, at.y - now.from.y) * pixel < TAP)
          tap(now.thing, now.from, event.timeStamp)
      },
      onPointerCancel(event: PointerEvent<HTMLElement>) {
        if (finger.current?.pointer === event.pointerId)
          letGo()
      },
    },
  }
}
