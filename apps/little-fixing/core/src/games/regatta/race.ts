import type { Save } from '../../rules/types'
import type { Boat, Regatta, Sailor, SailSet } from './boats'
import { bigDayDice } from '../../rules/big-day'
import { wellSet } from './boats'
import numbers from './numbers.json'

/** One heat, from the push to the last boat in. When each gets there is settled before they start, and how it gets there is for watching. */

export interface Sailing {
  who: Sailor
  /** From the push to the line. */
  seconds: number
  /** How it ambles: twice as far ahead of itself as behind, or the other way about. None of it changes when it gets there. */
  wobble: { slow: number, quick: number, slowFrom: number, quickFrom: number }
}

export interface Heat {
  /** In the order they come in. */
  boats: Sailing[]
}

const TURN = 2 * Math.PI
/** Settings that come out dead level are not a thing the frame allows, so a hair is added for whoever is further down the list. */
const A_HAIR = 0.001

export function heatFor(save: Pick<Save, 'seed' | 'day'>, regatta: Regatta, heat: number, boat: Boat, sail: SailSet): Heat {
  const dice = bigDayDice(save, 'regatta', `heat-${heat}`)
  const { slowest, aPoint } = numbers.seconds
  const { least, slow, quick } = numbers.wobble
  const scores: { who: Sailor, score: number }[] = [
    { who: 'you', score: wellSet(regatta, regatta.winds[heat]!, boat, sail) },
    ...regatta.others.map(({ who, scores }) => ({ who, score: scores[heat]! })),
  ]
  const boats = scores.map(({ who, score }, index) => ({
    who,
    seconds: slowest - score * aPoint + index * A_HAIR,
    wobble: { slow: slow * (least + (1 - least) * dice.next()), quick: quick * dice.next(), slowFrom: TURN * dice.next(), quickFrom: TURN * dice.next() },
  }))
  return { boats: boats.sort((one, other) => one.seconds - other.seconds) }
}

/** How far down the course somebody is, from 0 to 1, and it is always forwards. Len’s is a tram, and it stops at the stops. */
export function alongAt({ who, seconds, wobble }: Sailing, now: number): number {
  const through = Math.max(0, Math.min(1, now / seconds))
  const sway = (by: number, from: number, times: number) => by * (Math.sin(TURN * times * through + from) - Math.sin(from))
  const { who: tram, times, by } = numbers.stops
  const stops = who === tram ? -by / (TURN * times) * Math.sin(TURN * times * through) : 0
  const ambles = who === tram ? 0 : sway(wobble.slow, wobble.slowFrom, 1) + sway(wobble.quick, wobble.quickFrom, 2)
  return through + stops + ambles
}

/** Who is where at a moment, the first of them first. Whoever is in is ahead of whoever is not. */
export function orderAt({ boats }: Heat, now: number): Sailor[] {
  const far = (boat: Sailing) => boat.seconds <= now ? 2 - boat.seconds / 100 : alongAt(boat, now)
  return boats.toSorted((one, other) => far(other) - far(one)).map(({ who }) => who)
}

/** When the last one is in, and there is nothing left to watch. */
export const lastIn = ({ boats }: Heat): number => boats.at(-1)!.seconds

export type MomentKind = 'off' | 'leads' | 'last' | 'near' | 'home'

/** Something for Olwen to shout down the megaphone. */
export interface Moment {
  from: number
  kind: MomentKind
  who: Sailor
}

/** What there is to say about it, in order. Nobody is ever talked about twice running if there is anybody else to talk about. */
export function momentsOf(heat: Heat): Moment[] {
  const first = heat.boats[0]!.seconds
  const { leads, last, near } = numbers.moments
  const told: Moment[] = [{ from: 0, kind: 'off', who: 'you' }]
  const tell = (from: number, kind: MomentKind, order: Sailor[]) => told.push({ from, kind, who: order.find(who => who !== told.at(-1)!.who || kind === 'home')! })
  tell(first * leads, 'leads', orderAt(heat, first * leads))
  tell(first * last, 'last', orderAt(heat, first * last).toReversed())
  tell(first * near, 'near', orderAt(heat, first * near))
  tell(first, 'home', heat.boats.map(({ who }) => who))
  return told
}
