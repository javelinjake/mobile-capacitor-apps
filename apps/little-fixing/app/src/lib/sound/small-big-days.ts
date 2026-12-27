import type { Drawing } from './small'
import type { BonfireSound } from './small-bonfire-night'
import type { ChristmasSound } from './small-christmas-dinner'
import type { FeteSound } from './small-fete'
import type { LanternSound } from './small-lantern-walk'
import type { LongTableSound } from './small-long-table'
import type { LongestNightSound } from './small-longest-night'
import type { MarrowSound } from './small-marrow-show'
import type { MendingSound } from './small-mending-morning'
import type { RegattaSound } from './small-regatta'
import { BONFIRE_DRAWINGS } from './small-bonfire-night'
import { CHRISTMAS_DRAWINGS } from './small-christmas-dinner'
import { FETE_DRAWINGS } from './small-fete'
import { LANTERN_DRAWINGS } from './small-lantern-walk'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { LONGEST_NIGHT_DRAWINGS } from './small-longest-night'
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
  // October
    | LanternSound
  // November
    | BonfireSound
  // December
    | LongestNightSound
    | ChristmasSound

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
  ...LANTERN_DRAWINGS,
  // November
  ...BONFIRE_DRAWINGS,
  // December
  ...LONGEST_NIGHT_DRAWINGS,
  ...CHRISTMAS_DRAWINGS,
  // January
  // February
  // March
  // April
}
