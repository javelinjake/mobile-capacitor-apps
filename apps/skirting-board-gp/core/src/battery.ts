import type { Balance } from './balance'
import type { EconomyState } from './state'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { rulesFor } from './perks'
import { creditsPerMs, earn, tapValue } from './settle'
import { counted } from './tour/state'

/** Milliseconds between battery `serial` going and the next one coming. */
export function batteryGap(balance: Balance, seed: number, serial: number): number {
  return createRng(hashSeed(seed, 'battery', serial)).int(balance.battery.minGapMs, balance.battery.maxGapMs)
}

/** The battery on the floor now, or null. `from` is where along its roll it starts, 0 to 1, for drawing it. */
export function batteryNow(state: EconomyState, balance: Balance): { serial: number, leftMs: number, from: number } | null {
  const { serial, at } = state.battery
  const leftMs = at + balance.battery.staysMs - state.elapsed
  if (state.elapsed < at || leftMs <= 0)
    return null
  return { serial, leftMs, from: createRng(hashSeed(state.seed, 'battery-from', serial)).next() }
}

/** Moves past every battery nobody caught. Returns the same state when the current one is still due or on the floor. */
export function rollBatteries(state: EconomyState, balance: Balance): EconomyState {
  let { serial, at } = state.battery
  while (at + balance.battery.staysMs <= state.elapsed) {
    serial++
    at += balance.battery.staysMs + batteryGap(balance, state.seed, serial)
  }
  return serial === state.battery.serial ? state : { ...state, battery: { serial, at } }
}

export type CatchResult = { ok: true, state: EconomyState, credits: number } | { ok: false, state: EconomyState }

/** Catches battery `serial`, the one the player was shown. A repeated or late tap catches nothing. */
export function catchBattery(state: EconomyState, balance: Balance, serial: number): CatchResult {
  if (batteryNow(state, balance)?.serial !== serial)
    return { ok: false, state }
  const { seconds, taps } = balance.battery
  const plain = Math.round(creditsPerMs(state, balance) * 1000 * seconds) + tapValue(state, balance) * taps
  const credits = plain * rulesFor(state, balance).batteryTimes
  const next = serial + 1
  return {
    ok: true,
    credits,
    state: { ...earn(counted(state, 'caught'), credits), battery: { serial: next, at: state.elapsed + batteryGap(balance, state.seed, next) } },
  }
}
