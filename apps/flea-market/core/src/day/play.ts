import type { Thing } from '../goods/things'
import type { Customer, Day, Happened, Move, Place, Played } from './types'
import { isSame, usualPrice } from '../goods/things'
import { HAGGLE, SCRAP, VAN } from '../numbers'
import { ask } from './ask'
import { anyLine } from './customers'
import { arrive } from './new-day'
import { tidy, toPence } from './prices'
import { put } from './put'
import { randomFrom } from './random'
import { PLACES } from './types'

export interface Comforts {
  /** People wait as long as you like. */
  nobodyLeaves?: boolean
}

const nothing = (day: Day): Played => ({ day, happened: { kind: 'nothing' } })

/** What comes out next. Just over half the time it is a line that somebody here is after. */
function nextOut(day: Day, next: () => number): Thing {
  const waiting = day.here.filter(customer => customer !== null)
  const line = waiting.length > 0 && next() < VAN.wantedLine
    ? waiting[Math.floor(next() * waiting.length)]!.wants.line
    : anyLine(day, next)
  const roll = next()
  const step = roll >= day.hall.better ? 0 : roll < VAN.twoStepsUp ? VAN.twoSteps : 1
  return { line, step }
}

/** Gets the next thing out, into the first empty space. Everybody waiting has one less go. */
function getOneOut(before: Day, { nobodyLeaves = false }: Comforts): Played {
  const at = before.board.indexOf(null)
  if (before.van < 1 || at < 0)
    return nothing(before)
  const random = randomFrom(before.seed, before.drawn)
  const out = { ...nextOut(before, random.next), id: before.nextId }
  let day: Day = {
    ...before,
    van: before.van - 1,
    moves: before.moves + 1,
    nextId: before.nextId + 1,
    board: before.board.map((held, index) => index === at ? out : held),
  }
  for (const place of nobodyLeaves ? [] : PLACES) {
    const customer = day.here[place]
    if (!customer)
      continue
    const goesLeft = customer.goesLeft - 1
    day = { ...day, here: day.here.map((there, index) => index === place ? { ...customer, goesLeft } : there) }
    if (goesLeft <= 0)
      day = arrive({ ...day, walked: day.walked + 1 }, place, random.next)
  }
  return { day: { ...day, drawn: random.drawn() }, happened: { kind: 'out', at } }
}

export const scrapPrice = (thing: Thing) => toPence(Math.max(SCRAP.least, usualPrice(thing) * SCRAP.share))

function giveToTheScrapMan(day: Day, at: number): Played {
  const held = day.board[at]
  if (!held)
    return nothing(day)
  const price = scrapPrice(held)
  return {
    day: { ...day, board: day.board.map((there, index) => index === at ? null : there), takings: toPence(day.takings + price) },
    happened: { kind: 'scrapped', price },
  }
}

/** The customer in a place, if what they want is in that space. */
export function whoWants(day: Day, at: number, place: Place): Customer | null {
  const held = day.board[at]
  const customer = day.here[place]
  return held && customer && isSame(held, customer.wants) ? customer : null
}

function sell(before: Day, at: number, place: Place, customer: Customer, price: number, isFirstOffer: boolean): Played {
  const { who, wants, usual, top } = customer
  const sale = { who, thing: { line: wants.line, step: wants.step }, price, usual, isFirstOffer }
  const random = randomFrom(before.seed, before.drawn)
  const sold: Day = {
    ...before,
    board: before.board.map((there, index) => index === at ? null : there),
    takings: toPence(before.takings + price),
    sold: [...before.sold, sale],
  }
  const day = arrive(sold, place, random.next)
  return {
    day: { ...day, drawn: random.drawn() },
    happened: { kind: 'sold', sale, wouldHave: Math.floor(top * 2) / 2, customer: customer.id, opener: customer.opener },
  }
}

/** Where the slider starts, stops and moves. It goes by what the thing usually goes for, never by their top. */
export function priceRange({ usual, offer }: Pick<Customer, 'usual' | 'offer'>): { least: number, most: number } {
  return { least: offer, most: Math.max(offer, tidy(usual * HAGGLE.sliderEnd)) }
}

/** A price the panel could have asked for. The server is sent these by phones, so they are checked. */
function canAskFor(price: number, customer: Customer): boolean {
  return Number.isInteger(price * 2) && price >= HAGGLE.leastOffer && price <= priceRange(customer).most
}

function askFor(before: Day, at: number, place: Place, price: number): Played {
  const customer = whoWants(before, at, place)
  if (!customer || !canAskFor(price, customer))
    return nothing(before)
  const { answer, customer: after } = ask(customer, price)
  if (answer === 'sold')
    return sell(before, at, place, customer, price, false)
  if (answer !== 'gone')
    return { day: { ...before, here: before.here.map((there, index) => index === place ? after : there) }, happened: { kind: answer, offer: after.offer } }
  // They go, and the thing stays on the stall.
  const random = randomFrom(before.seed, before.drawn)
  const day = arrive({ ...before, walked: before.walked + 1 }, place, random.next)
  const { who, wants, id, opener } = customer
  return { day: { ...day, drawn: random.drawn() }, happened: { kind: 'gone', who, thing: wants, customer: id, opener } }
}

function takeTheirOffer(day: Day, at: number, place: Place): Played {
  const customer = whoWants(day, at, place)
  return customer ? sell(day, at, place, customer, customer.offer, customer.asked.length === 0) : nothing(day)
}

/** The day after one tap, and what came of it. A tap that can’t be done gives back the same day. */
export function play(day: Day, move: Move, comforts: Comforts = {}): Played {
  switch (move.kind) {
    case 'van':
      return getOneOut(day, comforts)
    case 'scrap':
      return giveToTheScrapMan(day, move.at)
    case 'ask':
      return askFor(day, move.at, move.place, move.price)
    case 'take':
      return takeTheirOffer(day, move.at, move.place)
    case 'put': {
      const after = put(day.board, move.from, move.to, day.nextId)
      if (after.kind === 'nothing')
        return nothing(day)
      const made = after.kind === 'made'
      const happened: Happened = made ? { kind: 'made', at: move.to, thing: after.board[move.to]! } : { kind: 'moved' }
      return { day: { ...day, board: after.board, nextId: day.nextId + (made ? 1 : 0) }, happened }
    }
  }
}
