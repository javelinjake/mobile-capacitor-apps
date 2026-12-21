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
    | 'kitchen_coast' | 'garden_mud' | 'garden_climb' | 'garden_jump' | 'free_kitchen' | 'free_garden'

export type MetricId = 'time' | 'accelerationTime' | 'stoppingDistance' | 'driftScore' | 'exitSpeed' | 'jumpDistance' | 'progress' | 'entrySpeed'

export interface VolumeBox {
  centre: Vec3
  half: Vec3
}

export interface ChallengeDefinition {
  id: ChallengeId
  version: number
  environmentId: 'kitchen' | 'garden'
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
  rule: 'sprint' | 'acceleration' | 'braking' | 'drift' | 'coast' | 'mud' | 'climb' | 'jump' | 'free'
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

/**
 * What the Reset button does now, or null when it does nothing (the countdown, or a run that is over). Free drive has
 * no run to score, so it always puts the car back at the start and changes nothing else. A scored run goes back to its
 * last gate and becomes practice.
 */
export function planReset(definition: ChallengeDefinition, run: RunState): { point: { ground: Vec3, yaw: number, pitch: number }, run: RunState, scored: boolean } | null {
  if (definition.rule === 'free')
    return { point: restartPoint(definition, { nextCheckpoint: 0 }), run, scored: false }
  if (run.status !== 'running')
    return null
  return { point: restartPoint(definition, run), run: applyReset(run), scored: true }
}

/** The rules that report a speed to aim for before a gate: the HUD shows it as a cue. */
export function entrySpeedTarget(definition: ChallengeDefinition) {
  return (definition.rule === 'braking' || definition.rule === 'coast')
    ? { target: definition.params.targetEntrySpeed!, tolerance: definition.params.entryTolerance! }
    : null
}
