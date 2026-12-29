import type { PersonId } from '@ld/flea-market-core'
import { JOBS, PEOPLE } from '@ld/flea-market-core'

/** Somebody in the hall. Places are in the picture’s own units: across from 0 to 390, and `feet` down from the top. */
export interface Stander {
  who: PersonId
  across: number
  feet: number
  /** How far they wander while you watch. */
  wanders: number
  /** So that nobody moves in step. */
  delay: number
}

/** The best spots first. Nobody stands in front of the tea bar, or in the way of the sign that says it’s closed. */
const SPOTS: readonly Omit<Stander, 'who'>[] = [
  { across: 118, feet: 388, wanders: 16, delay: 0 },
  { across: 262, feet: 386, wanders: -14, delay: 2.4 },
  { across: 48, feet: 398, wanders: 12, delay: 4.1 },
  { across: 228, feet: 402, wanders: 18, delay: 1.3 },
  { across: 148, feet: 404, wanders: -12, delay: 3.2 },
]
const QUEUE_ROWS = [{ feet: 398, first: 22 }, { feet: 436, first: 38 }] as const
const QUEUE_APART = 62

/** The day the doors open: all twelve, in two rows. */
function everybody(): Stander[] {
  return PEOPLE.map(({ id }, place) => {
    const row = QUEUE_ROWS[place < PEOPLE.length / 2 ? 0 : 1]
    return { who: id, across: row.first + (place % (PEOPLE.length / 2)) * QUEUE_APART, feet: row.feet, wanders: 0, delay: (place * 7 % 12) / 4 }
  })
}

/**
 * Who is in the hall. It starts empty, and somebody you have sold to turns up for every couple of jobs you do. Different
 * people are about each day.
 */
export function crowdFor({ day, jobsDone, soldTo }: { day: number, jobsDone: number, soldTo: Partial<Record<PersonId, number>> }): Stander[] {
  if (jobsDone >= JOBS.length)
    return everybody()
  const met = PEOPLE.filter(({ id }) => soldTo[id])
  const many = Math.min(SPOTS.length, met.length, Math.ceil(jobsDone / 2))
  return Array.from({ length: many }, (_, place) => ({ ...SPOTS[place]!, who: met[(day + place) % met.length]!.id }))
}
