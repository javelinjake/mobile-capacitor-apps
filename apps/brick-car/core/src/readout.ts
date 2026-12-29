import type { ChallengeDefinition, RunState } from './challenge'
import { formatDistance } from './units'

export interface ReadoutInput {
  /** Which place the player is in now. */
  place: number
  /** The share of the car still on it, 0 to 1. */
  kept: number
  /** Where the car is, for how far it has rolled. */
  time: number
}

const ORDINAL = ['', '1st', '2nd', '3rd', '4th', '5th', '6th']
/** 1 is "1st". */
export const ordinal = (place: number) => ORDINAL[place] ?? `${place}th`

/** What the driving screen says besides the clock and the speed: short lines, the one that matters most first. */
export function runReadout(definition: ChallengeDefinition, run: RunState, input: ReadoutInput): string[] {
  const lines: string[] = []
  const { rule, race, endurance, params, checkpoints } = definition
  if (race) {
    lines.push(`${ordinal(input.place)} of ${race.rivals.length + 1}`)
    if (race.laps > 1)
      lines.push(`Lap ${Math.min(race.laps, 1 + Math.floor(run.nextCheckpoint / ((checkpoints.length + 1) / race.laps)))} of ${race.laps}`)
  }
  else if (endurance) {
    const level = run.scratch.level ?? params.first!
    if (run.scratch.finale === 1)
      lines.push('Big finish!')
    lines.push(endurance.test === 'wall' ? `Throw ${run.scratch.attempt ?? 1}: ${level} m/s` : `Drop ${run.scratch.attempt ?? 1}: ${level} m`)
  }
  else if (rule === 'smash') {
    lines.push(`${run.scratch.smashed ?? 0} of ${params.bricks} bricks`, `${Math.max(0, Math.ceil(params.timeLimit! - input.time))} s left`)
  }
  else if (rule === 'roll' && run.scratch.far !== undefined) {
    lines.push(formatDistance(run.scratch.far))
  }
  else if (rule === 'drift') {
    lines.push(`Slide score ${(run.scratch.score ?? 0).toFixed(0)}`)
  }
  else if (checkpoints.length > 1 && run.status === 'running') {
    lines.push(`Gates ${Math.min(run.nextCheckpoint, checkpoints.length)}/${checkpoints.length}`)
  }
  if (input.kept < 1)
    lines.push(`${Math.round(input.kept * 100)}% of your car left`)
  return lines
}
