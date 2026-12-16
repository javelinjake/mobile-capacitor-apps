import type { Balance, UpgradeId } from './balance'
import type { EconomyState } from './state'
import { rollBatteries } from './battery'
import { currentTrack } from './state'

/** Work a car adds each millisecond, without turbo: its class times the fleet's pace points. */
export function carRate(state: Pick<EconomyState, 'level'>, balance: Balance, slot: number): number {
  const { pace } = balance
  return (slot % 2 === 0 ? pace.sprinter : pace.cruiser) * (pace.basePoints + pace.motorPoints * state.level.motor)
}

/** What `id`'s own effect is multiplied by: doubled at each milestone level reached. */
export function milestoneFactor(balance: Balance, id: UpgradeId, level: number): number {
  if (!balance.milestones.upgrades.includes(id))
    return 1
  return 2 ** balance.milestones.levels.filter(each => level >= each).length
}

/** The next level of `id` that doubles its effect, or null when it has none left. */
export function nextMilestone(balance: Balance, id: UpgradeId, level: number): number | null {
  if (!balance.milestones.upgrades.includes(id))
    return null
  return balance.milestones.levels.find(each => each > level && each <= balance.upgrades[id].cap) ?? null
}

/** Coins one car's lap pays now. */
export function lapValue(state: Pick<EconomyState, 'level' | 'track'>, balance: Balance): number {
  const { sponsor } = state.level
  return (balance.pay.lap + balance.pay.lapPerSponsor * sponsor) * milestoneFactor(balance, 'sponsor', sponsor) * currentTrack(state, balance).pay
}

/** Coins an ordinary tap pays now. */
export function tapValue(state: Pick<EconomyState, 'level' | 'track'>, balance: Balance): number {
  const { tap } = state.level
  return (balance.pay.tap + balance.pay.tapPerLevel * tap) * milestoneFactor(balance, 'tap', tap) * currentTrack(state, balance).pay
}

/** Coins a millisecond the team brings in by itself: the cars' laps without turbo, and the crew's taps. */
export function creditsPerMs(state: EconomyState, balance: Balance): number {
  let rate = 0
  for (let slot = 0; slot < state.phase.length; slot++)
    rate += carRate(state, balance, slot)
  return lapValue(state, balance) * rate / balance.lapWork + currentTrack(state, balance).crewTaps * tapValue(state, balance) / 1000
}

export function earn(state: EconomyState, credits: number): EconomyState {
  return { ...state, coins: state.coins + credits, gross: state.gross + credits }
}

export interface Settlement {
  state: EconomyState
  laps: number
  credits: number
}

/**
 * Runs the race for `ms` whole milliseconds. Laps are counted with division, never one at a time, in at most two
 * stretches: what is left of a turbo, then the rest. Splitting an interval anywhere gives the same result as settling it
 * whole. Zero or negative time returns the same state object.
 */
export function settle(state: EconomyState, balance: Balance, ms: number): Settlement {
  if (!Number.isSafeInteger(ms))
    throw new RangeError('Expected whole milliseconds')
  if (ms <= 0)
    return { state, laps: 0, credits: 0 }
  const boosted = Math.min(ms, state.turbo.leftMs)
  const work = ms + boosted * (balance.turbo.speed - 1)
  let laps = 0
  const phase = state.phase.map((value, slot) => {
    const total = value + work * carRate(state, balance, slot)
    laps += Math.floor(total / balance.lapWork)
    return total % balance.lapWork
  })
  // Whole crew taps between the two moments on the game's own clock, so splitting the time loses none.
  const { crewTaps } = currentTrack(state, balance)
  const crewed = Math.floor((state.elapsed + ms) * crewTaps / 1000) - Math.floor(state.elapsed * crewTaps / 1000)
  const credits = laps * lapValue(state, balance) + crewed * tapValue(state, balance)
  const raced: EconomyState = {
    ...earn(state, credits),
    phase,
    laps: state.laps + laps,
    elapsed: state.elapsed + ms,
    turbo: boosted > 0 ? { ...state.turbo, leftMs: state.turbo.leftMs - boosted } : state.turbo,
  }
  return { state: rollBatteries(raced, balance), laps, credits }
}
