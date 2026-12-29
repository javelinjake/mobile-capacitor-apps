import type { Thing } from '../goods/things'
import type { PersonId } from '../people/types'
import type { Customer, Day } from './types'
import { isSame, usualPrice } from '../goods/things'
import { CUSTOMERS, FAIR, HAGGLE } from '../numbers'
import { HUMS_TWICE, LINES_OF } from '../people/lines'
import { personById } from '../people/people'
import { tidy } from './prices'

type Next = () => number

/** One of the lines that turn up. At a Sunday fair, two of them are likelier than the rest. */
export function anyLine({ hall, favoured }: Pick<Day, 'hall' | 'favoured'>, next: Next): number {
  if (!favoured)
    return Math.floor(next() * hall.lines)
  const weights = Array.from({ length: hall.lines }, (_, line) => favoured.includes(line) ? FAIR.favoured : 1)
  let roll = next() * weights.reduce((sum, weight) => sum + weight, 0)
  return Math.max(0, weights.findIndex(weight => (roll -= weight) < 0))
}

/** Good enough to be asked for, and not what somebody here is already after: only one of them could have it. */
function seenOnTheStall({ board, here }: Day): Thing[] {
  return board.filter(held => held !== null)
    .filter(held => held.step >= CUSTOMERS.seenFromStep && !here.some(customer => customer && isSame(customer.wants, held)))
}

function whatTheyWant(day: Day, next: Next): Thing {
  const seen = seenOnTheStall(day)
  const bolder = Math.min(CUSTOMERS.boldest, day.number * CUSTOMERS.bolderEachDay) + (day.hall.isPosh ? CUSTOMERS.poshWindow : 0)
  const roll = next() + bolder
  const line = anyLine(day, next)
  const under = CUSTOMERS.steps.findIndex(limit => roll < limit)
  const step = 1 + (under < 0 ? CUSTOMERS.steps.length : under)
  if (seen.length > 0 && next() < CUSTOMERS.wantSeen)
    return seen[Math.floor(next() * seen.length)]!
  return { line, step }
}

/** Never three of them after one thing. The third looks at the next line along instead. */
function unlessBothWantIt(wanted: Thing, day: Day, others: readonly (Customer | null)[]): Thing {
  const after = others.filter(other => other && isSame(other.wants, wanted)).length
  return after < 2 ? wanted : { ...wanted, line: (wanted.line + 1) % day.hall.lines }
}

/** Everybody works through what they say, so nobody says the same thing twice in a day or two. */
function openerFor(who: PersonId, day: Day, isKeen: boolean): number {
  const timesToday = day.people.slice(0, day.arrived).filter(id => id === who).length
  const turn = day.seed * 2 + timesToday
  const all = LINES_OF[who].first.map((_, index) => index)
  // The notebook says what it means when the professor hums twice, so it has to be true.
  const lines = who === 'lund' ? all.filter(index => HUMS_TWICE.includes(index) === isKeen) : all
  return lines[turn % lines.length]!
}

/** Somebody new, who knows what they want and what they would pay for it. `place` is where they will stand. */
export function newCustomer(who: PersonId, day: Day, place: number, next: Next): Customer {
  const person = personById(who)
  const wants = unlessBothWantIt(whatTheyWant(day, next), day, day.here.filter((_, index) => index !== place))
  const usual = usualPrice(wants)
  const usualTop = usual * person.top
  const top = usualTop * (1 - CUSTOMERS.topMoves + next() * CUSTOMERS.topMoves * 2)
  const offer = Math.max(HAGGLE.leastOffer, tidy(top * person.startsAt))
  return {
    id: day.nextId,
    who,
    wants,
    usual,
    top,
    offer,
    firstOffer: offer,
    patience: person.patience + day.hall.patience,
    goesLeft: day.hall.wait,
    asked: [],
    opener: openerFor(who, day, top > usualTop),
  }
}
