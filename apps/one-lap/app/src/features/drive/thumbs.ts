import type { Steer } from '@ld/one-lap-core'
import type { Steering } from '@/lib/settings'

/** How far one thumb slides before the wheels turn. */
const SLIDE = 14

interface Touch {
  /** Where the thumb went down. In `slide` this follows it, so changing direction never means going all the way back. */
  from: number
  steer: Steer
}

/**
 * Turns thumbs and keys into left, right or neither. `sides`: hold either half of the screen, and both at once is
 * straight on. `slide`: put one thumb anywhere and slide it.
 */
export function createThumbs() {
  const touches = new Map<number, Touch>()
  const keys = new Set<'left' | 'right'>()
  let steering: Steering = 'sides'

  return {
    setSteering(next: Steering) {
      if (next !== steering)
        touches.clear()
      steering = next
    },
    /** `x` is across the screen, `middle` the middle of it. */
    press(id: number, x: number, middle: number) {
      touches.set(id, { from: x, steer: steering === 'slide' ? 0 : x < middle ? -1 : 1 })
    },
    move(id: number, x: number) {
      const touch = touches.get(id)
      if (!touch || steering !== 'slide')
        return
      const moved = x - touch.from
      if (Math.abs(moved) >= SLIDE) {
        touch.steer = moved < 0 ? -1 : 1
        touch.from = x - touch.steer * SLIDE
      }
      else if (Math.abs(moved) < SLIDE / 2) {
        touch.steer = 0
      }
    },
    lift(id: number) {
      touches.delete(id)
    },
    key(side: 'left' | 'right', isDown: boolean) {
      if (isDown)
        keys.add(side)
      else
        keys.delete(side)
    },
    /** Everything let go: the app was left, or the lap is over. */
    letGo() {
      touches.clear()
      keys.clear()
    },
    want(): Steer {
      const held = [...touches.values()].map(touch => touch.steer)
      const isLeft = keys.has('left') || held.includes(-1)
      const isRight = keys.has('right') || held.includes(1)
      return isLeft === isRight ? 0 : isLeft ? -1 : 1
    },
  }
}

export type Thumbs = ReturnType<typeof createThumbs>
