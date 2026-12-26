import type { Spot } from './plan'

/** The weight of the claw on its string: it goes on a little after the truck has stopped, and comes back. */

export interface Swing {
  /** Where the truck is. */
  at: Spot
  /** Where the claw itself is, and how fast it is going. */
  claw: Spot
  speed: Spot
}

/** Milliseconds for the truck to go most of the way to where it is wanted. */
const FOLLOWS = 75
/** How quickly it swings, in turns a second times two pi, and how soon that dies away. */
const QUICK = 7.4
const DAMP = 0.23
const STEP = 8

export const hangStill = (at: Spot): Swing => ({ at, claw: at, speed: { across: 0, back: 0 } })

/** How fast it is going after being pulled back towards the truck for a moment. */
const pull = (speed: number, away: number, seconds: number) => speed + (QUICK * QUICK * away - 2 * DAMP * QUICK * speed) * seconds

/** A little later. In calm it is simply there. The same one comes back when it has got there and is hanging still. */
export function swingTo(swing: Swing, to: Spot, ms: number, isCalm: boolean): Swing {
  if (isCalm || isStill(swing, to))
    return swing.at.across === to.across && swing.at.back === to.back && swing.claw === swing.at ? swing : hangStill(to)
  let { at, claw, speed } = swing
  for (let left = ms; left > 0; left -= STEP) {
    const seconds = Math.min(left, STEP) / 1000
    const near = 1 - Math.exp(-Math.min(left, STEP) / FOLLOWS)
    at = { across: at.across + (to.across - at.across) * near, back: at.back + (to.back - at.back) * near }
    speed = { across: pull(speed.across, at.across - claw.across, seconds), back: pull(speed.back, at.back - claw.back, seconds) }
    claw = { across: claw.across + speed.across * seconds, back: claw.back + speed.back * seconds }
  }
  return { at, claw, speed }
}

/** Less than anybody could see. */
function isStill({ at, claw, speed }: Swing, to: Spot): boolean {
  const far = Math.max(Math.abs(at.across - to.across), Math.abs(at.back - to.back), Math.abs(claw.across - to.across), Math.abs(claw.back - to.back))
  return far < 0.01 && Math.abs(speed.across) < 0.05 && Math.abs(speed.back) < 0.05
}
