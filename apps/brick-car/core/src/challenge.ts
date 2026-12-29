import type { Course } from './course'
import type { PlaceId } from './environment'
import type { StarterId } from './starters'
import type { Vec3 } from './units'

/** A line across the route, crossed in one direction. */
export interface Gate {
  id: string
  /** Centre of the line on the ground. */
  centre: Vec3
  /** Which way a crossing counts: a unit vector on the ground plane [x, z]. */
  direction: readonly [number, number]
  halfWidth: number
  /** How far above or below the centre a car may be and still count. */
  halfHeight: number
  /** Nose-down tilt of the ground here, so a reset puts the car on the slope. */
  pitch?: number
}

export type ChallengeId
  = | 'kitchen_sprint' | 'kitchen_acceleration' | 'kitchen_braking' | 'kitchen_drift'
    | 'kitchen_coast' | 'garden_mud' | 'garden_climb' | 'garden_jump'
    | 'lounge_race' | 'lounge_roll' | 'garage_crash' | 'garage_drop' | 'garage_smash'
    | 'street_race' | 'street_derby' | 'street_ski' | 'street_leap'
    | 'free_kitchen' | 'free_garden' | 'free_lounge' | 'free_garage' | 'free_street'

export type MetricId = 'time' | 'accelerationTime' | 'stoppingDistance' | 'driftScore' | 'exitSpeed' | 'jumpDistance' | 'progress' | 'entrySpeed'
  | 'rollDistance' | 'survivedSpeed' | 'survivedHeight' | 'jumpPoints' | 'smashed'
  /** Where the car came in a race: 1 is first. */
  | 'place'
  /** How much of the car was still in one piece at the end, 0 to 100. */
  | 'kept'

/** What kind of fun it is: the label and picture on its card. */
export type ChallengeKind = 'race' | 'jump' | 'crash' | 'speed' | 'skill' | 'free'

export interface RivalSpec {
  starter: StarterId
  /** Where it starts, like the player's own start. */
  start: { ground: Vec3, yaw: number, pitch: number }
  /** The fastest it tries to go, m/s. */
  pace: number
  /** How hard it takes corners, m/s of sideways change a second. */
  corner: number
  /** How far left of the middle of the track it likes to drive, metres. */
  line: number
}

export interface RaceSpec {
  rivals: RivalSpec[]
  laps: number
  /** The track to follow. Without one it is a straight run down +z. */
  course?: Course
}

/** A test that is done again and again, harder each time, until something falls off. */
export interface EnduranceSpec {
  /** Thrown at a wall, or dropped on the floor. */
  test: 'wall' | 'drop'
  /** Where it hits: the wall's face, or the middle of the landing spot. */
  target: Vec3
}

export interface VolumeBox {
  centre: Vec3
  half: Vec3
}

export interface ChallengeDefinition {
  id: ChallengeId
  version: number
  environmentId: PlaceId
  kind: ChallengeKind
  name: string
  objective: string
  power: 'gravity' | 'powered'
  start: { ground: Vec3, yaw: number, pitch: number }
  /** The space a car must fit in at the start. */
  spawnClearance: VolumeBox
  /** Ordered. Skipping one means a later gate does not count. */
  checkpoints: Gate[]
  finish: Gate | null
  /** Entering any of these ends the run. */
  outOfBounds: VolumeBox[]
  /** Lowest ground height the car may be at before the run counts as fallen off. */
  fallBelow: number
  rule: 'sprint' | 'acceleration' | 'braking' | 'drift' | 'coast' | 'mud' | 'climb' | 'jump' | 'race' | 'roll' | 'stunt' | 'endurance' | 'smash' | 'free'
  race?: RaceSpec
  endurance?: EnduranceSpec
  /** Targets, tolerances and scoring numbers. Provisional: tuned by playing. */
  params: Record<string, number>
  primary: { metric: MetricId, better: 'lower' | 'higher', unit: string, label: string }
  /** A result this much better than (or equal to) the number is a Great run. */
  greatRun: number
}

/** What the simulation reports each tick. */
export interface TickSample {
  tick: number
  position: Vec3
  /** Position of the ground under the car's centre is not needed: height above the world floor is enough. */
  forwardSpeed: number
  speed: number
  /** Brake held by the player, 0 to 1. */
  brake: number
  throttle: number
  /** Yaw rate and sideways speed for scoring slides. */
  lateralSpeed: number
  hitSolid: boolean
  groundedWheels: number
  wheelCount: number
  upsideDown: boolean
  /** Wheels sliding while the car is stationary or spinning. */
  wheelspin: boolean
  /** How much of the car is still on it, 0 to 1. Missing means all of it. */
  kept?: number
  /** The car's bricks are touching something. */
  scraping?: boolean
  /** Races: how many rivals have already finished. */
  rivalsHome?: number
  /** How many of the loose bricks have been knocked over. */
  toppled?: number
}

export type RunStatus = 'ready' | 'running' | 'finished' | 'ended'

export interface RunState {
  status: RunStatus
  startTick: number | null
  endTick: number | null
  nextCheckpoint: number
  peakSpeed: number
  resets: number
  /** Why a result is only practice: any of 'reset', 'wall', 'entry-speed', 'lane', 'brake-in-test'. */
  practiceReasons: string[]
  /** Why the run ended without finishing ('fell', 'out-of-bounds', 'upside-down'). */
  endReason: string | null
  /** The last gate position, to detect a crossing between ticks. */
  previous: Vec3 | null
  metrics: Partial<Record<MetricId, number>>
  /** Extra numbers for the rule that is running (timers, accumulators). */
  scratch: Record<string, number>
}

export function initialRun(): RunState {
  return {
    status: 'ready',
    startTick: null,
    endTick: null,
    nextCheckpoint: 0,
    peakSpeed: 0,
    resets: 0,
    practiceReasons: [],
    endReason: null,
    previous: null,
    metrics: {},
    scratch: {},
  }
}

/** True when the move from `from` to `to` crosses the gate in its direction, inside its width and height. */
export function crossesGate(from: Vec3, to: Vec3, gate: Gate): boolean {
  const [dx, dz] = gate.direction
  const side = (point: Vec3) => (point[0] - gate.centre[0]) * dx + (point[2] - gate.centre[2]) * dz
  const before = side(from)
  const after = side(to)
  if (!(before < 0 && after >= 0))
    return false
  const t = before / (before - after)
  const x = from[0] + (to[0] - from[0]) * t
  const y = from[1] + (to[1] - from[1]) * t
  const z = from[2] + (to[2] - from[2]) * t
  const across = Math.abs((x - gate.centre[0]) * -dz + (z - gate.centre[2]) * dx)
  return across <= gate.halfWidth && Math.abs(y - gate.centre[1]) <= gate.halfHeight
}

export function elapsedSeconds(run: RunState, tickRate: number, nowTick?: number) {
  return run.startTick === null ? 0 : ((run.endTick ?? nowTick ?? run.startTick) - run.startTick) / tickRate
}

/** The player pressed reset: the run carries on, but its result is practice only. */
export function applyReset(run: RunState): RunState {
  return run.status === 'finished' || run.status === 'ended'
    ? run
    : { ...run, resets: run.resets + 1, practiceReasons: run.practiceReasons.includes('reset') ? run.practiceReasons : [...run.practiceReasons, 'reset'], previous: null }
}

/** Called once when the countdown ends. */
export const startRun = (run: RunState, tick: number): RunState => ({ ...run, status: 'running', startTick: tick, previous: null })

export function endRun(run: RunState, tick: number, reason: string): RunState {
  return run.status === 'running' ? { ...run, status: 'ended', endTick: tick, endReason: reason } : run
}

/** Is this result good enough to be a personal best: finished, and not practice-only. */
export const isEligible = (run: RunState) => run.status === 'finished' && run.practiceReasons.length === 0

/** The number the challenge is about, or null when the run has none (never invented). */
export function primaryResult(run: RunState, definition: ChallengeDefinition): number | null {
  const value = run.metrics[definition.primary.metric]
  return value === undefined ? null : value
}

export function isBetter(definition: ChallengeDefinition, candidate: number, best: number) {
  return definition.primary.better === 'lower' ? candidate < best : candidate > best
}

export function isGreatRun(definition: ChallengeDefinition, value: number) {
  return definition.primary.better === 'lower' ? value <= definition.greatRun : value >= definition.greatRun
}

/**
 * Where a reset puts the car: the last gate it passed in order, or the start. A gate is only a good place if the
 * car can be put down there, so it carries its own ground height and slope.
 */
export function restartPoint(definition: ChallengeDefinition, run: Pick<RunState, 'nextCheckpoint'>): { ground: Vec3, yaw: number, pitch: number } {
  const gate = run.nextCheckpoint > 0 ? definition.checkpoints[run.nextCheckpoint - 1] : undefined
  if (!gate)
    return { ground: definition.start.ground, yaw: definition.start.yaw, pitch: definition.start.pitch }
  return { ground: gate.centre, yaw: Math.atan2(gate.direction[0], gate.direction[1]), pitch: gate.pitch ?? 0 }
}

/** One go is the whole challenge: there is nowhere on the way to carry on from, so there is no Reset, only Restart. */
const ONE_GO = new Set<ChallengeDefinition['rule']>(['roll', 'stunt', 'endurance'])
export const canReset = (definition: Pick<ChallengeDefinition, 'rule'>) => !ONE_GO.has(definition.rule)

/**
 * What the Reset button does now, or null when it does nothing (the countdown, or a run that is over). Free drive has
 * no run to score, so it always puts the car back at the start and changes nothing else. A scored run goes back to its
 * last gate and becomes practice.
 */
export function planReset(definition: ChallengeDefinition, run: RunState): { point: { ground: Vec3, yaw: number, pitch: number }, run: RunState, scored: boolean } | null {
  if (definition.rule === 'free')
    return { point: restartPoint(definition, { nextCheckpoint: 0 }), run, scored: false }
  if (run.status !== 'running' || !canReset(definition))
    return null
  return { point: restartPoint(definition, run), run: applyReset(run), scored: true }
}

/** The rules that report a speed to aim for before a gate: the HUD shows it as a cue. */
export function entrySpeedTarget(definition: ChallengeDefinition) {
  return (definition.rule === 'braking' || definition.rule === 'coast')
    ? { target: definition.params.targetEntrySpeed!, tolerance: definition.params.entryTolerance! }
    : null
}
