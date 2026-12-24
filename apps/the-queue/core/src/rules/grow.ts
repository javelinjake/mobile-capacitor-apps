import type { Going, Queue } from './queue'
import { LAST_PLACE } from '../content/places'
import { AWAY, PEOPLE_POWER, TAP } from '../numbers'
import { doorstep, isOnDoorstep, mayMoveOn, moveOn, nextPlaceAt } from './queue'

/** People join, and the ones already here spend money. `speed` is 1 on screen and `AWAY.speed` away. */
export function grow(q: Queue, seconds: number, speed = 1): Queue {
  const people = q.people + q.arrivals * speed * seconds
  const middle = (q.people + people) / 2
  return { ...q, people, money: q.money + middle ** PEOPLE_POWER * q.takings * speed * seconds }
}

/** Moves on to the next place if it may, and otherwise waits on the doorstep. */
function settle(q: Queue, going: Going): Queue {
  if (mayMoveOn(q, going))
    return moveOn(q)
  return q.people > doorstep(q) ? { ...q, people: doorstep(q) } : q
}

/** Time going by with the app open. All the way round, everything has stopped. */
export function play(q: Queue, seconds: number, going: Going): Queue {
  if (q.place >= LAST_PLACE || seconds <= 0)
    return q
  return settle({ ...grow(q, seconds), played: q.played + seconds }, going)
}

/** How many people one tap brings. */
export function tapWorth(q: Queue): number {
  return Math.max(TAP.atLeast, q.arrivals * TAP.secondsOfArrivals)
}

/** "Won't be long now". One tap a second counts: any sooner and nothing happens. */
export function tap(q: Queue, secondsSinceLastTap: number, going: Going): Queue {
  if (q.place >= LAST_PLACE || secondsSinceLastTap < TAP.everySeconds)
    return q
  return settle({ ...q, people: q.people + tapWorth(q) }, going)
}

/** Time gone by with the app closed: slower, for eight hours at most, and never into a new place. */
export function comeBack(q: Queue, seconds: number): Queue {
  if (q.place >= LAST_PLACE)
    return q
  let left = Math.min(seconds, AWAY.mostSteps * AWAY.stepSeconds)
  let now = q
  while (left > 0) {
    const step = Math.min(left, AWAY.stepSeconds)
    now = settle(grow(now, step, AWAY.speed), { paid: true, held: true })
    left -= step
  }
  return now
}

/** "Wave them on": off the doorstep and into the next place. */
export function waveOn(q: Queue, going: Going): Queue {
  return isOnDoorstep(q) && mayMoveOn(q, going) ? moveOn({ ...q, people: Math.max(q.people, nextPlaceAt(q)) }) : q
}
