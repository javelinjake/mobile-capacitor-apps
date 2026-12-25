import type { Pad, Touch } from '@ld/two-point-two-core'

/** Which way a swipe went, as a direction one long. */
export interface Way { x: number, y: number }
export type OnTouch = (pad: Pad, kind: Touch['kind'], at: number, way?: Way) => void

export interface Finger { id: number, x: number, y: number, at: number }

/** How far a finger travels, in CSS pixels, before it is a swipe. Any direction will do. */
export const SWIPE = 40
/** A tapped tyre goes off to the right. */
const ACROSS: Way = { x: 1, y: 0 }

interface Follow { pad: Pad, x: number, y: number, isSpent: boolean }

/**
 * Follows every finger by its own id and turns what they do into touches of the jack, the gun and the tyre. Knows nothing
 * about the page, the clock or the rules.
 *
 * `isTapping` is “One finger at a time”: a tap holds a pad, another lets it go, and a tap on the tyre is a swipe.
 */
export function createFingers({ isTapping, onTouch }: { isTapping: boolean, onTouch: OnTouch }) {
  const followed = new Map<number, Follow>()
  /** Pads held by a tap, a key or a screen reader instead of by a finger that is still down. */
  const latched = new Set<Pad>()

  const isHeld = (pad: Pad) => latched.has(pad) || [...followed.values()].some(finger => finger.pad === pad && !finger.isSpent)

  /** Two thumbs on one pad are still one press of it. */
  function change(pad: Pad, at: number, make: () => void) {
    const wasHeld = isHeld(pad)
    make()
    if (isHeld(pad) !== wasHeld)
      onTouch(pad, wasHeld ? 'up' : 'down', at)
  }

  function hold(pad: Pad, at: number) {
    if (pad === 'tyre')
      onTouch(pad, 'swipe', at, ACROSS)
    else
      change(pad, at, () => latched.add(pad))
  }

  const letGoOf = (pad: Pad, at: number) => change(pad, at, () => latched.delete(pad))
  const toggle = (pad: Pad, at: number) => latched.has(pad) ? letGoOf(pad, at) : hold(pad, at)

  function up(id: number, at: number) {
    const finger = followed.get(id)
    if (finger?.pad === 'tyre')
      followed.delete(id)
    else if (finger)
      change(finger.pad, at, () => followed.delete(id))
  }

  return {
    hold,
    letGoOf,
    toggle,
    up,
    down(pad: Pad, { id, x, y, at }: Finger) {
      if (isTapping)
        toggle(pad, at)
      else if (pad === 'tyre')
        followed.set(id, { pad, x, y, isSpent: false })
      else
        change(pad, at, () => followed.set(id, { pad, x, y, isSpent: false }))
    },
    /** `isOn` says whether a pad is still under a point, for a thumb that has slid off. */
    move({ id, x, y, at }: Finger, isOn: (pad: Pad, x: number, y: number) => boolean) {
      const finger = followed.get(id)
      if (!finger || finger.isSpent)
        return
      if (finger.pad !== 'tyre') {
        if (!isOn(finger.pad, x, y))
          up(id, at)
        return
      }
      const [across, down] = [x - finger.x, y - finger.y]
      const far = Math.hypot(across, down)
      if (far < SWIPE)
        return
      // One swipe to a touch: the finger has to come off before it can take hold of the next tyre.
      finger.isSpent = true
      onTouch('tyre', 'swipe', at, { x: across / far, y: down / far })
    },
    /** The phone took the screen away. */
    letGoOfEverything(at: number) {
      for (const id of [...followed.keys()])
        up(id, at)
      for (const pad of [...latched])
        letGoOf(pad, at)
    },
  }
}

export type Fingers = ReturnType<typeof createFingers>
