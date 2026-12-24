import type { Grid, GridDay, Gusts } from './types'
import { createRng } from '@ld/utils/random/rng'
import { along } from './demand'
import { QUICK_GUST, SLOW_GUST, WIND_FARM_SIZE } from './numbers'

/** A wave repeats after a full turn, so where it starts is anywhere in one. */
const FULL_TURN = Math.PI * 2

/** The weather for one go. Today's grid passes the date, so everybody gets the same gusts. */
export function gustsFrom(seed: number | string): Gusts {
  const rng = createRng(seed)
  return { slow: rng.next() * FULL_TURN, quick: rng.next() * FULL_TURN }
}

/** Two waves of different lengths, which never quite line up. Between -1 and 1. */
function gustAt(gusts: Gusts, second: number): number {
  const slow = Math.sin(second / SLOW_GUST.pace + gusts.slow) * SLOW_GUST.share
  const quick = Math.sin(second / QUICK_GUST.pace + gusts.quick) * QUICK_GUST.share
  return slow + quick
}

/** What the wind could make, before any farm switches itself off. */
export function windAt(day: GridDay, second: number, gusts: Gusts): number {
  const wind = along(day.wind, second) + day.gusts * gustAt(gusts, second)
  return Math.max(0, wind)
}

/** What a farm that has switched itself off is not making. */
export function windSwitchedOff(grid: Grid, second: number): number {
  return second < grid.windOffUntil ? WIND_FARM_SIZE : 0
}
