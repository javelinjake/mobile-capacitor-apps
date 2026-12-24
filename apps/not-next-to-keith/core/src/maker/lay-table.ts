import type { Rng } from '@ld/utils/random/rng'
import type { Feature, Person, Seats, Wedding } from '../types'
import { areSweethearts, canMarry, FEUD_IDS, FEUD_PAIRS } from '../family/feuds'
import { relative } from '../family/people'
import { isNear, seatsBetween } from '../rules/neighbours'
import { PEOPLE_IDS } from '../types'

type Laid = Pick<Wedding, 'seats' | 'couple' | 'guests' | 'features' | 'answer'>

/** How many tables are laid before the most in-character one is kept. More would make every table feel the same. */
const TABLES_TO_COMPARE = 6

/** Any two relatives without a feud, but nobody who was married in the last few weddings. */
export function pickCouple(rng: Rng, resting: readonly Person[] = []): [Person, Person] {
  const free = PEOPLE_IDS.filter(person => !resting.includes(person))
  const couples = free.flatMap(one => free.filter(other => canMarry(one, other)).map((other): [Person, Person] => [one, other]))
  return rng.pick(couples)
}

/** Keith is always coming. Nan nearly always is. The rest take turns. */
function pickGuests(rng: Rng, seats: Seats, couple: readonly Person[]): Person[] {
  const invited: Person[] = ['keith']
  if (rng.next() < 0.85)
    invited.push('nan')
  const others = PEOPLE_IDS.filter(person => !couple.includes(person) && !invited.includes(person) && person !== 'nan')
  invited.push(...rng.shuffle(others).slice(0, seats - 2 - invited.length))
  return PEOPLE_IDS.filter(person => invited.includes(person))
}

/** One or two neighbouring chairs that nothing else is near yet. */
function pickChairs(rng: Rng, seats: Seats, taken: readonly number[]): number[] {
  const free = Array.from({ length: seats - 2 }, (_, index) => index + 2).filter(chair => !taken.includes(chair))
  const first = rng.pick(free)
  const wantsTwo = rng.next() < 0.6
  return wantsTwo && free.includes(first + 1) ? [first, first + 1] : [first]
}

/**
 * The cake is nearly always there. A room has a kitchen or a way out, never both, because on the table they are both a
 * door.
 */
function pickFeatures(rng: Rng, seats: Seats): Wedding['features'] {
  const wanted: Feature[] = [rng.pick(['kitchen', 'door'] as const)]
  if (rng.next() < 0.9)
    wanted.push('cake')
  if (seats > 6 && rng.next() < 0.6)
    wanted.push('speaker')
  const features: Wedding['features'] = {}
  const taken: number[] = []
  for (const feature of wanted) {
    const chairs = pickChairs(rng, seats, taken)
    features[feature] = chairs
    taken.push(...chairs)
  }
  return features
}

/** Two people with a feud are never left side by side in an answer. That would make it a very different wedding. */
function keepsThePeace(answer: readonly Person[], seats: number): boolean {
  return FEUD_IDS.every((id) => {
    const [one, other] = FEUD_PAIRS[id].map(person => answer.indexOf(person))
    return one < 0 || other < 0 || seatsBetween(one, other, seats) !== 1
  })
}

/** How much a table looks like this family: people near what they like, brothers face to face, Nan in the middle. */
function howInCharacter(table: Laid): number {
  const chairOf = (person: Person) => table.answer.indexOf(person)
  const gap = (one: Person, other: Person) => {
    const bothHere = table.answer.includes(one) && table.answer.includes(other)
    return bothHere ? seatsBetween(chairOf(one), chairOf(other), table.seats) : 0
  }
  let score = 0
  for (const guest of table.guests) {
    const { likes } = relative(guest)
    if (likes && isNear(table, chairOf(guest), likes))
      score++
  }
  if (gap('mo', 'dev') === table.seats / 2)
    score++
  if (gap('bev', 'ray') === 2)
    score++
  if (gap('nan', 'keith') === 1 && gap('nan', 'jean') === 1)
    score++
  for (const [place, one] of table.answer.entries()) {
    const next = table.answer[(place + 1) % table.seats]
    if (areSweethearts(one, next))
      score++
  }
  return score
}

/** A finished table with everybody in their right place, before anyone has said a word about it. */
export function layTable(rng: Rng, seats: Seats, couple: [Person, Person]): Laid | undefined {
  const guests = pickGuests(rng, seats, couple)
  const features = pickFeatures(rng, seats)
  const tables: Laid[] = []
  for (let count = 0; count < TABLES_TO_COMPARE; count++) {
    const answer = [...couple, ...rng.shuffle(guests)]
    if (keepsThePeace(answer, seats))
      tables.push({ seats, couple, guests, features, answer })
  }
  if (tables.length === 0)
    return undefined
  return tables.reduce((best, table) => howInCharacter(table) > howInCharacter(best) ? table : best)
}
