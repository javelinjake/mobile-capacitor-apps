import type { Balance, UpgradeId } from './balance'
import type { EconomyState } from './state'
import { UPGRADE_IDS } from './balance'
import { fieldRate, lapValue } from './settle'

/** How many levels a purchase asks for. `max` buys every affordable level up to the cap. */
export type Quantity = 1 | 10 | 25 | 'max'
export const QUANTITIES: readonly Quantity[] = [1, 10, 25, 'max']

/** The price of buying `level` + 1 when at `level`: the base grown by the rate each level, rounded half up each time. */
export function upgradePrice(balance: Balance, id: UpgradeId, level: number): number {
  const { base, growthPercent } = balance.upgrades[id]
  let cost = base
  for (let step = 0; step < level; step++)
    cost = Math.floor((cost * growthPercent + 50) / 100)
  return cost
}

export function isUpgradeId(id: unknown): id is UpgradeId {
  return typeof id === 'string' && (UPGRADE_IDS as readonly string[]).includes(id)
}

export function isUnlocked(state: EconomyState, balance: Balance, id: UpgradeId): boolean {
  return state.run.laps >= balance.upgrades[id].unlockLaps
}

export function isCapped(state: EconomyState, balance: Balance, id: UpgradeId): boolean {
  return state.run.level[id] >= balance.upgrades[id].cap
}

export interface Quote {
  id: UpgradeId
  quantity: Quantity
  fromLevel: number
  /** Levels this purchase buys now: the affordable prefix of what was asked for. 0 when none is affordable. */
  count: number
  /** Credits it costs: the sum of each level's own price. */
  total: number
  /** The price of the level after this purchase, or null at the cap. */
  nextPrice: number | null
  locked: boolean
  capped: boolean
}

/** What buying `quantity` levels of `id` would do now. Nothing is charged. */
export function quote(state: EconomyState, balance: Balance, id: UpgradeId, quantity: Quantity): Quote {
  const { cap } = balance.upgrades[id]
  const fromLevel = state.run.level[id]
  const locked = !isUnlocked(state, balance, id)
  const limit = quantity === 'max' ? cap : Math.min(cap, fromLevel + quantity)
  let level = fromLevel
  let total = 0
  if (!locked) {
    while (level < limit) {
      const price = upgradePrice(balance, id, level)
      if (total + price > state.run.coins)
        break
      total += price
      level++
    }
  }
  return {
    id,
    quantity,
    fromLevel,
    count: level - fromLevel,
    total,
    nextPrice: level < cap ? upgradePrice(balance, id, level) : null,
    locked,
    capped: fromLevel >= cap,
  }
}

export type BuyRefusal = 'unknown' | 'locked' | 'capped' | 'insufficient' | 'stale'

export type BuyResult
  = | { ok: true, state: EconomyState, count: number, total: number }
    | { ok: false, reason: BuyRefusal, quote?: Quote }

export interface BuyCommand {
  id: UpgradeId
  quantity: Quantity
  /** The level and total the player was shown. When given and the quote has moved since, nothing is charged. */
  expect?: { fromLevel: number, total: number }
}

/**
 * Buys the affordable prefix of a purchase: charges each level's own price and raises the level, both in the one new
 * state. Settle first, so the time before the purchase is paid at the old rate.
 */
export function buy(state: EconomyState, balance: Balance, command: BuyCommand): BuyResult {
  if (!isUpgradeId(command.id) || !QUANTITIES.includes(command.quantity))
    return { ok: false, reason: 'unknown' }
  const shown = quote(state, balance, command.id, command.quantity)
  if (shown.locked)
    return { ok: false, reason: 'locked', quote: shown }
  if (shown.capped)
    return { ok: false, reason: 'capped', quote: shown }
  if (command.expect && (command.expect.fromLevel !== shown.fromLevel || command.expect.total !== shown.total))
    return { ok: false, reason: 'stale', quote: shown }
  if (shown.count === 0)
    return { ok: false, reason: 'insufficient', quote: shown }
  const run = {
    ...state.run,
    coins: state.run.coins - shown.total,
    level: { ...state.run.level, [command.id]: shown.fromLevel + shown.count },
  }
  return { ok: true, state: { ...state, run }, count: shown.count, total: shown.total }
}

/** Credits a millisecond at the current pace and pay: an estimate, since queued cars are counted as racing. */
export function creditsPerMs(state: EconomyState, balance: Balance): number {
  return lapValue(state, balance) * fieldRate(state, balance) / balance.lapWork
}

/** How much one more level of `id` adds to the credits a millisecond, at the current field. */
export function incomeGain(state: EconomyState, balance: Balance, id: UpgradeId): number {
  const after: EconomyState = { ...state, run: { ...state.run, level: { ...state.run.level, [id]: state.run.level[id] + 1 } } }
  return creditsPerMs(after, balance) - creditsPerMs(state, balance)
}

export type Recommendation
  = | { kind: 'buy', id: UpgradeId, price: number }
    | { kind: 'wait', id: UpgradeId, price: number, etaMs: number }
    | { kind: 'focus', target: 'next-room' | 'moving-day' }

/** Order for ties: motor, then track, then sponsor. */
const TIE_ORDER: readonly UpgradeId[] = ['motor', 'track', 'sponsor']

/**
 * The one purchase the main button offers. Motor I first; then Track I once it is open and affordable; then the
 * affordable upgrade that pays for itself soonest (price over the income it adds). With nothing affordable, the one
 * affordable soonest and how long until then. With every open upgrade at its cap, the next room or Moving Day.
 */
export function recommend(state: EconomyState, balance: Balance, canMove: boolean): Recommendation {
  const open = TIE_ORDER.filter(id => isUnlocked(state, balance, id) && !isCapped(state, balance, id))
  if (open.length === 0)
    return { kind: 'focus', target: canMove ? 'moving-day' : 'next-room' }

  const price = (id: UpgradeId) => upgradePrice(balance, id, state.run.level[id])
  const affordable = (id: UpgradeId) => price(id) <= state.run.coins

  if (open.includes('motor') && state.run.level.motor === 0)
    return affordable('motor') ? { kind: 'buy', id: 'motor', price: price('motor') } : wait(state, balance, 'motor', price('motor'))
  if (open.includes('track') && state.run.level.track === 0 && affordable('track'))
    return { kind: 'buy', id: 'track', price: price('track') }

  const buyable = open.filter(affordable)
  if (buyable.length > 0) {
    let best = buyable[0]!
    let bestPayback = Number.POSITIVE_INFINITY
    for (const id of buyable) {
      const gain = incomeGain(state, balance, id)
      const payback = gain > 0 ? price(id) / gain : Number.POSITIVE_INFINITY
      if (payback < bestPayback) {
        best = id
        bestPayback = payback
      }
    }
    return { kind: 'buy', id: best, price: price(best) }
  }

  let soonest = open[0]!
  let soonestMs = Number.POSITIVE_INFINITY
  for (const id of open) {
    const ms = waitMs(state, balance, price(id))
    if (ms < soonestMs) {
      soonest = id
      soonestMs = ms
    }
  }
  return wait(state, balance, soonest, price(soonest))
}

/** Milliseconds until `price` credits are in hand at the current pace (display only). Infinity with no income. */
export function waitMs(state: EconomyState, balance: Balance, price: number): number {
  const short = price - state.run.coins
  if (short <= 0)
    return 0
  const rate = creditsPerMs(state, balance)
  return rate > 0 ? Math.ceil(short / rate) : Number.POSITIVE_INFINITY
}

function wait(state: EconomyState, balance: Balance, id: UpgradeId, price: number): Recommendation {
  return { kind: 'wait', id, price, etaMs: waitMs(state, balance, price) }
}
