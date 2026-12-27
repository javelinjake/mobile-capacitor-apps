import type { Slip } from '../rules/deliveries'
import type { Delivery, PlasticId, Save, Village } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { dayName } from '../rules/calendar'
import { canOrder, comesAt, costsByVan, hasCablePost, onTheStep, onTheWay, openParcel, placeOrder, plasticsByVan } from '../rules/deliveries'
import * as told from '../story/told'

/** Filament by van, as the player meets it: filling in a slip, the parcel on the step, and what the line at the bottom says. */

/** From when it is an evening that something comes, in minutes since midnight. */
const EVENING = 1020

/** "tomorrow", or "on Thursday" when the van has gone for today. Something that comes in the middle of a day can be "later today". */
export function whichMorning(today: number, day: number): string {
  return day === today ? 'later today' : day === today + 1 ? 'tomorrow' : `on ${dayName(day)}`
}

/** The same for a parcel, which can come of an evening: "this evening", or "tomorrow evening". */
export function whenItIs(today: number, { day, minute = 0 }: Pick<Delivery, 'day' | 'minute'>): string {
  if (minute < EVENING)
    return whichMorning(today, day)
  return day === today ? 'this evening' : day === today + 1 ? 'tomorrow evening' : `on ${dayName(day)} evening`
}

/** The slip is in, and paid for. */
export function orderPlaced(village: Village, save: Save, slip: Slip): Outcome {
  const after = placeOrder(village, save, slip)
  return after === save ? { save, says: [] } : { save: after, says: (hasCablePost(save) ? told.orderedByCable : told.ordered)(whenItIs(save.day, comesAt(village, save))) }
}

/** Everything in it goes on the rack at once, and the page shows it coming out a spool at a time. */
export function parcelOpened(village: Village, save: Save): Outcome {
  const [parcel] = onTheStep(save)
  return parcel ? { save: openParcel(village, save), says: [], then: { kind: 'parcel', parcel } } : { save, says: [] }
}

/** There is a parcel with your name on it at home. */
export const PARCEL_WAITING: Next = { words: 'There’s a parcel on your step', to: { room: 'garden', thing: 'parcel' } }

const has = (plastic?: PlasticId) => ({ spools }: Delivery) => plastic ? (spools[plastic] ?? 0) > 0 : Object.keys(spools).length > 0

/** Whether some of this is sitting on your step, or some of anything when it does not matter which. */
export const isOnTheStep = (save: Save, plastic?: PlasticId) => onTheStep(save).some(has(plastic))

/** Some that you have paid for and is still to come, in words. It is nothing to walk to, so whatever else there is to do comes first. */
export function onItsWay(save: Save, plastic?: PlasticId): Next | null {
  const next = onTheWay(save).find(has(plastic))
  return next ? { words: `More ${plastic ?? 'plastic'} comes ${whenItIs(save.day, next)}`, to: null } : null
}

/** Whether you could order three of this, or three of the cheapest, there and then. */
export function couldOrder(village: Village, save: Save, plastic?: PlasticId): boolean {
  const { spoolsGoIn, vanCosts } = village.rules.deliveries
  const prices = plasticsByVan(village, save).filter(({ id }) => !plastic || id === plastic).map(({ id }) => costsByVan(village, id))
  return canOrder(save) && save.cash >= Math.min(...prices) * spoolsGoIn + vanCosts
}
