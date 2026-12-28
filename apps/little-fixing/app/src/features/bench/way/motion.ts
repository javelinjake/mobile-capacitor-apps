import type { Lay } from '@ld/little-fixing-core'
import type { Pose } from './see'
import type { Solid } from './solid'
import { LAYS } from '@ld/little-fixing-core'

/** How a part turns, comes down and bends, from one frame to the next. Plain sums, so a test can play it with no page. */

export interface Motion {
  /** Degrees, and it can have been round any number of times. */
  turn: number
  lift: number
  /** Milliseconds since somebody bent one. Null when nobody has, since it was last put down. */
  bending: number | null
}

export interface Wants {
  /** Null while it has not been put down yet. */
  lay: Lay | null
  /** A finger has it, and is turning it. */
  isHeld: boolean
}

/** Cubes above the bed, before it is put down and while you turn it. */
const IN_HAND = 5
const HELD = 2.4
export const START: Motion = { turn: 0, lift: IN_HAND, bending: null }

const THIRD = 120

// Bending one. It goes over, and then either comes back with a wobble or comes apart.
const GOES_OVER = 260
const STAYS = 140
const COMES_BACK = 520
const FLIES = 480
/** After this, whichever it was, nothing is moving. */
export const LONGEST_BEND = GOES_OVER + STAYS + COMES_BACK
/** Cubes that the far end goes, for each cube it is long. */
const BENDS = 0.24
const GIVES = 0.12

/** Milliseconds for most of a turn, or of coming down. */
const SETTLES = 75
const NEARLY = 0.6

export const turnOf = (lay: Lay | null): number => lay === null ? 0 : LAYS.indexOf(lay) * THIRD

/** The way it would lie if you let go of it now. */
export function nearestLay(turn: number): Lay {
  const thirds = Math.round(turn / THIRD) % LAYS.length
  return LAYS[(thirds + LAYS.length) % LAYS.length]!
}

/** Where it is going: the nearest place round the circle from here that is that way up. */
function goal(turn: number, lay: Lay | null): number {
  const round = THIRD * LAYS.length
  return turnOf(lay) + Math.round((turn - turnOf(lay)) / round) * round
}

/** On the bed, and done going round. */
export const isDown = ({ turn, lift }: Motion, lay: Lay | null): boolean => lift === 0 && turn === goal(turn, lay)

/** There at once, for "Steady lights" and for the first picture. */
export function settledAt({ lay, isHeld }: Wants, { turn, bending }: Motion): Motion {
  return { turn: isHeld ? turn : goal(turn, lay), lift: lay === null ? IN_HAND : 0, bending: bending === null ? null : LONGEST_BEND }
}

/** The very same motion when nothing is moving any more. */
export function moved(motion: Motion, wants: Wants, ms: number): Motion {
  const share = 1 - Math.exp(-ms / SETTLES)
  const [turnTo, liftTo] = [wants.isHeld ? motion.turn : goal(motion.turn, wants.lay), wants.isHeld ? HELD : wants.lay === null ? IN_HAND : 0]
  const turn = Math.abs(turnTo - motion.turn) < NEARLY ? turnTo : motion.turn + (turnTo - motion.turn) * share
  const lift = Math.abs(liftTo - motion.lift) < 0.04 ? liftTo : motion.lift + (liftTo - motion.lift) * share
  const bending = motion.bending === null ? null : Math.min(LONGEST_BEND, motion.bending + ms)
  return turn === motion.turn && lift === motion.lift && bending === motion.bending ? motion : { turn, lift, bending }
}

const easeOut = (through: number) => 1 - (1 - through) ** 2

/** How it looks so many milliseconds after somebody began to bend it. */
export function bentAt(bending: number | null, holds: boolean, long: number): Pick<Pose, 'bend'> & { gone: number | null } {
  if (bending === null)
    return { bend: 0, gone: null }
  const over = easeOut(Math.min(1, bending / GOES_OVER))
  if (!holds) {
    const after = bending - GOES_OVER
    return after < 0 ? { bend: over * GIVES * long, gone: null } : { bend: GIVES * long * 0.25, gone: easeOut(Math.min(1, after / FLIES)) }
  }
  const after = (bending - GOES_OVER - STAYS) / COMES_BACK
  if (after < 0)
    return { bend: over * BENDS * long, gone: null }
  return { bend: after >= 1 ? 0 : BENDS * long * Math.cos(after * Math.PI * 3) * (1 - after) ** 2, gone: null }
}

/** Where it would come apart: the thinnest place it has, nearest to the end that is held. */
export function weakest({ size, cubes, pull }: Solid): number {
  const [length, width] = size
  const long = size[pull]!
  const counts = Array.from({ length: long }, () => 0)
  cubes.forEach((cube, index) => {
    if (cube)
      counts[[index % length, Math.floor(index / length) % width, Math.floor(index / length / width)][pull]!]!++
  })
  // Not the very ends, which are where you have hold of it.
  const inside = counts.map((_, along) => along).slice(1, Math.max(3, Math.ceil(long * 0.7)))
  return inside.reduce((thinnest, along) => counts[along]! < counts[thinnest]! ? along : thinnest)
}
