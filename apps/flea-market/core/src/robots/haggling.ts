import type { Customer } from '../day/types'
import { priceRange } from '../day/play'
import { tidy } from '../day/prices'
import { personById } from '../people/people'

export type RobotId = 'knows' | 'learned' | 'fifth' | 'double' | 'first' | 'halfway'

/** What to ask for next. Null is to take what they are offering. */
export type AsksFor = (customer: Customer) => number | null

export interface Robot { id: RobotId, name: string, asksFor: AsksFor }

const FIFTH_OVER = 1.2
const DOUBLE = 2
/** How much less two of them ask for when they are turned down. */
const A_TENTH = 0.1

const usualTop = ({ who, usual }: Customer) => usual * personById(who).top

/** Asks for each price in turn, then takes what is offered. */
function askInTurn(...prices: ((customer: Customer) => number)[]): AsksFor {
  return (customer) => {
    const next = prices[customer.asked.length]
    const price = next && tidy(next(customer))
    return price && price > customer.offer ? price : null
  }
}

/** Five ways to haggle, from the spec, and one more. Everything else about them is the same. */
export const ROBOTS: readonly Robot[] = [
  { id: 'knows', name: 'Knows exactly', asksFor: customer => Math.min(priceRange(customer).most, Math.floor(customer.top * 2) / 2) },
  { id: 'learned', name: 'Has learned each person', asksFor: askInTurn(usualTop, customer => usualTop(customer) * (1 - A_TENTH)) },
  { id: 'fifth', name: 'Always asks a fifth over', asksFor: askInTurn(({ usual }) => usual * FIFTH_OVER) },
  { id: 'double', name: 'Always starts at double', asksFor: ({ usual, offer, asked }) => {
    const price = tidy(usual * (DOUBLE - asked.length * A_TENTH))
    return price > offer ? price : null
  } },
  { id: 'first', name: 'Takes the first offer', asksFor: () => null },
  // Not in the spec, and it does better than it should. See “Pushing people away” in docs/products/flea-market/changes.
  { id: 'halfway', name: 'Double, then halfway', asksFor: ({ usual, offer, asked }) => {
    const last = asked.at(-1)
    const price = tidy(last === undefined ? usual * DOUBLE : (last + offer) / 2)
    return price > offer ? price : null
  } },
]
