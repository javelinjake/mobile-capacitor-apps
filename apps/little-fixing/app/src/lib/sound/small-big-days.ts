import type { Drawing } from './small'
import type { FeteSound } from './small-fete'
import type { LongTableSound } from './small-long-table'
import type { MarrowSound } from './small-marrow-show'
import type { MendingSound } from './small-mending-morning'
import type { RegattaSound } from './small-regatta'
import { FETE_DRAWINGS } from './small-fete'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { MARROW_DRAWINGS } from './small-marrow-show'
import { MENDING_DRAWINGS } from './small-mending-morning'
import { REGATTA_DRAWINGS } from './small-regatta'

/** The short sounds of the big days: one file a day, drawn from arithmetic like all the rest. */
export type BigDaySound
  // May
  = | MendingSound
  // June
    | LongTableSound
  // July
    | FeteSound
  // August
    | RegattaSound
  // September
    | MarrowSound

export const BIG_DAY_DRAWINGS: Readonly<Record<string, Drawing>> = {
  // May
  ...MENDING_DRAWINGS,
  // June
  ...LONG_TABLE_DRAWINGS,
  // July
  ...FETE_DRAWINGS,
  // August
  ...REGATTA_DRAWINGS,
  // September
  ...MARROW_DRAWINGS,
  // October
  // November
  // December
  // January
  // February
  // March
  // April
}
