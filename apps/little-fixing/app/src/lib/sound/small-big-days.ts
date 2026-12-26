import type { Drawing } from './small'
import type { LongTableSound } from './small-long-table'
import type { MendingSound } from './small-mending-morning'
import type { PancakeSound } from './small-pancake-race'
import type { WakingSound } from './small-waking-the-trees'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { MENDING_DRAWINGS } from './small-mending-morning'
import { PANCAKE_DRAWINGS } from './small-pancake-race'
import { WAKING_DRAWINGS } from './small-waking-the-trees'

/** The short sounds of the big days: one file a day, drawn from arithmetic like all the rest. */
export type BigDaySound
  // May
  = | MendingSound
  // June
    | LongTableSound
  // January
    | WakingSound
  // February
    | PancakeSound

export const BIG_DAY_DRAWINGS: Readonly<Record<string, Drawing>> = {
  // May
  ...MENDING_DRAWINGS,
  // June
  ...LONG_TABLE_DRAWINGS,
  // July
  // August
  // September
  // October
  // November
  // December
  // January
  ...WAKING_DRAWINGS,
  // February
  ...PANCAKE_DRAWINGS,
  // March
  // April
}
