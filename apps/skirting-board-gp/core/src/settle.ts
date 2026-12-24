import type { Balance, UpgradeId } from './balance'
import type { EconomyState } from './state'
import { rollBatteries } from './battery'
import { payPercent, rulesFor } from './perks'
import { currentTrack } from './state'
import { nextJobMs, rollJobs } from './tour/jobs'

/** Coins stop here: the largest round number below what a whole number can hold exactly. */
export const MAX_COINS = 9_000_000_000_000_000

/** What a lap or a tap needs to know to be paid. */
type Paying = Pick<EconomyState, 'level' | 'track' | 'medals' | 'blueprints'>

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
export function lapValue(state: Paying, balance: Balance): number {
  const { sponsor } = state.level
  const plain = (balance.pay.lap + balance.pay.lapPerSponsor * sponsor) * milestoneFactor(balance, 'sponsor', sponsor) * currentTrack(state, balance).pay
  return Math.floor(plain * payPercent(state, balance) / 100 * rulesFor(state, balance).lapPercent / 100)
}

/** Coins an ordinary tap pays now. */
export function tapValue(state: Paying, balance: Balance): number {
  const { tap } = state.level
  const plain = (balance.pay.tap + balance.pay.tapPerLevel * tap) * milestoneFactor(balance, 'tap', tap) * currentTrack(state, balance).pay
  return Math.floor(plain * payPercent(state, balance) / 100 * balance.pay.tapPercent / 100)
}

/** Taps a second the crew does. */
export function crewTaps(state: Pick<EconomyState, 'track' | 'medals'>, balance: Balance): number {
  const { crewTaps: crew } = currentTrack(state, balance)
  return crew > 0 ? crew + rulesFor(state, balance).extraCrewTaps : 0
}

/** Coins a millisecond the team brings in by itself: the cars' laps without turbo, and the crew's taps. */
export function creditsPerMs(state: EconomyState, balance: Balance): number {
  let rate = 0
  for (let slot = 0; slot < state.phase.length; slot++)
    rate += carRate(state, balance, slot)
  return lapValue(state, balance) * rate / balance.lapWork + crewTaps(state, balance) * tapValue(state, balance) / 1000
}

export function earn(state: EconomyState, credits: number): EconomyState {
  return { ...state, coins: Math.min(MAX_COINS, state.coins + credits), gross: Math.min(MAX_COINS, state.gross + credits) }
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
  // A job counts the laps run after it went up, so the time up to each one that is due is settled by itself.
  const due = state.tour.house > 0 ? nextJobMs(state) : null
  if (due !== null && due > 0 && due < ms) {
    const first = settle(state, balance, due)
    const rest = settle(first.state, balance, ms - due)
    return { state: rest.state, laps: first.laps + rest.laps, credits: Math.min(MAX_COINS, first.credits + rest.credits) }
  }
  const boosted = Math.min(ms, state.turbo.leftMs)
  const work = ms + boosted * (rulesFor(state, balance).turbo.speed - 1)
  let laps = 0
  const phase = state.phase.map((value, slot) => {
    const total = value + work * carRate(state, balance, slot)
    laps += Math.floor(total / balance.lapWork)
    return total % balance.lapWork
  })
  // Whole crew taps between the two moments on the game's own clock, so splitting the time loses none.
  const crew = crewTaps(state, balance)
  const crewed = Math.floor((state.elapsed + ms) * crew / 1000) - Math.floor(state.elapsed * crew / 1000)
  const credits = Math.min(MAX_COINS, laps * lapValue(state, balance) + crewed * tapValue(state, balance))
  const raced: EconomyState = {
    ...earn(state, credits),
    phase,
    laps: state.laps + laps,
    elapsed: state.elapsed + ms,
    turbo: boosted > 0 ? { ...state.turbo, leftMs: state.turbo.leftMs - boosted } : state.turbo,
  }
  return { state: rollJobs(rollBatteries(raced, balance)), laps, credits }
}
