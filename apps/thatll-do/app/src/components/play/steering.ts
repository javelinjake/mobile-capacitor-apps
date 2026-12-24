import type { Field } from '@ld/thatll-do-core'
import type { View } from '@/components/field/view'
import { dragTo, pushOf, STANDING, wantFor } from '@ld/thatll-do-core'
import { toField } from '@/components/field/view'

interface Place { x: number, y: number }

/** How far a stick has to be pushed before it means anything. */
const STICK_RESTS = 0.18

const WAYS: Record<string, Place | undefined> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
}

const wayOf = (key: string) => WAYS[key.length === 1 ? key.toLowerCase() : key]

/** The parts of a gamepad the dog listens to: the left stick, and the arrows beside it. */
export interface Pad { axes: readonly number[], buttons: readonly { pressed: boolean }[] }

/** Which way a gamepad is being pushed. */
export function padPush(pads: readonly (Pad | null)[]): Place {
  for (const pad of pads) {
    if (!pad)
      continue
    const [x = 0, y = 0] = pad.axes
    if (Math.sqrt(x * x + y * y) > STICK_RESTS)
      return pushOf(x, y)
    const pressed = (button: number) => pad.buttons[button]?.pressed ? 1 : 0
    const arrows = { x: pressed(15) - pressed(14), y: pressed(13) - pressed(12) }
    if (arrows.x !== 0 || arrows.y !== 0)
      return pushOf(arrows.x, arrows.y)
  }
  return STANDING
}

export interface Steering {
  fingerDown: (id: number, at: Place) => void
  fingerMoved: (id: number, at: Place) => void
  fingerUp: (id: number) => void
  /** True when the key means something here, so the page does not scroll as well. */
  keyDown: (key: string) => boolean
  keyUp: (key: string) => void
  letGo: () => void
  /** Whether anybody is asking the dog for anything. */
  isAsking: (pads: readonly (Pad | null)[]) => boolean
  /** Where the dog should make for, in the field, or null to stand still. */
  want: (dog: Place, field: Field, view: View, pads: readonly (Pad | null)[]) => Place | null
}

/**
 * Turns a finger, the arrow keys or a gamepad into somewhere to run. Places are in CSS pixels from the top left of the
 * screen. The first finger down steers; another one is ignored until it lifts.
 */
export function createSteering(mode: () => 'drag' | 'finger'): Steering {
  let finger: { id: number, middle: Place, at: Place, push: Place } | null = null
  const keys = new Set<string>()

  function pushNow(pads: readonly (Pad | null)[]): Place {
    if (keys.size > 0) {
      const ways = [...keys].map(key => wayOf(key)!)
      return pushOf(ways.reduce((sum, { x }) => sum + x, 0), ways.reduce((sum, { y }) => sum + y, 0))
    }
    return finger ? finger.push : padPush(pads)
  }

  return {
    fingerDown(id, at) {
      finger ??= { id, middle: at, at, push: STANDING }
    },
    fingerMoved(id, at) {
      if (finger?.id === id)
        finger = { id, at, ...dragTo(finger.middle, at) }
    },
    fingerUp(id) {
      if (finger?.id === id)
        finger = null
    },
    keyDown(key) {
      const isWay = wayOf(key) !== undefined
      if (isWay)
        keys.add(key.length === 1 ? key.toLowerCase() : key)
      return isWay
    },
    keyUp(key) {
      keys.delete(key.length === 1 ? key.toLowerCase() : key)
    },
    letGo() {
      finger = null
      keys.clear()
    },
    isAsking: pads => finger !== null || keys.size > 0 || padPush(pads) !== STANDING,
    want(dog, field, view, pads) {
      if (finger && keys.size === 0 && mode() === 'finger')
        return toField(view, finger.at)
      const push = pushNow(pads)
      return push.x === 0 && push.y === 0 ? null : wantFor(push, dog, field)
    },
  }
}
