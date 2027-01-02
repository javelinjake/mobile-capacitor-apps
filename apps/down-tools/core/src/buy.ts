import type { Balance } from './config'
import type { CrewId, GearId, KitId, PerkId } from './ids'
import type { DigState } from './state'
import { CREW_IDS, KIT_IDS } from './ids'

export type BuyRefusal = 'poor' | 'changed' | 'full'
export type BuyResult = { ok: true, state: DigState } | { ok: false, reason: BuyRefusal }

/** How many levels a press of a button buys: a number of them, or as many as there is money for. */
export type Amount = 1 | 10 | 'max'

interface Ladder { price: number, dearer: number, cap: number, level: number }

/** What `count` more levels cost together. */
function priceOf({ price, dearer, level }: Ladder, count: number): number {
  return price * dearer ** level * (dearer ** count - 1) / (dearer - 1)
}

/** The most levels `money` buys. */
function affordable(ladder: Ladder, money: number): number {
  const { price, dearer, level, cap } = ladder
  let count = Math.min(cap - level, Math.floor(Math.log(money * (dearer - 1) / (price * dearer ** level) + 1) / Math.log(dearer)))
  // The logarithm can be a hair out either way at the edge.
  while (count > 0 && priceOf(ladder, count) > money)
    count--
  while (count < cap - level && priceOf(ladder, count + 1) <= money)
    count++
  return Math.max(0, count)
}

export interface Offer {
  /** The level it is at, which the buyer hands back: if it has moved on, nothing is bought. */
  level: number
  /** How many levels this press buys. At least one, unless it is as good as it gets. */
  count: number
  price: number
  canBuy: boolean
  full: boolean
}

function offer(ladder: Ladder, money: number, amount: Amount): Offer {
  const { level, cap } = ladder
  const count = Math.min(cap - level, amount === 'max' ? Math.max(1, affordable(ladder, money)) : amount)
  const price = priceOf(ladder, count)
  return { level, count, price, canBuy: count > 0 && price <= money, full: level >= cap }
}

export function gearOffer(state: DigState, balance: Balance, id: GearId, amount: Amount = 1): Offer {
  const { price, dearer } = balance[id]
  return offer({ price, dearer, cap: id === 'tool' ? Number.POSITIVE_INFINITY : balance[id].cap, level: state.gear[id] }, state.money, amount)
}

export function crewOffer(state: DigState, balance: Balance, id: CrewId, amount: Amount = 1): Offer {
  const cheaper = balance.perks.mates.step ** state.perks.mates
  return offer({ price: balance.crew[id].price * cheaper, dearer: balance.crewDearer, cap: Number.POSITIVE_INFINITY, level: state.crew[id] }, state.money, amount)
}

export function perkOffer(state: DigState, balance: Balance, id: PerkId): Offer {
  const { price, dearer, cap } = balance.perks[id]
  const level = state.perks[id]
  const cost = Math.round(price * dearer ** level)
  return { level, count: 1, price: cost, canBuy: level < cap && cost <= state.knowHow, full: level >= cap }
}

/** The crew to show: everybody hired, and the next one along. */
export function crewShown(state: DigState): CrewId[] {
  const next = CREW_IDS.findIndex(id => state.crew[id] === 0)
  return next < 0 ? [...CREW_IDS] : CREW_IDS.slice(0, next + 1)
}

/** Kit in the shop: what has been earned a look at and not bought yet, cheapest first. */
export function kitShown(state: DigState, balance: Balance): KitId[] {
  return KIT_IDS
    .filter((id) => {
      const { needs } = balance.kit[id]
      return !state.kit.includes(id) && ('crew' in needs ? state.crew[needs.crew] > 0 : state.course >= needs.course)
    })
    .sort((a, b) => balance.kit[a].price - balance.kit[b].price)
}

export function buyGear(state: DigState, balance: Balance, id: GearId, fromLevel: number, amount: Amount = 1): BuyResult {
  const { level, count, price, canBuy, full } = gearOffer(state, balance, id, amount)
  if (level !== fromLevel)
    return { ok: false, reason: 'changed' }
  if (full)
    return { ok: false, reason: 'full' }
  if (!canBuy)
    return { ok: false, reason: 'poor' }
  return { ok: true, state: { ...state, money: state.money - price, gear: { ...state.gear, [id]: level + count } } }
}

export function hire(state: DigState, balance: Balance, id: CrewId, fromLevel: number, amount: Amount = 1): BuyResult {
  const { level, count, price, canBuy } = crewOffer(state, balance, id, amount)
  if (level !== fromLevel || !crewShown(state).includes(id))
    return { ok: false, reason: 'changed' }
  if (!canBuy)
    return { ok: false, reason: 'poor' }
  return { ok: true, state: { ...state, money: state.money - price, crew: { ...state.crew, [id]: level + count } } }
}

export function buyKit(state: DigState, balance: Balance, id: KitId): BuyResult {
  if (!kitShown(state, balance).includes(id))
    return { ok: false, reason: 'changed' }
  const { price } = balance.kit[id]
  if (price > state.money)
    return { ok: false, reason: 'poor' }
  return { ok: true, state: { ...state, money: state.money - price, kit: [...state.kit, id] } }
}

export function learn(state: DigState, balance: Balance, id: PerkId, fromLevel: number): BuyResult {
  const { level, price, canBuy, full } = perkOffer(state, balance, id)
  if (level !== fromLevel)
    return { ok: false, reason: 'changed' }
  if (full)
    return { ok: false, reason: 'full' }
  if (!canBuy)
    return { ok: false, reason: 'poor' }
  return { ok: true, state: { ...state, knowHow: state.knowHow - price, perks: { ...state.perks, [id]: level + 1 } } }
}
