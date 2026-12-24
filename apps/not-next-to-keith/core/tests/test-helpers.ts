import type { Person, Wedding } from '../src'
import { CHRISTMAS_EVE } from '../src/maker'

/** The table worked through in the build spec: Priya, Tom, Mo, Keith, Nan, Jean, Dev, Sofia. */
export const TODAY = CHRISTMAS_EVE

/** A small wedding for one test, with only the parts that test is about filled in. */
export function weddingWith(parts: Partial<Wedding>): Wedding {
  return { id: 'test', seats: 8, couple: ['priya', 'tom'], guests: [], features: {}, clues: [], answer: [], hints: [], rounds: 1, ...parts }
}

/** A seating from a list of people in chair order. */
export function seated(people: readonly Person[]) {
  return Object.fromEntries(people.map((person, chair) => [person, chair]))
}
