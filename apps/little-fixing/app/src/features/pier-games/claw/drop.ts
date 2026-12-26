import type { Grab } from '@ld/little-fixing-core'

/** What there is to see of a drop, once the rules have said what comes of it. Milliseconds in, and what it all looks like out. */

export type Came = Grab['came']

export interface Dropping {
  /** How far down the claw is: 0 is wound up, and 1 is on the floor. */
  depth: number
  isShut: boolean
  /** It has hold of the thing. */
  isHolding: boolean
  /** How far the thing has fallen since it was let go of, from 0 to 1. */
  fallen: number
  /** On the way to the chute, or there. */
  isCarrying: boolean
  isOver: boolean
}

const DOWN = 620
const SHUT = 260
const UP = 740
const FALLS = 260
/** A slip comes most of the way up, which is what is so sad about it. */
const SLIPS_AT = 0.62
/** The bear comes a little way, is looked at, and is put back. */
const BEAR = { up: 0.4, rises: 420, looks: 700 }
const CARRIES = 1150
const LETS_GO = 380

function smooth(from: number, to: number, ms: number) {
  const share = Math.max(0, Math.min(1, (ms - from) / (to - from)))
  return share * share * (3 - 2 * share)
}

const STILL: Dropping = { depth: 0, isShut: false, isHolding: false, fallen: 0, isCarrying: false, isOver: false }
const GRABBED = DOWN + SHUT

/** How it is, this long after you dropped it. */
export function dropAt(came: Came, ms: number): Dropping {
  const depth = smooth(0, DOWN, ms)
  if (ms < DOWN)
    return { ...STILL, depth }
  if (ms < GRABBED)
    return { ...STILL, depth, isShut: true }
  const up = GRABBED + UP
  const rising = 1 - smooth(GRABBED, up, ms)
  switch (came) {
    case 'floor': return { ...STILL, depth: rising, isShut: ms < up, isOver: ms >= up }
    case 'bear': return withTheBear(ms - GRABBED)
    case 'slipped': {
      const slips = GRABBED + UP * SLIPS_AT
      const fallen = Math.max(0, Math.min(1, (ms - slips) / FALLS))
      // It shuts on nothing, and goes on up as if it had not noticed.
      return { ...STILL, depth: rising, isShut: true, isHolding: ms < slips, fallen, isOver: ms >= up + 220 }
    }
    case 'won': {
      const there = up + CARRIES
      return { ...STILL, depth: rising, isShut: ms < there, isHolding: ms < there, fallen: Math.max(0, Math.min(1, (ms - there) / LETS_GO)), isCarrying: ms >= up, isOver: ms >= there + LETS_GO }
    }
  }
}

function withTheBear(ms: number): Dropping {
  const { up, rises, looks } = BEAR
  const back = rises + looks
  const down = back + rises
  if (ms < down)
    return { ...STILL, depth: 1 - up * (smooth(0, rises, ms) - smooth(back, down, ms)), isShut: true, isHolding: true }
  return { ...STILL, depth: 1 - smooth(down + 160, down + 160 + UP, ms), isOver: ms >= down + 160 + UP }
}

/** How long each of them takes. */
export const TAKES: Record<Came, number> = {
  floor: GRABBED + UP,
  bear: GRABBED + BEAR.rises * 2 + BEAR.looks + 160 + UP,
  slipped: GRABBED + UP + 220,
  won: GRABBED + UP + CARRIES + LETS_GO,
}

/** How far down it was when it let go. */
export const SLIP_DEPTH = dropAt('slipped', GRABBED + UP * SLIPS_AT).depth
