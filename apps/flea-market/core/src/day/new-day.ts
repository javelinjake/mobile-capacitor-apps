import type { Hall } from '../goods/jobs'
import type { Person, PersonId } from '../people/types'
import type { Day } from './types'
import { hallAfter } from '../goods/jobs'
import { STALL } from '../numbers'
import { PEOPLE } from '../people/people'
import { newCustomer } from './customers'
import { randomFrom, shuffled } from './random'

/** Each game’s days are this far apart, so no two of them ever share a day’s numbers. */
const DAYS_APART = 1000

/** Who will come: everybody once, in any order, then everybody again, until there are enough. */
function peopleFor(known: readonly Person[], many: number, next: () => number): PersonId[] {
  const people: PersonId[] = []
  let bag: Person[] = []
  while (people.length < many) {
    if (bag.length === 0)
      bag = shuffled(known, next)
    people.push(bag.pop()!.id)
  }
  return people
}

/** The next person steps up to a place, or nobody does if that was everybody. */
export function arrive(day: Day, place: number, next: () => number): Day {
  const who = day.people[day.arrived]
  const customer = who ? newCustomer(who, day, place, next) : null
  return {
    ...day,
    here: day.here.map((there, index) => index === place ? customer : there),
    arrived: day.arrived + (who ? 1 : 0),
    nextId: day.nextId + (who ? 1 : 0),
  }
}

interface Opening {
  number: number
  seed: number
  hall: Hall
  known: readonly Person[]
  board?: Day['board']
  favoured?: readonly number[]
}

export function openStall({ number, seed, hall, known, board = [], favoured }: Opening): Day {
  const random = randomFrom(seed, 0)
  const people = peopleFor(known, hall.people, random.next)
  let day: Day = {
    number,
    seed,
    drawn: 0,
    hall,
    favoured: favoured ?? null,
    van: hall.van,
    board: Array.from({ length: hall.spaces }, (_, at) => board[at] ?? null),
    here: Array.from({ length: STALL.places }, () => null),
    people,
    arrived: 0,
    sold: [],
    takings: 0,
    walked: 0,
    moves: 0,
    // What was left on the stall overnight keeps its ids.
    nextId: 1 + Math.max(0, ...board.map(held => held?.id ?? 0)),
  }
  for (let place = 0; place < STALL.places; place++)
    day = arrive(day, place, random.next)
  return { ...day, drawn: random.drawn() }
}

export interface MarketDay {
  /** This game’s own number, made up when it was started. */
  game: number
  number: number
  jobsDone: number
  /** What was left on the stall last night. */
  board: Day['board']
  /** The professor, the twins, Mo and Lady Blythe come with the purchase. */
  isUnlocked: boolean
}

export function newDay({ game, number, jobsDone, board, isUnlocked }: MarketDay): Day {
  const known = PEOPLE.filter(person => person.fromDay <= number && (person.isFree || isUnlocked))
  return openStall({ number, seed: game * DAYS_APART + number, hall: hallAfter(jobsDone), known, board })
}
