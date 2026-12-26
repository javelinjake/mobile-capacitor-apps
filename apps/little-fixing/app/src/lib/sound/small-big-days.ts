import type { Drawing } from './small'
import type { FeteSound } from './small-fete'
import type { LongTableSound } from './small-long-table'
import type { MendingSound } from './small-mending-morning'
import { FETE_DRAWINGS } from './small-fete'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { MENDING_DRAWINGS } from './small-mending-morning'

/** The short sounds of the big days: one file a day, drawn from arithmetic like all the rest. */
export type BigDaySound
  // May
  = | MendingSound
  // June
    | LongTableSound
  // July
    | FeteSound

export const BIG_DAY_DRAWINGS: Readonly<Record<string, Drawing>> = {
  // May
  ...MENDING_DRAWINGS,
  // June
  ...LONG_TABLE_DRAWINGS,
  // July
  ...FETE_DRAWINGS,
  // August
  // September
  // October
  // November
  // December
  // January
  // February
  // March
  // April
}
