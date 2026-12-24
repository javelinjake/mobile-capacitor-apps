import type { Day, Grid } from '@ld/half-time-core'
import { demandAt, surgeNow, TOWNS } from '@ld/half-time-core'

/** How a town is doing. `load` is how full its square is, from 0 to 1. */
export interface TownState {
  load: number
  isDark: boolean
  hasKettleOn: boolean
}

export type LoadLevel = 'fine' | 'filling' | 'straining'

const FILLING_FROM = 0.7
const STRAINING_FROM = 0.9

export function levelOf(load: number): LoadLevel {
  if (load < FILLING_FROM)
    return 'fine'
  return load < STRAINING_FROM ? 'filling' : 'straining'
}

/** A quiet country has its towns just under half full. This many GW more and they are nearly there. */
const QUIET_LOAD = 0.45
const LOAD_PER_GW = 0.2
/** Towns are not all the same: every third one is a little busier. */
const BUSIER = 0.05

/** The quietest the day gets, which is what its towns are measured against. */
export function quietestOf(day: Day): number {
  let least = Number.POSITIVE_INFINITY
  for (let second = 0; second <= day.seconds; second++)
    least = Math.min(least, demandAt(day, second))
  return least
}

/** Kettles go on one town after another as a surge climbs, and nobody is still waiting for one long after the top. */
function hasKettleOn(day: Day, second: number, town: number): boolean {
  const surge = surgeNow(day, second)
  if (!surge)
    return false
  const comesOn = surge.at + surge.rise * town / TOWNS.length
  const goesOff = surge.at + surge.rise + Math.min(surge.fade, 10) * (town + TOWNS.length) / (TOWNS.length * 2)
  return second >= comesOn && second < goesOff
}

export function townStates(day: Day, grid: Grid, quietest: number): TownState[] {
  const wanted = demandAt(day, grid.second)
  const load = Math.min(1, Math.max(0.25, QUIET_LOAD + (wanted - quietest) * LOAD_PER_GW))
  return TOWNS.map((_, town) => {
    const isDark = grid.dark.some(dark => dark.town === town)
    return {
      load: Math.min(1, load + town % 3 * BUSIER),
      isDark,
      hasKettleOn: !isDark && hasKettleOn(day, grid.second, town),
    }
  })
}
