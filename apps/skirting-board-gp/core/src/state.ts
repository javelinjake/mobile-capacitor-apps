import type { Balance, RaceId, TrackStep, UpgradeId } from './balance'
import type { FittedPart } from './tour/parts'
import type { TourState } from './tour/state'
import { batteryGap } from './battery'
import { newTour } from './tour/state'

/** 1 bronze, 2 silver, 3 gold: the better the higher. */
export type Medal = 1 | 2 | 3

export type SetupId = 'speed' | 'control' | 'range'

/** What the player chose before a race: how the car is set up, and the room's own decision where it has one. */
export interface Plan {
  setup: SetupId
  option: string | null
  /** The race parts on the car, on tour. Kept with a race being run, never in a save: see `tour.fitted`. */
  parts?: readonly FittedPart[]
}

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
  /**
   * The best medal in each race of the season, and of the house on tour now. They are never lost, and everything a medal
   * gives is worked out from them. A house left behind is kept as one number: see `tour.golds`.
   */
  medals: Partial<Record<RaceId, Medal>>
  /** The plan last raced with, to start from next time. */
  plans: Partial<Record<RaceId, Plan>>
  /** Races run, won or lost. */
  races: number
  /** Blueprints in use, each making everything pay more. They come from moving house. */
  blueprints: number
  /** Times moved house. */
  moves: number
  /** Percent of what is in hand the crew may spend on parts. 0 is off. */
  crewShare: number
  /** How the player's own car looks. */
  look: { paint: string, body: string }
  /** The tour: which house the team is in, and what it has won on the way. */
  tour: TourState
}

/** The look a new game starts with: the first of each in the app's garage. */
export const FIRST_LOOK = { paint: 'house', body: 'racer' } as const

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
    medals: {},
    plans: {},
    races: 0,
    blueprints: 0,
    moves: 0,
    crewShare: 0,
    look: { ...FIRST_LOOK },
    tour: newTour(),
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
