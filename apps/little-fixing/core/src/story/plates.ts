import type { Line } from './types'
import { tell } from './say'
import { howLong } from './told'

/** What the game says about plates, and about boxes of things to put on them. */

const things = (count: number) => count === 1 ? 'One thing' : `${count} things`

/** One plate is on, with this many village minutes to go, or none of them is. The rest are in the queue. */
export function laidOut(count: number, minutes: number): Line[] {
  if (minutes > 0)
    return [tell(count === 1 ? `That’s on. Ready in ${howLong(minutes)}.` : `The first plate’s on. Ready in ${howLong(minutes)}. ${count === 2 ? 'The other’s' : 'The others are'} waiting.`)]
  return [tell(count === 1 ? 'Laid out, and waiting for a printer.' : `${count} plates laid out, and waiting for a printer.`)]
}

export function started(count: number, minutes: number): Line[] {
  return [tell(`${things(count)} on one plate. Ready in ${howLong(minutes)}.`)]
}
