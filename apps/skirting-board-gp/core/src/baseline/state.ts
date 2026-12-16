import type { Balance, ProjectId, UpgradeId } from './balance'

/** What one house's run holds. Everything here resets on Moving Day. */
export interface RunState {
  /** Team laps this run: every car's completed laps added up. Rooms open on this. */
  laps: number
  /** Credits to spend. */
  coins: number
  /** Credits earned this run, spent or not. */
  gross: number
  /** The last gate reached (an index into `balance.gates`). */
  stage: number
  /**
   * Each car's progress round the lap, in work units from 0 to `lapWork`. Negative means queued in the pit lane; the
   * car leaves once it reaches 0. Slot numbers never change.
   */
  phase: number[]
  /** Each car's completed laps this run. They add up to `laps`. */
  slotLaps: number[]
  /** Milliseconds of racing this run. */
  elapsed: number
  level: Record<UpgradeId, number>
}

/** A profile's whole economy: what lasts across houses, and the run in progress. */
export interface EconomyState {
  schema: 1
  /** Houses moved out of. The house number is this + 1. */
  moves: number
  /** Blueprints ever earned. The pay bonus reads this, so spending blueprints never lowers it. */
  earned: number
  /** Blueprints to spend on research. */
  bank: number
  research: Record<ProjectId, number>
  lifetime: { laps: number, credits: number }
  run: RunState
}

export function freshRun(): RunState {
  return { laps: 0, coins: 0, gross: 0, stage: 0, phase: [0], slotLaps: [0], elapsed: 0, level: { motor: 0, sponsor: 0, track: 0 } }
}

/** A new profile: house 1, one car on the line. */
export function newEconomy(balance: Balance): EconomyState {
  return withField({
    schema: 1,
    moves: 0,
    earned: 0,
    bank: 0,
    research: { launch: 0, draft: 0, sponsor_plus: 0 },
    lifetime: { laps: 0, credits: 0 },
    run: freshRun(),
  }, balance)
}

/** The cars this run should have: the current gate's field, or the house's starting field if larger. */
export function targetField(state: EconomyState, balance: Balance): number {
  const gate = balance.gates[state.run.stage]!
  const start = Math.min(balance.moving.startFieldCap, 1 + Math.min(state.moves, 1) + state.research.launch)
  return Math.min(balance.maxField, Math.max(gate.field, start))
}

/**
 * Adds the cars the field is short of, each queued further back in the pit lane by its slot number. Returns the same
 * state when nothing is missing, so a caller can tell nothing changed.
 */
export function withField(state: EconomyState, balance: Balance): EconomyState {
  const target = targetField(state, balance)
  if (state.run.phase.length >= target)
    return state
  const phase = [...state.run.phase]
  const slotLaps = [...state.run.slotLaps]
  while (phase.length < target) {
    phase.push(-balance.pitStagger * phase.length)
    slotLaps.push(0)
  }
  return { ...state, run: { ...state.run, phase, slotLaps } }
}
