import type { Drawing } from './small'
import type { BonfireSound } from './small-bonfire-night'
import type { ChristmasSound } from './small-christmas-dinner'
import type { LanternSound } from './small-lantern-walk'
import type { LongTableSound } from './small-long-table'
import type { LongestNightSound } from './small-longest-night'
import type { MendingSound } from './small-mending-morning'
import { BONFIRE_DRAWINGS } from './small-bonfire-night'
import { CHRISTMAS_DRAWINGS } from './small-christmas-dinner'
import { LANTERN_DRAWINGS } from './small-lantern-walk'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { LONGEST_NIGHT_DRAWINGS } from './small-longest-night'
import { MENDING_DRAWINGS } from './small-mending-morning'

/** The short sounds of the big days: one file a day, drawn from arithmetic like all the rest. */
export type BigDaySound
  // May
  = | MendingSound
  // June
    | LongTableSound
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
  // August
  // September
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
