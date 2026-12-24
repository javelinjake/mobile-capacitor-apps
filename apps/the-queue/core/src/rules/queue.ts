import type { RumourId } from '../content/rumours'
import type { UpgradeId } from '../content/upgrades'
import { LAST_PLACE, placeAt } from '../content/places'
import { FREE_UNTIL_PLACE, START } from '../numbers'

/** The whole game at one moment. The rules never change one: they hand back the next. */
export interface Queue {
  people: number
  money: number
  /** People a second. */
  arrivals: number
  takings: number
  bought: UpgradeId[]
  /** 0 is outside the door, 6 is all the way round. */
  place: number
  /** The rumours spread, in order. */
  rumours: RumourId[]
  /** Seconds played, with the app open. */
  played: number
  /** `played` on getting to each place, the first one included. */
  reached: number[]
  /** The moment time has been counted up to, in UTC milliseconds. */
  seen: number
  /** What the player told the clerk. */
  wanted?: string
}

/** What decides whether the queue may move to its next place. */
export interface Going {
  /** The rest of the game has been bought. */
  paid: boolean
  /** Something is open over the queue, such as the newspaper, so it waits on the doorstep. */
  held?: boolean
}

export function newQueue(now: number): Queue {
  return { ...START, bought: [], place: 0, rumours: [], played: 0, reached: [0], seen: now }
}

/** How many people the next place starts at. There is nowhere after the last. */
export function nextPlaceAt(q: Queue): number {
  return q.place >= LAST_PLACE ? Infinity : placeAt(q.place + 1).people
}

/** One person short of the next place. */
export function doorstep(q: Queue): number {
  return nextPlaceAt(q) - 1
}

export function isOnDoorstep(q: Queue): boolean {
  return q.place < LAST_PLACE && q.people >= doorstep(q)
}

export function mayMoveOn(q: Queue, { paid, held = false }: Going): boolean {
  return q.place < LAST_PLACE && !held && (paid || q.place + 1 < FREE_UNTIL_PLACE)
}

/** Stopped just short of the coast until it's paid for. */
export function isWaitingToBePaidFor(q: Queue, paid: boolean): boolean {
  return !paid && q.place === FREE_UNTIL_PLACE - 1 && isOnDoorstep(q)
}

/** Into the next place, once there are enough people for it. */
export function moveOn(q: Queue): Queue {
  let next = q
  while (next.people >= nextPlaceAt(next)) {
    const place = next.place + 1
    // The queue is as long as it can be when it has gone all the way round.
    const people = place === LAST_PLACE ? placeAt(place).people : next.people
    next = { ...next, place, people, reached: [...next.reached, next.played] }
  }
  return next
}
