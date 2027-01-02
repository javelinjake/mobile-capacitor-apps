import type { Balance } from './config'
import type { Site } from './depth'
import type { DigState } from './state'
import { MOST } from './config'
import { daveAt } from './dave'
import { courseAt, coursesThrough, payOf, workOf } from './depth'
import { findIn } from './finds'
import { PLACES } from './places'
import { awayRules, gearAt, hurryRules, hurrySpeed, payBonus, siteOf, steadyPower } from './power'

/** Something that happened while digging, in the order it did. `course` is the one that had just been finished. */
export type DigEvent
  = | { kind: 'find', course: number, find: string, money: number, first: boolean }
    | { kind: 'place', course: number, place: string, money: number, first: boolean }
    | { kind: 'dave', course: number, money: number }
    | { kind: 'through', course: number }

export interface DigResult {
  state: DigState
  /** What the digging brought in, finds and prizes included. */
  earned: number
  events: DigEvent[]
}

/** Where the floor of each place is, by course, at one site. */
function placesAt(balance: Balance, site: Site) {
  return PLACES.filter(place => place.site === site.id).map(place => ({ id: place.id, course: courseAt(balance, place.metres) }))
}

/** The course the hole started from: Dave starts from there too. */
export function startCourse(state: DigState, balance: Balance): number {
  return state.perks.start * balance.perks.start.step
}

/** What you can sell one unit of digging for, in the course being dug. */
export function priceNow(state: DigState, balance: Balance): number {
  const site = siteOf(state)
  return payOf(balance, site, state.course) / workOf(balance, site, state.course) * payBonus(state, balance)
}

/**
 * Does `work` of digging: wears the ground away course by course, sells it, and turns up whatever was in it. Digging
 * stops at the other side. The same work in two goes does the same as in one.
 */
export function dig(before: DigState, balance: Balance, work: number): DigResult {
  const site = siteOf(before)
  const last = coursesThrough(balance, site)
  const places = placesAt(balance, site)
  const from = startCourse(before, balance)
  const events: DigEvent[] = []
  let { course, worn, dave, shelf, places: seen, daves } = before
  let left = Math.min(work, MOST)
  let earned = 0
  // Only changes when something new goes on the shelf.
  let bonus = payBonus(before, balance)

  while (left > 0 && course < last) {
    const whole = workOf(balance, site, course)
    const need = whole - worn
    const pay = payOf(balance, site, course)
    if (left < need) {
      worn += left
      earned += left / whole * pay * bonus
      break
    }
    left -= need
    earned += need / whole * pay * bonus
    const finished = course
    course++
    worn = 0

    const find = findIn(balance, before.seed, before.holes, finished)
    if (find) {
      const count = shelf[find.id] ?? 0
      const money = pay * bonus * balance.finds.worth * find.worth * (1 + before.perks.eye * balance.perks.eye.step)
      shelf = { ...shelf, [find.id]: count + 1 }
      bonus = payBonus({ ...before, shelf }, balance)
      earned += money
      events.push({ kind: 'find', course: finished, find: find.id, money, first: count === 0 })
    }
    const place = places.find(each => each.course === course)
    if (place) {
      const first = !seen.includes(place.id)
      const money = pay * bonus * balance.places.worth
      earned += money
      if (first)
        seen = [...seen, place.id]
      events.push({ kind: 'place', course: finished, place: place.id, money, first })
    }
    if (course > daveAt(balance, dave, from)) {
      const money = pay * bonus * balance.dave.worth
      earned += money
      dave++
      daves++
      events.push({ kind: 'dave', course: finished, money })
    }
    if (course === last)
      events.push({ kind: 'through', course: finished })
  }

  if (course === before.course && worn === before.worn)
    return { state: before, earned: 0, events }
  return {
    state: {
      ...before,
      course,
      worn,
      dave,
      daves,
      shelf,
      places: seen,
      money: Math.min(MOST, before.money + earned),
      earned: Math.min(MOST, before.earned + earned),
      deepest: Math.max(before.deepest, course),
    },
    earned,
    events,
  }
}

/** Lets `ms` go by. Everybody digs, faster while the hurry bar has something in it, and the bar drains. */
export function settle(before: DigState, balance: Balance, ms: number, mode: 'here' | 'away' = 'here'): DigResult {
  let state = before
  let earned = 0
  const events: DigEvent[] = []
  let left = ms
  const last = coursesThrough(balance, siteOf(before))
  const pace = mode === 'away' ? awayRules(before, balance).rate : 1

  while (left > 0 && (state.course < last || state.hurry > 0)) {
    // The bar changes gear on the way down: everything up to the next change goes at one speed.
    const { drain } = hurryRules(state, balance)
    const gear = gearAt(balance, state.hurry)
    const floor = balance.hurry.gears[gear]!.from
    const toNext = state.hurry > floor ? (state.hurry - floor) / drain * 1000 : state.hurry > 0 ? 1e-6 : Number.POSITIVE_INFINITY
    const step = Math.min(left, toNext)
    const result = dig(state, balance, steadyPower(state, balance) * hurrySpeed(state, balance) * pace * step / 1000)
    const hurry = step === toNext ? Math.max(0, floor - 1e-9) : Math.max(0, state.hurry - drain * step / 1000)
    state = { ...result.state, hurry }
    earned += result.earned
    events.push(...result.events)
    left -= step
  }
  return { state: { ...state, elapsed: before.elapsed + ms }, earned, events }
}
