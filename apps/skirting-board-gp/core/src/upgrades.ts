import type { Balance, TrackStep, UpgradeId } from './balance'
import type { EconomyState } from './state'
import { UPGRADE_IDS } from './balance'
import { hasPerk } from './perks'
import { creditsPerMs } from './settle'
import { currentTrack, entryPhase } from './state'
import { counted } from './tour/state'

const priceLists = new WeakMap<Balance, Record<UpgradeId, number[]>>()

/** The price of the next level when at `level`: the base grown by the rate each level, rounded half up each time. */
export function upgradePrice(balance: Balance, id: UpgradeId, level: number): number {
  let lists = priceLists.get(balance)
  if (!lists)
    priceLists.set(balance, lists = { motor: [], tap: [], car: [], sponsor: [] })
  const { base, growthPercent } = balance.upgrades[id]
  const prices = lists[id]
  // Worked out as far as it has been asked for, then looked up: the screen asks many times a second.
  while (prices.length <= level)
    prices.push(prices.length === 0 ? base : Math.floor((prices.at(-1)! * growthPercent + 50) / 100))
  return prices[level]!
}

/** The most levels `id` can reach now. Cars are limited by the circuit they race on. */
export function upgradeCap(state: Pick<EconomyState, 'track'>, balance: Balance, id: UpgradeId): number {
  const { cap } = balance.upgrades[id]
  return id === 'car' ? Math.min(cap, currentTrack(state, balance).cars - 1) : cap
}

/** Whether the player has got far enough to be shown `id`. Once bought it always is. */
export function isShown(state: EconomyState, balance: Balance, id: UpgradeId): boolean {
  return state.level[id] > 0 || state.gross >= balance.upgrades[id].shownAt
}

export interface Offer {
  id: UpgradeId
  level: number
  /** Null when it cannot go any higher for now. */
  price: number | null
  affordable: boolean
}

/** The upgrades to show, in order: only the ones the player has reached. */
export function offers(state: EconomyState, balance: Balance): Offer[] {
  return UPGRADE_IDS.filter(id => isShown(state, balance, id)).map((id) => {
    const level = state.level[id]
    const price = level >= upgradeCap(state, balance, id) ? null : upgradePrice(balance, id, level)
    return { id, level, price, affordable: price !== null && price <= state.coins }
  })
}

export type BuyRefusal = 'hidden' | 'capped' | 'insufficient' | 'stale'
export type BuyResult = { ok: true, state: EconomyState, price: number } | { ok: false, reason: BuyRefusal }

/**
 * Buys one level of `id`. `fromLevel` is the level the player was shown: when it has moved on, nothing is charged.
 * A car joins the race at once, in the widest gap in its lane.
 */
export function buy(state: EconomyState, balance: Balance, id: UpgradeId, fromLevel: number): BuyResult {
  if (!isShown(state, balance, id))
    return { ok: false, reason: 'hidden' }
  const level = state.level[id]
  if (level !== fromLevel)
    return { ok: false, reason: 'stale' }
  if (level >= upgradeCap(state, balance, id))
    return { ok: false, reason: 'capped' }
  const price = upgradePrice(balance, id, level)
  if (price > state.coins)
    return { ok: false, reason: 'insufficient' }
  return {
    ok: true,
    price,
    state: {
      ...counted(state, 'bought'),
      coins: state.coins - price,
      level: { ...state.level, [id]: level + 1 },
      phase: id === 'car' ? [...state.phase, entryPhase(state.phase, balance.lapWork)] : state.phase,
    },
  }
}

/**
 * The next circuit to build, or null when there are none left or the player has not got far enough to see it: a new room
 * waits for a medal in the race it needs.
 */
export function nextTrack(state: EconomyState, balance: Balance): TrackStep | null {
  if (state.track === 0 && state.gross < balance.tracksShownAt)
    return null
  const next = balance.tracks[state.track + 1]
  if (!next)
    return null
  return next.needs === null || state.medals[next.needs] !== undefined ? next : null
}

/**
 * The crew buy the cheapest part on offer, when they are allowed to and it costs no more than their share of what is in
 * hand. The app calls it now and then while it is open. Returns the same state when nothing was bought.
 */
export function crewBuy(state: EconomyState, balance: Balance): EconomyState {
  if (state.crewShare === 0 || !hasPerk(state, balance, 'crew-buy'))
    return state
  const limit = state.coins * state.crewShare / 100
  const cheapest = offers(state, balance)
    .filter(offer => offer.price !== null && offer.price <= limit)
    .sort((a, b) => a.price! - b.price!)[0]
  if (!cheapest)
    return state
  const bought = buy(state, balance, cheapest.id, cheapest.level)
  return bought.ok ? bought.state : state
}

/** Builds circuit `id`, the one the player was shown. The cars carry on from where they are in their laps. */
export function buildTrack(state: EconomyState, balance: Balance, id: string): BuyResult {
  const next = nextTrack(state, balance)
  if (!next)
    return { ok: false, reason: 'hidden' }
  if (next.id !== id)
    return { ok: false, reason: 'stale' }
  if (next.price > state.coins)
    return { ok: false, reason: 'insufficient' }
  return { ok: true, price: next.price, state: { ...state, coins: state.coins - next.price, track: state.track + 1 } }
}

/** Milliseconds until `price` coins are in hand from the cars alone (display only). Infinity with no income. */
export function waitMs(state: EconomyState, balance: Balance, price: number): number {
  const short = price - state.coins
  if (short <= 0)
    return 0
  return Math.ceil(short / creditsPerMs(state, balance))
}
