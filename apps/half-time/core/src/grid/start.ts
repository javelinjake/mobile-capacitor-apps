import type { Grid, GridDay, Gusts, Wants } from './types'
import { along, demandAt } from './demand'
import { GAS_LEAST, GAS_MOST, PERFECT, RESERVOIR_SIZE } from './numbers'
import { windAt } from './wind'

/** A day opens in balance: gas makes up whatever nuclear and the wind do not. */
export function startOf(day: GridDay, gusts: Gusts): Grid {
  const gap = demandAt(day, 0) - along(day.nuclear, 0) - windAt(day, 0, gusts)
  return {
    second: 0,
    hertz: PERFECT,
    gas: Math.min(GAS_MOST, Math.max(GAS_LEAST, gap)),
    hydro: 0,
    reservoir: RESERVOIR_SIZE,
    imports: 0,
    onTheWay: [],
    dark: [],
    windOffUntil: 0,
    totals: { cost: 0, carbon: 0, steady: 0, blackouts: 0 },
  }
}

/** Gas set to where it already is, to the nearest tenth, and nothing else asked for. */
export function firstWants(grid: Grid): Wants {
  return { gas: Math.round(grid.gas * 10) / 10, hydro: false, imports: 0 }
}
