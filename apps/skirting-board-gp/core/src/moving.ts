import type { Balance } from './balance'
import type { EconomyState } from './state'
import { batteryGap } from './battery'
import { hasPerk } from './perks'

/** Blueprints a lifetime of `laps` is worth: the nth takes `moving.laps` × n more than the one before. */
export function blueprintsFor(balance: Balance, laps: number): number {
  const steps = laps / balance.moving.laps
  let count = Math.floor((Math.sqrt(1 + 8 * steps) - 1) / 2)
  // The square root can land a hair either side of a whole number.
  while (lapsForBlueprint(balance, count + 1) <= laps)
    count++
  while (count > 0 && lapsForBlueprint(balance, count) > laps)
    count--
  return count
}

/** Laps in a lifetime needed for blueprint number `count`. */
export function lapsForBlueprint(balance: Balance, count: number): number {
  return balance.moving.laps * count * (count + 1) / 2
}

export interface MovingOffer {
  /** Blueprints this move would add. */
  earned: number
  /** What blueprints add to everything that pays, now and after, percent. */
  percentNow: number
  percentAfter: number
  /** Laps still to go for one more blueprint. */
  lapsToNext: number
}

/** What moving house would give now, or null until the player has won the right to. On tour the next house does it instead. */
export function movingOffer(state: EconomyState, balance: Balance): MovingOffer | null {
  if (state.tour.house > 0 || !hasPerk(state, balance, 'moving'))
    return null
  const total = blueprintsFor(balance, state.laps)
  return {
    earned: Math.max(0, total - state.blueprints),
    percentNow: state.blueprints * balance.moving.percent,
    percentAfter: Math.max(total, state.blueprints) * balance.moving.percent,
    lapsToNext: lapsForBlueprint(balance, total + 1) - state.laps,
  }
}

export type MoveResult = { ok: true, state: EconomyState } | { ok: false, reason: 'hidden' | 'nothing' | 'stale' }

/**
 * Moves house: coins, parts and all but one car go; the rooms, medals, looks and crew stay. Blueprints are worked out
 * from every lap ever run, so moving twice in a row gives nothing the second time. `earned` is what the player was shown.
 */
export function moveHouse(state: EconomyState, balance: Balance, earned: number): MoveResult {
  const offer = movingOffer(state, balance)
  if (!offer)
    return { ok: false, reason: 'hidden' }
  if (offer.earned === 0)
    return { ok: false, reason: 'nothing' }
  // More laps may have gone by while the player was reading: they never get less than they were shown.
  if (offer.earned < earned)
    return { ok: false, reason: 'stale' }
  return { ok: true, state: { ...startAgain(state, balance), moves: state.moves + 1 } }
}

/** A house with nothing in it yet: no coins or parts, one car, and every blueprint the laps so far are worth. */
export function startAgain(state: EconomyState, balance: Balance): EconomyState {
  const serial = state.battery.serial + 1
  return {
    ...state,
    coins: 0,
    gross: 0,
    phase: [0],
    level: { motor: 0, tap: 0, car: 0, sponsor: 0 },
    turbo: { charge: 0, leftMs: 0 },
    battery: { serial, at: state.elapsed + batteryGap(balance, state.seed, serial) },
    blueprints: Math.max(state.blueprints, blueprintsFor(balance, state.laps)),
  }
}
