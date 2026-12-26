import type { Drawing } from './small'
import type { LanternSound } from './small-lantern-walk'
import type { LongTableSound } from './small-long-table'
import type { MendingSound } from './small-mending-morning'
import { LANTERN_DRAWINGS } from './small-lantern-walk'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { MENDING_DRAWINGS } from './small-mending-morning'

/** The short sounds of the big days: one file a day, drawn from arithmetic like all the rest. */
export type BigDaySound
  // May
  = | MendingSound
  // June
    | LongTableSound
  // October
    | LanternSound

export const BIG_DAY_DRAWINGS: Readonly<Record<string, Drawing>> = {
  // May
  ...MENDING_DRAWINGS,
  // June
  ...LONG_TABLE_DRAWINGS,
  // July
  // August
  // September
  // October
  ...LANTERN_DRAWINGS,
  // November
  // December
  // January
  // February
  // March
  // April
}
