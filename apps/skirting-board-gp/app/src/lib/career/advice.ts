import type { CareerConfig, Cause, Outcome, Plan, Race } from '@ld/skirting-board-gp-core'
import type { GadgetSaving } from './gadgets'
import { pushMs, raceById, runRace, teamPace } from '@ld/skirting-board-gp-core'
import { formatNumber } from '@ld/utils/number/format-number'
import { PART_LABEL } from './tour-words'
import { CAUSE_LABEL, LOST_WHERE } from './words'

/** Seconds to a tenth, or a hundredth when that would say nothing: "1.4 s", "0.03 s". Never none at all: somebody was ahead. */
export function formatGap(ms: number): string {
  return `${formatNumber(Math.max(10, ms) / 1000, { decimals: ms < 100 ? 2 : 1 })} s`
}

/** A race time: "23.41 s", "1:04.20". */
export function formatRaceTime(ms: number): string {
  const hundredths = Math.round(ms / 10)
  const minutes = Math.floor(hundredths / 6000)
  const seconds = (hundredths % 6000) / 100
  const text = formatNumber(seconds, { decimals: 2 })
  return minutes > 0 ? `${minutes}:${seconds < 10 ? '0' : ''}${text}` : `${text} s`
}

/**
 * The one thing worth changing after a race that was not won: the part of the plan that cost the most, a gadget left at
 * home, or a team that is short of what the race asks, whichever lost the most time. Null after a gold: there is nothing
 * better to win.
 */
export function adviceFor(career: CareerConfig, outcome: Outcome, gadget: Pick<GadgetSaving, 'id' | 'ms'> | null = null): string | null {
  if (outcome.medal === 3)
    return null
  const short = outcome.ms * outcome.levelsShort * career.team.perLevel / 100
  const { cost } = outcome
  if (gadget && gadget.ms > Math.max(short, cost?.ms ?? 0))
    return `The ${PART_LABEL[gadget.id].toLowerCase()} would have saved ${formatGap(gadget.ms)} here.`
  if (cost && cost.ms > short)
    return `Another plan would be quicker: this one lost ${formatGap(cost.ms)} ${LOST_WHERE[cost.cause]}.`
  if (outcome.levelsShort > 0)
    return `Your team is ${formatNumber(outcome.levelsShort)} ${outcome.levelsShort === 1 ? 'level' : 'levels'} short of this race. Any part you buy makes the car quicker.`
  return 'So close. Tap all the way round to push the car.'
}

/** What a race is made of: where an ordinary car spends its time, the biggest first, as whole percentages. */
export function makeupOf(career: CareerConfig, race: Race): { cause: Cause, label: string, percent: number }[] {
  const { by } = runRace(career, race, { setup: 'range', option: null })
  const parts = (Object.entries(by) as [Cause, number][]).filter(([cause]) => cause !== 'swap')
  const total = parts.reduce((sum, [, ms]) => sum + ms, 0)
  return parts
    .map(([cause, ms]) => ({ cause, label: CAUSE_LABEL[cause], percent: Math.round(ms / total * 100) }))
    .filter(part => part.percent > 0)
    .sort((a, b) => b.percent - a.percent)
}

/** What a plan means before the start: its battery changes, and how long the most tapping could save. */
export function forecast(career: CareerConfig, id: Race['id'], plan: Plan, level: number): { stops: number, pushMs: number } {
  const race = raceById(career, id)
  const run = runRace(career, race, plan, teamPace(career, race, level))
  return { stops: run.stops.length, pushMs: pushMs(career, run, career.push.taps) }
}
