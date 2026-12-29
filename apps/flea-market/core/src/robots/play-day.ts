import type { Day, Place } from '../day/types'
import type { AsksFor } from './haggling'
import { play, whoWants } from '../day/play'
import { PLACES } from '../day/types'
import { canPair, usualPrice } from '../goods/things'

/** Somebody who can be served now, and with what. */
function findCustomer(day: Day): { at: number, place: Place } | null {
  for (const place of PLACES) {
    const at = day.board.findIndex((_, index) => whoWants(day, index, place) !== null)
    if (at >= 0)
      return { at, place }
  }
  return null
}

function findPair({ board }: Day): { from: number, to: number } | null {
  for (const [from, held] of board.entries()) {
    const to = held ? board.findIndex((other, index) => index > from && other !== null && canPair(held, other)) : -1
    if (to >= 0)
      return { from, to }
  }
  return null
}

function findCheapest({ board }: Day): number {
  return board.reduce((cheapest, held, index) => {
    const best = board[cheapest]
    return held && (!best || usualPrice(held) < usualPrice(best)) ? index : cheapest
  }, 0)
}

function haggle(day: Day, { at, place }: { at: number, place: Place }, asksFor: AsksFor): Day {
  const customer = whoWants(day, at, place)!
  const price = asksFor(customer)
  const { day: after, happened } = play(day, price === null ? { kind: 'take', at, place } : { kind: 'ask', at, place, price })
  if (happened.kind === 'nothing')
    throw new Error(`A robot asked £${price}, which the slider can’t.`)
  return after
}

/** A whole day, played the same way each time: serve anybody, then make anything, then get the next thing out. */
export function playDay(morning: Day, asksFor: AsksFor): Day {
  let day = morning
  for (;;) {
    const customer = findCustomer(day)
    if (customer) {
      day = haggle(day, customer, asksFor)
      continue
    }
    const pair = findPair(day)
    if (pair) {
      day = play(day, { kind: 'put', ...pair }).day
      continue
    }
    if (day.van < 1)
      return day
    day = play(day, day.board.includes(null) ? { kind: 'van' } : { kind: 'scrap', at: findCheapest(day) }).day
  }
}
