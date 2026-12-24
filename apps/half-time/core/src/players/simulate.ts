import type { Day } from '../days/types'
import type { Style } from './players'
import { countLights } from '../grid/score'
import { playDay } from './play-day'
import { NEVER_TOUCHES, ONLY_REACTS, startsEarly, STYLES } from './players'

/** One row of the table: how one way of playing does over many runs with different gusts. */
export interface Row {
  style: Style
  /** Share of runs with no blackout, 0 to 1. */
  noBlackout: number
  blackouts: number
  fewestBlackouts: number
  steady: number
  cost: number
  /** Share of runs that win all three lights, 0 to 1. */
  allThree: number
}

export function simulateStyle(day: Day, style: Style, runs: number): Row {
  const total = { noBlackout: 0, blackouts: 0, steady: 0, cost: 0, allThree: 0 }
  let fewestBlackouts = Number.POSITIVE_INFINITY
  for (let run = 1; run <= runs; run++) {
    const { score, lights } = playDay(day, style, run)
    total.noBlackout += score.blackouts === 0 ? 1 : 0
    total.blackouts += score.blackouts
    total.steady += score.steady
    total.cost += score.cost
    total.allThree += countLights(lights) === 3 ? 1 : 0
    fewestBlackouts = Math.min(fewestBlackouts, score.blackouts)
  }
  return {
    style,
    noBlackout: total.noBlackout / runs,
    blackouts: total.blackouts / runs,
    fewestBlackouts,
    steady: total.steady / runs,
    cost: total.cost / runs,
    allThree: total.allThree / runs,
  }
}

export function simulateDay(day: Day, runs: number): Row[] {
  return STYLES.map(style => simulateStyle(day, style, runs))
}

/** What a day has to do before it can ship. */
export const BALANCE = {
  /** Only reacting keeps the lights on in this share of runs: a coin toss, not a certainty either way. */
  reactsAtLeast: 0.2,
  reactsAtMost: 0.6,
  /** Planning ahead wins all three lights in at least this share of runs, at whichever lead suits the day. */
  plannerWins: 0.25,
  /** Too early costs a light in at least this share of runs. */
  tooEarlyLoses: 0.95,
} as const

const PLANNERS = [4, 8, 12].map(seconds => startsEarly(seconds).id)
const TOO_EARLY = startsEarly(24).id

/** The four balance rules. An empty list means the day can ship. */
export function problemsWith(rows: readonly Row[]): string[] {
  const row = (id: string) => rows.find(({ style }) => style.id === id)!
  const problems: string[] = []

  if (row(NEVER_TOUCHES.id).fewestBlackouts === 0)
    problems.push('Never touching it got away with no blackout at least once')

  const reacts = row(ONLY_REACTS.id).noBlackout
  if (reacts < BALANCE.reactsAtLeast || reacts > BALANCE.reactsAtMost)
    problems.push(`Only reacting kept the lights on in ${Math.round(reacts * 100)}% of runs`)

  const bestPlanner = Math.max(...PLANNERS.map(id => row(id).allThree))
  if (bestPlanner < BALANCE.plannerWins)
    problems.push(`Planning ahead won all three lights in only ${Math.round(bestPlanner * 100)}% of runs`)

  const tooEarly = row(TOO_EARLY).allThree
  if (1 - tooEarly < BALANCE.tooEarlyLoses)
    problems.push(`Starting 24 seconds early won all three lights in ${Math.round(tooEarly * 100)}% of runs`)
  return problems
}
