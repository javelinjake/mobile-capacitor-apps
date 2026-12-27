import numbers from './numbers.json'

/**
 * The marble. It is let go on a table and runs whichever way that is down, along the boards from the middle of one table to
 * the middle of the next, and settles in the lowest place it comes to. It is only a sum: the page asks for it a frame at a
 * time, and with "Steady lights" all at once.
 */

export interface Marble {
  /** Along the row, in tables: 0 is the middle of the first, and 2.5 is half way from the third to the fourth. */
  at: number
  /** Tables a second, and less than nothing going left. */
  speed: number
}

/** How often it is worked out, whatever the screen can do, so it always stops in the same place. */
export const TICKS_A_SECOND = 120
const TICK = 1 / TICKS_A_SECOND

const { pull, rub, fastest, bounce, stillBelow, dips, longest } = numbers.marble

export const letGo = (table: number): Marble => ({ at: table, speed: 0 })

/** How high the boards are here, in rings. */
export function boardsAt(tops: readonly number[], at: number): number {
  const from = Math.min(tops.length - 2, Math.max(0, Math.floor(at)))
  return tops[from]! + (tops[from + 1]! - tops[from]!) * (at - from)
}

/** What pulls it, in tables a second each second: down the board it is on, or off a table to whichever side falls away most. */
function pullAt(tops: readonly number[], { at, speed }: Marble): number {
  const table = Math.round(at)
  const isOnATable = Math.abs(at - table) < 0.02
  const left = tops[table - 1] === undefined ? 0 : tops[table - 1]! - tops[table]!
  const right = tops[table + 1] === undefined ? 0 : tops[table + 1]! - tops[table]!
  if (!isOnATable) {
    const from = Math.floor(at)
    return -pull * (tops[from + 1]! - tops[from]!)
  }
  // Rolling over one, it feels the board it is coming on to. Still, it goes the way that is steepest.
  if (Math.abs(speed) > stillBelow)
    return speed > 0 ? -pull * right : pull * left
  if (left >= 0 && right >= 0)
    return 0
  return left < right ? pull * left : -pull * right
}

/** It has stopped, and will stay stopped until somebody moves a ring. */
export const isAtRest = (tops: readonly number[], marble: Marble): boolean => Math.abs(marble.speed) <= stillBelow && Math.abs(pullAt(tops, marble)) <= rub

/** One tick later. The very same marble once it has stopped. */
function tick(tops: readonly number[], marble: Marble): Marble {
  if (isAtRest(tops, marble))
    return marble.speed === 0 ? marble : { ...marble, speed: 0 }
  const last = tops.length - 1
  const pulled = marble.speed + pullAt(tops, marble) * TICK
  // Rubbing only ever slows it down. It never pushes it back the other way.
  const rubbed = Math.sign(pulled) * Math.max(0, Math.abs(pulled) - rub * TICK)
  const speed = Math.max(-fastest, Math.min(fastest, rubbed))
  const at = marble.at + speed * TICK
  // There is a lip at each end, so it comes back.
  if (at < 0 || at > last)
    return { at: Math.max(0, Math.min(last, at)), speed: -speed * bounce }
  // Rocking in a dip, less and less, until the dip has it.
  const table = Math.round(at)
  const isInADip = (tops[table - 1] ?? Infinity) >= tops[table]! && (tops[table + 1] ?? Infinity) >= tops[table]!
  if (isInADip && Math.abs(at - table) < dips.within && Math.abs(speed) < dips.slowerThan)
    return { at: table, speed: 0 }
  return { at, speed }
}

/** This many ticks later. */
export function rollOn(tops: readonly number[], marble: Marble, ticks: number): Marble {
  let rolling = marble
  for (let count = 0; count < ticks && !isAtRest(tops, rolling); count++)
    rolling = tick(tops, rolling)
  return isAtRest(tops, rolling) && rolling.speed !== 0 ? { ...rolling, speed: 0 } : rolling
}

/** Where it ends up, with nobody watching. */
export const whereItStops = (tops: readonly number[], from: number): Marble => rollOn(tops, letGo(from), longest * TICKS_A_SECOND)
