import type { RumourId } from '../content/rumours'
import type { Queue } from './queue'
import { LAST_PLACE, placeAt } from '../content/places'
import { RUMOUR } from '../numbers'

/** How far it is to the next place, from 0 to 1. Each step is as big as the last one times over, not plus. */
export function wayThere(q: Queue): number {
  if (q.place >= LAST_PLACE)
    return 1
  const here = placeAt(q.place).people
  const next = placeAt(q.place + 1).people
  return Math.max(0, Math.min(1, Math.log(q.people / here) / Math.log(next / here)))
}

/** The rumour this place has, if it hasn't been spread. */
export function rumourHere(q: Queue): RumourId | null {
  const rumour = placeAt(q.place).rumour
  return rumour && !q.rumours.includes(rumour) ? rumour : null
}

/** How many times faster people would arrive if the rumour was spread now. */
export function worth(q: Queue): number {
  return RUMOUR.least + (RUMOUR.most - RUMOUR.least) * Math.min(1, wayThere(q) / RUMOUR.fullAt)
}

/** Spreads this place's rumour: back to where the place starts, and people arrive faster for good. */
export function spread(q: Queue): Queue {
  const rumour = rumourHere(q)
  if (!rumour)
    return q
  return { ...q, people: placeAt(q.place).people, arrivals: q.arrivals * worth(q), rumours: [...q.rumours, rumour] }
}
