import type { Diary } from './diary'
import type { Grid, GridDay, Gusts, Wants } from './types'
import { keepDiary, startDiary } from './diary'
import { firstWants, startOf } from './start'
import { step } from './step'
import { gustsFrom } from './wind'

/** One go at a day, from the first second to the last: the grid, what is being asked of it, and what has happened. */
export interface Evening {
  /** The number the gusts came from, so a go that was put down can be picked back up in the same weather. */
  seed: string
  grid: Grid
  wants: Wants
  diary: Diary
}

export function openUp(day: GridDay, seed: string): Evening {
  const gusts = gustsFrom(seed)
  const grid = startOf(day, gusts)
  return { seed, grid, wants: firstWants(grid), diary: startDiary(day, grid, gusts) }
}

export function isOver(day: GridDay, { grid }: Evening): boolean {
  return grid.second >= day.seconds
}

/** Moves on a tenth of a second. Once the day is over, nothing changes. */
export function moveOn(day: GridDay, evening: Evening, gusts: Gusts): Evening {
  if (isOver(day, evening))
    return evening
  const grid = step(day, evening.grid, evening.wants, gusts)
  return { ...evening, grid, diary: keepDiary(evening.diary, day, grid, gusts) }
}

/** Changes what is being asked for. Asking for the same again changes nothing. */
export function ask(evening: Evening, change: Partial<Wants>): Evening {
  const wants = { ...evening.wants, ...change }
  const isSame = wants.gas === evening.wants.gas && wants.hydro === evening.wants.hydro && wants.imports === evening.wants.imports
  if (isSame)
    return evening
  return { ...evening, wants, diary: { ...evening.diary, touched: true } }
}

/** The player has walked out, so the country gets on without them. The controls stay where they were left. */
export function letItRun(day: GridDay, evening: Evening): Evening {
  const gusts = gustsFrom(evening.seed)
  let now = ask(evening, { hydro: false })
  while (!isOver(day, now))
    now = moveOn(day, now, gusts)
  return now
}
