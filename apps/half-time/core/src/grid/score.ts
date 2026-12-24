import type { Totals } from './types'
import { DRIFTING_WITHIN, PERFECT, STEADY_WITHIN } from './numbers'

/** What a day asks for. Each day sets its own. */
export interface Targets {
  /** Percent of the day in the green band. */
  steady: number
  /** Millions of pounds, or less. */
  cost: number
}

export interface Score {
  blackouts: number
  /** Whole percent of the day in the green band. */
  steady: number
  /** Millions of pounds, to the nearest ten thousand. */
  cost: number
  /** Tonnes, to the nearest ten. Shown and compared with your best, but it earns no light. */
  carbon: number
}

export interface Lights {
  nobodyDark: boolean
  steady: boolean
  underBudget: boolean
}

/** Rounded first and judged after, so the number on the report is always the number that was judged. */
export function scoreOf(totals: Totals, seconds: number): Score {
  return {
    blackouts: totals.blackouts,
    steady: Math.round(totals.steady / seconds * 100),
    cost: Math.round(totals.cost / 10) / 100,
    carbon: Math.round(totals.carbon / 10) * 10,
  }
}

export function lightsFor(score: Score, targets: Targets): Lights {
  return {
    nobodyDark: score.blackouts === 0,
    steady: score.steady >= targets.steady,
    underBudget: score.cost <= targets.cost,
  }
}

export function countLights(lights: Lights): number {
  return [lights.nobodyDark, lights.steady, lights.underBudget].filter(Boolean).length
}

export type Band = 'steady' | 'drifting' | 'low' | 'high'

/** Which part of the dial the needle is in. */
export function bandOf(hertz: number): Band {
  const off = Math.abs(hertz - PERFECT)
  if (off <= STEADY_WITHIN)
    return 'steady'
  if (off <= DRIFTING_WITHIN)
    return 'drifting'
  return hertz < PERFECT ? 'low' : 'high'
}
