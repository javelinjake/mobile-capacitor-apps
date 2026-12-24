import type { Rng } from '@ld/utils/random/rng'
import type { Control, Grid, GridDay, Surge, Wants } from '../grid/types'
import { along, surgeAt } from '../grid/demand'
import { GAS_LEAST, GAS_MOST, IMPORTS_DELAY, IMPORTS_STEP, PERFECT, RESERVOIR_SIZE, STEPS_A_SECOND } from '../grid/numbers'
import { importsAskedFor } from '../grid/step'
import { HABITS } from './habits'

/** The six ways of playing in the build spec. */
export interface Style {
  id: string
  name: string
  /** Never touches a control. */
  isIdle?: boolean
  /** How many seconds before the forecast changes they start the gas. Nobody who only reacts looks at it. */
  startsEarly?: number
}

export const NEVER_TOUCHES: Style = { id: 'never', name: 'Never touches it', isIdle: true }
export const ONLY_REACTS: Style = { id: 'reacts', name: 'Only reacts' }
export const startsEarly = (seconds: number): Style => ({ id: `early-${seconds}`, name: `Starts gas ${seconds} seconds early`, startsEarly: seconds })

export const STYLES: readonly Style[] = [NEVER_TOUCHES, ONLY_REACTS, startsEarly(4), startsEarly(8), startsEarly(12), startsEarly(24)]

/** Looks at the grid and says what to ask for next. Called on every step, though it seldom moves. */
export type Play = (grid: Grid, wants: Wants) => Wants

const toTenth = (value: number) => Math.round(value * 10) / 10
const keepInRange = (gas: number) => Math.min(GAS_MOST, Math.max(GAS_LEAST, toTenth(gas)))
const has = (day: GridDay, control: Control) => day.controls.includes(control)

function moveHydro(day: GridDay, grid: Grid, wants: Wants, seen: number): Wants {
  if (!has(day, 'hydro'))
    return wants
  if (wants.hydro && (seen > HABITS.hydroUntil || grid.reservoir === 0))
    return { ...wants, hydro: false }
  const isWorthIt = grid.reservoir > RESERVOIR_SIZE * HABITS.hydroLeft
  if (!wants.hydro && isWorthIt && seen < HABITS.hydroBelow)
    return { ...wants, hydro: true }
  return wants
}

function moveImports(day: GridDay, grid: Grid, wants: Wants, seen: number, style: Style): Wants {
  if (!has(day, 'imports'))
    return wants
  const asked = importsAskedFor(grid)
  // Some days need more than gas can ever make. Somebody who reads the forecast books the rest before it is needed.
  const beyondGas = style.startsEarly === undefined ? 0 : neededAt(day, grid, style.startsEarly + IMPORTS_DELAY) - GAS_MOST
  if (beyondGas > asked && asked < HABITS.importsAtMost)
    return { ...wants, imports: asked + IMPORTS_STEP }
  if (beyondGas > 0)
    return wants
  if (seen < HABITS.importsBelow && asked < HABITS.importsAtMost)
    return { ...wants, imports: asked + IMPORTS_STEP }
  if (seen > HABITS.importsUntil && asked > 0)
    return { ...wants, imports: asked - IMPORTS_STEP }
  return wants
}

/**
 * What the forecast says gas and imports will have to make between them. Gusts are left out because nobody can see
 * them coming, and so is a surge that is soon over, which is what hydro is for. Nuclear is taken as it is now: a
 * station gives no warning.
 */
function neededAt(day: GridDay, grid: Grid, lead: number): number {
  const second = grid.second + lead
  let needed = along(day.demand, second) - along(day.nuclear, grid.second) - along(day.wind, second)
  for (const surge of day.surges) {
    if (surge.fade >= HABITS.lastingFade)
      needed += surgeAt(surge, second)
  }
  return needed
}

/** Somebody who only reacts nudges the gas from where it is. They know nothing but the dial. */
function followDial(grid: Grid, wants: Wants, out: number): Wants {
  if (Math.abs(out) <= HABITS.reactsWithin)
    return wants
  return { ...wants, gas: keepInRange(grid.gas + out * HABITS.gasPerHertz) }
}

/** Somebody who reads the forecast sets the gas for what is coming, then corrects it by the dial. */
function followForecast(day: GridDay, grid: Grid, wants: Wants, out: number, lead: number): Wants {
  const correction = Math.abs(out) > HABITS.noticesWithin ? out * HABITS.gasPerHertz : 0
  return { ...wants, gas: keepInRange(neededAt(day, grid, lead) - grid.imports + correction) }
}

function moveGas(day: GridDay, grid: Grid, wants: Wants, seen: number, style: Style): Wants {
  const out = PERFECT - seen
  const next = style.startsEarly === undefined
    ? followDial(grid, wants, out)
    : followForecast(day, grid, wants, out, style.startsEarly)
  return next.gas === wants.gas ? wants : next
}

/** The surge somebody this early is getting ready for, or in the first rush of. */
function gettingReadyFor(day: GridDay, second: number, lead: number): Surge | undefined {
  return day.surges.find(surge => second >= surge.at - lead && second < surge.at + surge.rise)
}

/** One move, on whichever control needs it most: water first, then the interconnector, then the gas. */
function nextMove(day: GridDay, grid: Grid, wants: Wants, seen: number, style: Style): Wants {
  const hydro = moveHydro(day, grid, wants, seen)
  if (hydro !== wants)
    return hydro
  const imports = moveImports(day, grid, wants, seen, style)
  if (imports !== wants)
    return imports
  return moveGas(day, grid, wants, seen, style)
}

/** Somebody playing one day. `rng` makes their timing uneven, as a person's is. */
export function createPlayer(style: Style, day: GridDay, rng: Rng): Play {
  const seen: number[] = []
  const readyFor = new Set<Surge>()
  let nextMoveAt = rng.next() * HABITS.movesEvery

  /** The gas a surge will need, set once, all in one go. After that they leave it alone until the surge has peaked. */
  function getReady(grid: Grid, wants: Wants, surge: Surge, dial: number): Wants {
    if (!readyFor.has(surge)) {
      readyFor.add(surge)
      return { ...wants, gas: keepInRange(grid.gas + surge.size) }
    }
    return moveHydro(day, grid, wants, dial)
  }

  return (grid, wants) => {
    seen.push(grid.hertz)
    if (style.isIdle || grid.second < nextMoveAt)
      return wants

    const dial = seen[Math.max(0, seen.length - 1 - Math.round(HABITS.seesLate * STEPS_A_SECOND))]!
    const surge = style.startsEarly === undefined ? undefined : gettingReadyFor(day, grid.second, style.startsEarly)
    const next = surge ? getReady(grid, wants, surge, dial) : nextMove(day, grid, wants, dial, style)
    if (next !== wants) {
      const unevenly = 1 + (rng.next() * 2 - 1) * HABITS.movesUnevenly
      nextMoveAt = grid.second + HABITS.movesEvery * unevenly
    }
    return next
  }
}
