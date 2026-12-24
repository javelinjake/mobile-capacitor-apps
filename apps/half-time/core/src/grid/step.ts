import type { Grid, GridDay, Gusts, Wants } from './types'
import { along, demandAt } from './demand'
import { switchOffWind, updateTowns } from './limits'
import {
  CATCH_UP,
  GAS_CARBON,
  GAS_COST,
  GAS_LEAST,
  GAS_MOST,
  GAS_SPEED,
  HERTZ_PER_GW,
  HYDRO_COST,
  HYDRO_MOST,
  HYDRO_SPEED,
  IMPORTS_COST,
  IMPORTS_DELAY,
  IMPORTS_MOST,
  IMPORTS_SPEED,
  PERFECT,
  RESERVOIR_REFILL,
  RESERVOIR_SIZE,
  STEADY_WITHIN,
  STEP,
  TOWN_SIZE,
} from './numbers'
import { laterBy } from './time'
import { windAt, windSwitchedOff } from './wind'

/** Moves a value towards a goal, by no more than `most`, and never past it. */
export function moveTowards(now: number, goal: number, most: number): number {
  if (now < goal)
    return Math.min(goal, now + most)
  return Math.max(goal, now - most)
}

function nextGas(grid: Grid, wants: Wants): number {
  const goal = Math.min(GAS_MOST, Math.max(GAS_LEAST, wants.gas))
  return moveTowards(grid.gas, goal, GAS_SPEED * STEP)
}

/** Water flows while the button is held and there is some left. */
function nextHydro(grid: Grid, wants: Wants): number {
  if (grid.reservoir === 0)
    return 0
  const goal = wants.hydro ? HYDRO_MOST : 0
  return moveTowards(grid.hydro, goal, HYDRO_SPEED * STEP)
}

/** What is left behind the dam. It refills only once the player has let go and the water has stopped. */
function nextReservoir(day: GridDay, grid: Grid, wants: Wants, hydro: number): number {
  const isResting = !wants.hydro && hydro === 0
  const refill = isResting && day.reservoirRefills ? RESERVOIR_REFILL : 0
  const left = grid.reservoir + (refill - hydro) * STEP
  return Math.min(RESERVOIR_SIZE, Math.max(0, left))
}

/** The level last asked for, whether or not it has arrived. */
export function importsAskedFor(grid: Grid): number {
  return grid.onTheWay.at(-1)?.to ?? grid.imports
}

/** Notes down a new ask, brings in anything that has landed, and forgets an ask once it has fully arrived. */
function nextImports(grid: Grid, wants: Wants, second: number): Pick<Grid, 'imports' | 'onTheWay'> {
  let onTheWay = grid.onTheWay
  const wanted = Math.min(IMPORTS_MOST, Math.max(0, wants.imports))
  if (wanted !== importsAskedFor(grid))
    onTheWay = [...onTheWay, { lands: laterBy(grid.second, IMPORTS_DELAY), to: wanted }]

  const landed = onTheWay.findLast(ask => ask.lands < second)
  if (!landed)
    return { imports: grid.imports, onTheWay }

  const imports = moveTowards(grid.imports, landed.to, IMPORTS_SPEED * STEP)
  const hasArrived = imports === landed.to
  const stillComing = onTheWay.filter(ask => ask.lands >= second || (ask === landed && !hasArrived))
  return { imports, onTheWay: stillComing }
}

/** Everything being made, in GW, with the wind as it blows at this second. */
export function madeNow(day: GridDay, grid: Grid, gusts: Gusts): number {
  const wind = Math.max(0, windAt(day, grid.second, gusts) - windSwitchedOff(grid, grid.second))
  return along(day.nuclear, grid.second) + wind + grid.gas + grid.hydro + grid.imports
}

/** Everything being used. A dark town uses nothing, which is how a blackout ends itself. */
export function usedNow(day: GridDay, grid: Grid): number {
  return demandAt(day, grid.second) - grid.dark.length * TOWN_SIZE
}

function addToTotals(grid: Grid): Grid['totals'] {
  const { totals, gas, hydro, imports, hertz } = grid
  const isSteady = Math.abs(hertz - PERFECT) <= STEADY_WITHIN
  return {
    cost: totals.cost + (gas * GAS_COST + imports * IMPORTS_COST + hydro * HYDRO_COST) * STEP,
    carbon: totals.carbon + gas * GAS_CARBON * STEP,
    steady: totals.steady + (isSteady ? STEP : 0),
    blackouts: totals.blackouts,
  }
}

/**
 * The whole game. Give it the country as it stands and what the player is asking for, and it hands back the country a
 * tenth of a second later. It reads no clock and rolls no dice, so the same things in always give the same thing out.
 */
export function step(day: GridDay, grid: Grid, wants: Wants, gusts: Gusts): Grid {
  const second = laterBy(grid.second, STEP)
  const gas = nextGas(grid, wants)
  const hydro = nextHydro(grid, wants)
  const reservoir = nextReservoir(day, grid, wants, hydro)
  const { imports, onTheWay } = nextImports(grid, wants, second)

  const next: Grid = { ...grid, second, gas, hydro, reservoir, imports, onTheWay }
  const settlesAt = PERFECT + (madeNow(day, next, gusts) - usedNow(day, next)) * HERTZ_PER_GW
  next.hertz = grid.hertz + (settlesAt - grid.hertz) * (STEP / CATCH_UP)
  next.totals = addToTotals(next)

  return switchOffWind(updateTowns(next))
}
