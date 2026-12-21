import type { Balance, TrackStep, UpgradeId } from './balance'
import { batteryGap } from './battery'

/** The game in progress. */
export interface EconomyState {
  /** Fixed for the life of the save: lucky taps and batteries are drawn from it, so they replay the same. */
  seed: number
  /** Coins to spend. */
  coins: number
  /** Coins ever earned, spent or not. What is shown on screen unlocks on this. */
  gross: number
  /** Laps by every car added up. */
  laps: number
  taps: number
  /** Milliseconds of racing. */
  elapsed: number
  /** The circuit in use: an index into `balance.tracks`. */
  track: number
  /** Each car's progress round the lap, in work units from 0 to `lapWork`. Slot numbers never change. */
  phase: number[]
  level: Record<UpgradeId, number>
  turbo: {
    /** Taps collected towards the next one. */
    charge: number
    /** Milliseconds of it left, 0 when it is off. */
    leftMs: number
  }
  battery: {
    /** How many have come and gone. */
    serial: number
    /** `elapsed` at which the next one appears. */
    at: number
  }
}

export function newEconomy(balance: Balance, seed: number): EconomyState {
  return {
    seed,
    coins: 0,
    gross: 0,
    laps: 0,
    taps: 0,
    elapsed: 0,
    track: 0,
    phase: [0],
    level: { motor: 0, tap: 0, car: 0, sponsor: 0 },
    turbo: { charge: 0, leftMs: 0 },
    battery: { serial: 0, at: balance.battery.firstAtMs + batteryGap(balance, seed, 0) - balance.battery.minGapMs },
  }
}

export function currentTrack(state: Pick<EconomyState, 'track'>, balance: Balance): TrackStep {
  return balance.tracks[state.track]!
}

/**
 * Where a new car goes: the middle of the widest gap in its lane. Cars in a lane all run at one speed, so a gap never
 * closes and they never touch. The first car in a lane starts at the line.
 */
export function entryPhase(phases: readonly number[], lapWork: number): number {
  const lane = phases.length % 2
  const taken = phases.filter((_, slot) => slot % 2 === lane).sort((a, b) => a - b)
  if (taken.length === 0)
    return 0
  let best = 0
  let widest = -1
  taken.forEach((from, index) => {
    const gap = index + 1 < taken.length ? taken[index + 1]! - from : taken[0]! + lapWork - from
    if (gap > widest) {
      widest = gap
      best = Math.floor(from + gap / 2) % lapWork
    }
  })
  return best
}
