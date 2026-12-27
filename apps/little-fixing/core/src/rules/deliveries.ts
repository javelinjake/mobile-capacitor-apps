import type { Delivery, Finish, FinishId, PlasticId, Save, Village } from './types'
import { addSpool, plasticCalled } from './buying'
import { addFinish, finishCalled } from './finishes'
import { canGo } from './jobs'
import { hasStall } from './printing'
import { bank } from './takings'
import { villages } from './villages'

/**
 * Filament by van. You fill in one of Pat's slips in the notebook, pay for it there and then, and it is on your step in
 * the morning, where it waits for as long as you like: it never gets wet and nobody takes it. Once Great Wobbling stands
 * still it comes over by cable car, the same evening.
 */

/** The scene where Pat tells you about it. There is nothing to fill in until then. */
export const PATS_VAN = 'pats-van'

/** What you would like, spool by spool. */
export interface Slip {
  spools: Partial<Record<PlasticId, number>>
  finishes: Partial<Record<FinishId, number>>
}
export const BLANK_SLIP: Slip = { spools: {}, finishes: {} }

export function canOrder(save: Save): boolean {
  return save.seen.includes(PATS_VAN)
}

/** Everything the van brings. Nylon comes in at the harbour, so it joins once you can get there. */
export function plasticsByVan({ plastics }: Village, save: Save): Village['plastics'] {
  return plastics.filter(({ soldBy }) => soldBy === 'Pat' || canGo(save, 'harbour'))
}

/**
 * The finishes somebody sells. Beach is not one of them. There are none on the slip until you have a stall, or
 * something to print for no reason at all, because that is all they are for: nobody is sold a £24 spool with nowhere to use it.
 */
export function finishesByVan({ finishes }: Village, save: Save): (Finish & { costs: number })[] {
  return hasStall(save) || save.designs.length > 0 ? finishes.filter((finish): finish is Finish & { costs: number } => finish.costs !== undefined) : []
}

export const CABLE_POST = 'cable-post'
/** Minutes since midnight. */
const CABLE_COMES = villages.find(({ gives }) => gives.reward === CABLE_POST)!.gives.postComes!

export const hasCablePost = ({ rewards = [] }: Partial<Pick<Save, 'rewards'>>): boolean => rewards.includes(CABLE_POST)

type Ordering = Pick<Save, 'day' | 'minute'> & Partial<Pick<Save, 'rewards'>>

/** The day it would come if you ordered this minute. Pat’s post goes at five, and after that it is a day later. */
export function comesOn({ rules }: Village, save: Ordering): number {
  const isInTime = save.minute < rules.deliveries.vanGoes
  return save.day + (hasCablePost(save) ? 0 : 1) + (isInTime ? 0 : 1)
}

/** The same, with the time of day when it is not first thing. */
export function comesAt(village: Village, save: Ordering): Pick<Delivery, 'day' | 'minute'> {
  return { day: comesOn(village, save), ...(hasCablePost(save) ? { minute: CABLE_COMES } : {}) }
}

const total = (counts: Partial<Record<string, number>>) => Object.values(counts).reduce<number>((sum, count) => sum + (count ?? 0), 0)

export function spoolsOn({ spools, finishes }: Slip | Delivery): number {
  return total(spools) + total(finishes ?? {})
}

/** What a spool of a plastic costs by van, in whole pounds. A finish has the one price, because no counter sells them. */
export function costsByVan(village: Village, plastic: PlasticId): number {
  return Math.round(plasticCalled(village, plastic).costs * (100 - village.rules.deliveries.percentOff) / 100)
}

/** The bill, added up. */
export interface Bill {
  spools: number
  van: number
  altogether: number
  /** What it leaves you better off by than the same plastics over a counter, van and all. Less than nothing when it does not. */
  saves: number
}

const counts = <Id extends string>(record: Partial<Record<Id, number>>) => Object.entries(record) as [Id, number][]

export function billFor(village: Village, slip: Slip): Bill {
  const plastics = counts(slip.spools).reduce((sum, [id, count]) => sum + costsByVan(village, id) * count, 0)
  const overTheCounter = counts(slip.spools).reduce((sum, [id, count]) => sum + plasticCalled(village, id).costs * count, 0)
  const finishes = counts(slip.finishes).reduce((sum, [id, count]) => sum + (finishCalled(village, id).costs ?? 0) * count, 0)
  const van = village.rules.deliveries.vanCosts
  return { spools: plastics + finishes, van, altogether: plastics + finishes + van, saves: overTheCounter - plastics - van }
}

/** Why a slip cannot go in the van. */
export type WhyNotOrder = 'not-yet' | 'not-sold' | 'blank' | 'not-in-threes' | 'too-many' | 'money'

export function whyNotOrder(village: Village, save: Save, slip: Slip): WhyNotOrder | null {
  const { spoolsGoIn, mostSpools } = village.rules.deliveries
  const isSold = counts(slip.spools).every(([id, count]) => count === 0 || plasticsByVan(village, save).some(plastic => plastic.id === id))
    && counts(slip.finishes).every(([id, count]) => count === 0 || finishesByVan(village, save).some(finish => finish.id === id))
  const count = spoolsOn(slip)
  if (!canOrder(save))
    return 'not-yet'
  if (!isSold)
    return 'not-sold'
  if (count === 0)
    return 'blank'
  if (count > mostSpools)
    return 'too-many'
  if (count % spoolsGoIn !== 0)
    return 'not-in-threes'
  return save.cash < billFor(village, slip).altogether ? 'money' : null
}

/** What the ledger calls them. */
const BY_VAN = 'Spool by van'

/** The money goes now, and the spools come in the morning, or this evening. */
export function placeOrder(village: Village, save: Save, slip: Slip): Save {
  if (whyNotOrder(village, save, slip))
    return save
  const some = <Id extends string>(record: Partial<Record<Id, number>>) => Object.fromEntries(counts(record).filter(([, count]) => count > 0)) as Partial<Record<Id, number>>
  const finishes = some(slip.finishes)
  const delivery: Delivery = {
    id: nextId(save),
    ...comesAt(village, save),
    spools: some(slip.spools),
    ...(total(finishes) > 0 ? { finishes } : {}),
  }
  return bank({ ...save, deliveries: [...save.deliveries, delivery] }, { what: 'bought', name: BY_VAN, count: spoolsOn(slip), money: -billFor(village, slip).altogether })
}

/** One more than any still to be opened, so no two on the step are ever the same. */
function nextId({ deliveries }: Save): string {
  return `van-${Math.max(0, ...deliveries.map(({ id }) => Number(id.replace('van-', '')) || 0)) + 1}`
}

const hasCome = ({ day, minute }: Save) => (delivery: Delivery) => delivery.day < day || (delivery.day === day && (delivery.minute ?? 0) <= minute)
const soonestFirst = (one: Delivery, two: Delivery) => one.day - two.day || (one.minute ?? 0) - (two.minute ?? 0)

/** The parcels on your step, the first to come first. */
export function onTheStep(save: Save): Delivery[] {
  return save.deliveries.filter(hasCome(save)).sort(soonestFirst)
}

/** The ones still to come, the next first. */
export function onTheWay(save: Save): Delivery[] {
  const isHere = hasCome(save)
  return save.deliveries.filter(delivery => !isHere(delivery)).sort(soonestFirst)
}

/** The one that has been there longest, onto the rack. */
export function openParcel(village: Village, save: Save): Save {
  const [parcel] = onTheStep(save)
  if (!parcel)
    return save
  const plain = counts(parcel.spools).reduce((after, [id, count]) => addSpool(after, id, count), save)
  const { printsInASpool } = village.rules.finishes
  const all = counts(parcel.finishes ?? {}).reduce((after, [id, count]) => addFinish(village, after, id, count * printsInASpool), plain)
  return { ...all, deliveries: save.deliveries.filter(delivery => delivery !== parcel) }
}
