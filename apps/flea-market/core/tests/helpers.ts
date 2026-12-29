import type { Customer, Day } from '../src/day/types'
import type { Held, Thing } from '../src/goods/things'
import { newDay } from '../src/day/new-day'
import { LINES } from '../src/goods/things'

/** Finds a thing by name, so a test can say “Teacup”. */
export function thing(name: string): Thing {
  const line = LINES.findIndex(({ items }) => items.includes(name))
  if (line < 0)
    throw new Error(`Nothing is called ${name}.`)
  return { line, step: LINES[line]!.items.indexOf(name) }
}

/** A stall with these things on it, in order. Null is an empty space. */
export const board = (...names: (string | null)[]): (Held | null)[] => names.map((name, id) => name === null ? null : { ...thing(name), id })

/** Somebody at the stall. Anything a test doesn’t mention is filled in with something dull. */
export function customer(given: Partial<Customer> = {}): Customer {
  return { id: 1, who: 'osei', wants: thing('Milk jug'), usual: 8, top: 10, offer: 6, firstOffer: 6, patience: 3, goesLeft: 12, asked: [], opener: 0, ...given }
}

/** An ordinary first day, with whatever a test needs to be different. */
export function day(given: Partial<Day> = {}): Day {
  return { ...newDay({ game: 1, number: 1, jobsDone: 0, board: [], isUnlocked: false }), ...given }
}

/** The milk jug that `customer` wants, on a stall with one other thing. */
export const jugOnTheStall = () => board('Milk jug', 'Candle')
