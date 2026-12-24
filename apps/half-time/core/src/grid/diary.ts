import type { Grid, GridDay, Gusts } from './types'
import { madeNow } from './step'

/**
 * What the report and the charts need to remember about a day, written down once a second. The grid itself only knows
 * about now.
 */
export interface Diary {
  hertz: number[]
  made: number[]
  gas: number[]
  reservoir: number[]
  /** Every town that went dark at least once, in the order they first did. */
  townsLost: number[]
  /** Whether the player asked for anything at all. */
  touched: boolean
}

export function startDiary(day: GridDay, grid: Grid, gusts: Gusts): Diary {
  return addEntry({ hertz: [], made: [], gas: [], reservoir: [], townsLost: [], touched: false }, day, grid, gusts)
}

/** Kept short, because today's grid is saved half way through if a call comes in. */
const toHundredth = (value: number) => Math.round(value * 100) / 100

function addEntry(diary: Diary, day: GridDay, grid: Grid, gusts: Gusts): Diary {
  return {
    ...diary,
    hertz: [...diary.hertz, toHundredth(grid.hertz)],
    made: [...diary.made, toHundredth(madeNow(day, grid, gusts))],
    gas: [...diary.gas, toHundredth(grid.gas)],
    reservoir: [...diary.reservoir, toHundredth(grid.reservoir)],
  }
}

/** Writes in the diary after a step. Between whole seconds, unless a new town has gone, it is left as it was. */
export function keepDiary(diary: Diary, day: GridDay, grid: Grid, gusts: Gusts): Diary {
  let next = diary
  const newlyLost = grid.dark.map(({ town }) => town).filter(town => !diary.townsLost.includes(town))
  if (newlyLost.length > 0)
    next = { ...next, townsLost: [...next.townsLost, ...newlyLost] }
  if (Number.isInteger(grid.second))
    next = addEntry(next, day, grid, gusts)
  return next
}
