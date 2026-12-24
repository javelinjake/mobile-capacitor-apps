import type { Grid, GridDay, Gusts, Wants } from '../src/grid/types'
import { along } from '../src/grid/demand'
import { GAS_MOST, IMPORTS_MOST, PERFECT, RESERVOIR_SIZE, STEPS_A_SECOND } from '../src/grid/numbers'
import { step } from '../src/grid/step'

/** What the flat test day gets from nuclear. Everything else a test needs, it asks for. */
const NUCLEAR = 10

/** A flat day with no surges and no weather, so a test is about one thing at a time. */
export function calmDay(change: Partial<Omit<GridDay, 'demand'>> & { demand?: number } = {}): GridDay {
  const { demand = 18, ...rest } = change
  return {
    seconds: 120,
    demand: [[0, demand]],
    surges: [],
    wind: [[0, 0]],
    gusts: 0,
    nuclear: [[0, NUCLEAR]],
    controls: ['gas', 'hydro', 'imports'],
    reservoirRefills: true,
    ...rest,
  }
}

/** A country at 50 Hz, making this much power. Gas makes up whatever nuclear does not. */
export function gridWith({ making = 18, ...rest }: Partial<Grid> & { making?: number } = {}): Grid {
  return {
    second: 0,
    hertz: PERFECT,
    gas: making - NUCLEAR,
    hydro: 0,
    reservoir: RESERVOIR_SIZE,
    imports: 0,
    onTheWay: [],
    dark: [],
    windOffUntil: 0,
    totals: { cost: 0, carbon: 0, steady: 0, blackouts: 0 },
    ...rest,
  }
}

/** Gusts are switched off by a day with `gusts: 0`, but `step` still wants to be told what they are. */
export const noGusts: Gusts = { slow: 0, quick: 0 }

/** Nobody touches anything, except for what the test asks for. */
export function handsOff(grid: Grid, change: Partial<Wants> = {}): Wants {
  return { gas: grid.gas, hydro: false, imports: grid.imports, ...change }
}

/** Lets time go by, with the player asking for the same thing throughout. */
export function runFor(seconds: number, day: GridDay, grid: Grid, gusts: Gusts = noGusts, change: Partial<Wants> = {}): Grid {
  const wants = handsOff(grid, change)
  let now = grid
  for (let count = 0; count < Math.round(seconds * STEPS_A_SECOND); count++)
    now = step(day, now, wants, gusts)
  return now
}

/** The most a day could ever make at a moment without touching the reservoir, on a day with no gusts. */
export function mostItCanMake(day: GridDay, second: number): number {
  const imports = day.controls.includes('imports') ? IMPORTS_MOST : 0
  return along(day.nuclear, second) + along(day.wind, second) + GAS_MOST + imports
}
