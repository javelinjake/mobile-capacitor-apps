import type { ChallengeDefinition } from './challenge'
import type { CompiledVehicle } from './compile'
import type { ProgressRecord, RunRecord, RunSettings } from './records'
import { isBetter, isGreatRun, primaryResult } from './challenge'
import { PHYSICS_V1 } from './physics-config'

/** Runs only compare when all of these match. The build is allowed to differ: that is what is being compared. */
export function settingsSignature(challenge: Pick<ChallengeDefinition, 'id' | 'version' | 'power'>, settings: RunSettings, physicsVersion = PHYSICS_V1.version, surfaceSignature = 'v1') {
  return [challenge.id, `c${challenge.version}`, `p${physicsVersion}`, `s${surfaceSignature}`, challenge.power, settings.steeringHelp ? 'help' : 'nohelp'].join('|')
}

export function runSignature(run: Pick<RunRecord, 'challengeId' | 'challengeVersion' | 'physicsVersion' | 'surfaceSignature' | 'settings'>, power: ChallengeDefinition['power']) {
  return settingsSignature({ id: run.challengeId as ChallengeDefinition['id'], version: run.challengeVersion, power }, run.settings, run.physicsVersion, run.surfaceSignature)
}

export type Direction = 'better' | 'worse' | 'same'

export interface Delta {
  direction: Direction
  /** Always positive: how far apart, in the metric's unit. */
  amount: number
}

/** Which way a change went, using the metric's own idea of better (lower time, higher score). */
export function delta(definition: ChallengeDefinition, current: number, previous: number): Delta {
  const amount = Math.abs(current - previous)
  if (amount < 1e-9)
    return { direction: 'same', amount: 0 }
  return { direction: isBetter(definition, current, previous) ? 'better' : 'worse', amount }
}

export function formatMetric(value: number | undefined | null, unit: string, digits = 1) {
  return value === undefined || value === null ? 'Not measured' : `${value.toFixed(digits)} ${unit}`
}

/** A run's time as a clock, minutes and seconds to a tenth: `01:05.3`. Rounded once, so it never shows 60 seconds. */
export function formatRunClock(seconds: number) {
  const tenths = Math.max(0, Math.round(seconds * 10))
  return `${String(Math.floor(tenths / 600)).padStart(2, '0')}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`
}

/** Points and bricks are counted, and the crash lab goes up in steps: more places would only look exact. */
const DIGITS: Partial<Record<ChallengeDefinition['primary']['metric'], number>> = { driftScore: 0, jumpPoints: 0, smashed: 0, survivedSpeed: 0, survivedHeight: 1 }

/** A challenge's main number as a result shows it: a time as a clock, points whole, anything else to two places. */
export function formatPrimary(primary: ChallengeDefinition['primary'], value: number | undefined | null) {
  if (value === undefined || value === null)
    return 'Not measured'
  if (primary.metric === 'time')
    return formatRunClock(value)
  return `${value.toFixed(DIGITS[primary.metric] ?? 2)} ${primary.unit}`
}

/** What a Great run needs, in the metric's own direction: "00:03.6 or quicker", "60 pts or more". */
export function greatRunText(definition: Pick<ChallengeDefinition, 'primary' | 'greatRun'>) {
  const { primary } = definition
  const timed = primary.metric === 'time' || primary.metric === 'accelerationTime'
  const direction = primary.better === 'higher' ? 'or more' : timed ? 'or quicker' : 'or less'
  return `Great run: ${formatPrimary(primary, definition.greatRun)} ${direction}`
}

/** The sentence under a result. An observation, not a claim about cause. */
export function comparisonText(definition: ChallengeDefinition, current: number, previous: number): string {
  const result = delta(definition, current, previous)
  if (result.direction === 'same')
    return 'Same as last time'
  const noun = definition.primary.metric === 'time' || definition.primary.metric === 'accelerationTime'
    ? (result.direction === 'better' ? 'quicker' : 'slower')
    : (result.direction === 'better' ? 'better' : 'not as good')
  const unit = definition.primary.unit === 's' ? 'seconds' : definition.primary.unit
  return `${result.amount.toFixed(1)} ${unit} ${noun}`
}

/** A plain-words list of what differs between two builds. Observations only. */
export function describeBuildChange(current: RunRecord['build'], previous: RunRecord['build']): string[] {
  const changes: string[] = []
  if (current.wheelSignature !== previous.wheelSignature)
    changes.push('Different wheels')
  if (current.partCount !== previous.partCount)
    changes.push(`${Math.abs(current.partCount - previous.partCount)} ${current.partCount > previous.partCount ? 'more' : 'fewer'} pieces`)
  if (Math.abs(current.mass - previous.mass) > 0.01)
    changes.push(current.mass > previous.mass ? 'Heavier' : 'Lighter')
  return changes
}

export interface Outcome {
  progress: ProgressRecord
  isPersonalBest: boolean
  isGreat: boolean
  previousBest: number | null
}

/** Folds a finished run into the player's progress for that signature. Pure. */
export function updateProgress(previous: ProgressRecord | undefined, run: RunRecord, definition: ChallengeDefinition, signature: string): Outcome {
  const value = run.metrics[definition.primary.metric] ?? null
  const base: ProgressRecord = previous ?? { signature, challengeId: definition.id, bestRunId: null, bestValue: null, finished: false, great: false, lastRunId: null, lastFinishedRunId: null, attempts: 0 }
  const finished = run.status === 'finished'
  let progress: ProgressRecord = { ...base, lastRunId: run.id, attempts: base.attempts + 1, finished: base.finished || finished }
  if (finished)
    progress = { ...progress, lastFinishedRunId: run.id }
  let isPersonalBest = false
  let isGreat = false
  if (finished && value !== null) {
    isGreat = isGreatRun(definition, value)
    if (isGreat)
      progress = { ...progress, great: true }
    if (run.eligible && (base.bestValue === null || isBetter(definition, value, base.bestValue))) {
      isPersonalBest = true
      progress = { ...progress, bestRunId: run.id, bestValue: value }
    }
  }
  return { progress, isPersonalBest, isGreat, previousBest: base.bestValue }
}

export const resultValue = (run: Parameters<typeof primaryResult>[0], definition: ChallengeDefinition) => primaryResult(run, definition)

/** What a results screen needs to say about the car without opening its snapshot. */
export function buildSummary(vehicle: Pick<CompiledVehicle, 'partCount' | 'mass' | 'wheels'>): RunRecord['build'] {
  return {
    partCount: vehicle.partCount,
    mass: Math.round(vehicle.mass * 1000) / 1000,
    wheelCount: vehicle.wheels.length,
    wheelSignature: vehicle.wheels.map(wheel => `${wheel.tyre}`).sort().join(','),
  }
}
