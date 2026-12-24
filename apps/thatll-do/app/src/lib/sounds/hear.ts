import type { Field, Flock } from '@ld/thatll-do-core'
import type { Call } from './calls'
import { LAMB, RAM } from '@ld/thatll-do-core'

/** What there is to hear in a field at a moment, as plain sums. The noise itself is made in sounds.ts. */

export interface Bleat {
  call: Call
  loudness: number
  /** -1 on the left, 1 on the right. */
  pan: number
  /** Nobody bleats quite like anybody else. */
  rate: number
}

/** Bleats a second from a flock that is not bothered, and the most there ever are from one that is. */
const NOW_AND_THEN = 0.3
const MOST = 5
/** How many frightened sheep it takes to add one bleat a second. */
const FRIGHTENED_PER_BLEAT = 9

/** A sheep's fastest, near enough: at this speed its feet are as loud as they get. */
const RUNNING = 70

const callOf = (kind: number): Call => kind === LAMB ? 'lamb' : kind === RAM ? 'ram' : 'ewe'

/** One sheep that has something to say, from where it is. A frightened one is louder. */
function bleatOf(flock: Flock, field: Field, i: number, random: () => number): Bleat {
  return {
    call: callOf(flock.kind[i]),
    loudness: 0.22 + 0.5 * flock.fright[i] + 0.1 * random(),
    pan: Math.max(-1, Math.min(1, (flock.x[i] / field.width * 2 - 1) * 0.85)),
    rate: 0.9 + 0.22 * random(),
  }
}

/** Who bleats in the next `seconds`, or nobody. The more of them are frightened, the more often it is. */
export function bleatIn(flock: Flock, field: Field, seconds: number, random: () => number): Bleat | undefined {
  let frightened = 0
  for (let i = 0; i < flock.count; i++)
    frightened += flock.fright[i]
  const often = Math.min(MOST, NOW_AND_THEN + frightened / FRIGHTENED_PER_BLEAT)
  if (random() > often * seconds)
    return undefined
  // Whoever is the more frightened of two, so it is mostly the ones by the dog.
  const [a, b] = [Math.floor(random() * flock.count), Math.floor(random() * flock.count)]
  return bleatOf(flock, field, flock.fright[a] >= flock.fright[b] ? a : b, random)
}

/** How loud all their feet are, from 0 to 1. It grows with the flock, but never as fast as the flock does. */
export function patterOf(flock: Flock): number {
  let feet = 0
  for (let i = 0; i < flock.count; i++)
    feet += Math.min(1, Math.sqrt(flock.vx[i] ** 2 + flock.vy[i] ** 2) / RUNNING)
  return Math.min(1, Math.sqrt(feet / 120))
}
