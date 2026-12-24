import type { Grid } from './types'
import { BLACKOUT_BELOW, TOWN_DARK_FOR, TOWN_EVERY, WIND_FARM_OFF_ABOVE, WIND_FARM_OFF_FOR } from './numbers'
import { laterBy } from './time'
import { TOWNS } from './towns'

/** The order towns go dark in. Urnley always goes first. Nobody in Urnley is surprised. */
const FIRST_TO_GO = ['Urnley', 'Steeping', 'Saucerton', 'Milkwell', 'Potterby', 'Brewham'] as const
const ORDER = FIRST_TO_GO.map(name => TOWNS.indexOf(name))

function nextToGo(grid: Grid): number | undefined {
  return ORDER.find(town => !grid.dark.some(dark => dark.town === town))
}

/** Whether enough time has gone by since the last town went dark for another to follow. */
function hasWaited(grid: Grid): boolean {
  const last = grid.dark.at(-1)
  if (!last)
    return true
  const wentDarkAt = laterBy(last.until, -TOWN_DARK_FOR)
  return grid.second >= laterBy(wentDarkAt, TOWN_EVERY)
}

/** Brings back towns that have been dark long enough, and switches off the next one if frequency is too low. */
export function updateTowns(grid: Grid): Grid {
  const dark = grid.dark.filter(town => town.until > grid.second)
  const now: Grid = dark.length === grid.dark.length ? grid : { ...grid, dark }

  const town = nextToGo(now)
  if (now.hertz >= BLACKOUT_BELOW || town === undefined || !hasWaited(now))
    return now
  return {
    ...now,
    dark: [...now.dark, { town, until: laterBy(now.second, TOWN_DARK_FOR) }],
    totals: { ...now.totals, blackouts: now.totals.blackouts + 1 },
  }
}

/** A wind farm protects itself when there is too much power, unless one is already off. */
export function switchOffWind(grid: Grid): Grid {
  const isOffAlready = grid.second < grid.windOffUntil
  if (grid.hertz <= WIND_FARM_OFF_ABOVE || isOffAlready)
    return grid
  return { ...grid, windOffUntil: laterBy(grid.second, WIND_FARM_OFF_FOR) }
}
