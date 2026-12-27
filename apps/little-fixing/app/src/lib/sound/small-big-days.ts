import type { Drawing } from './small'
import type { BonfireSound } from './small-bonfire-night'
import type { ChristmasSound } from './small-christmas-dinner'
import type { ClockSound } from './small-clocks-forward'
import type { EggSound } from './small-egg-hunt'
import type { FeteSound } from './small-fete'
import type { LanternSound } from './small-lantern-walk'
import type { LongTableSound } from './small-long-table'
import type { LongestNightSound } from './small-longest-night'
import type { MarrowSound } from './small-marrow-show'
import type { MendingSound } from './small-mending-morning'
import type { PancakeSound } from './small-pancake-race'
import type { RegattaSound } from './small-regatta'
import type { WakingSound } from './small-waking-the-trees'
import { BONFIRE_DRAWINGS } from './small-bonfire-night'
import { CHRISTMAS_DRAWINGS } from './small-christmas-dinner'
import { CLOCK_DRAWINGS } from './small-clocks-forward'
import { EGG_DRAWINGS } from './small-egg-hunt'
import { FETE_DRAWINGS } from './small-fete'
import { LANTERN_DRAWINGS } from './small-lantern-walk'
import { LONG_TABLE_DRAWINGS } from './small-long-table'
import { LONGEST_NIGHT_DRAWINGS } from './small-longest-night'
import { MARROW_DRAWINGS } from './small-marrow-show'
import { MENDING_DRAWINGS } from './small-mending-morning'
import { PANCAKE_DRAWINGS } from './small-pancake-race'
import { REGATTA_DRAWINGS } from './small-regatta'
import { WAKING_DRAWINGS } from './small-waking-the-trees'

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
  // January
    | WakingSound
  // February
    | PancakeSound
  // March
    | ClockSound
  // April
    | EggSound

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
  ...WAKING_DRAWINGS,
  // February
  ...PANCAKE_DRAWINGS,
  // March
  ...CLOCK_DRAWINGS,
  // April
  ...EGG_DRAWINGS,
}
