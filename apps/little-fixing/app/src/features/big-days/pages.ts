import type { ReactNode } from 'react'
import type { BigDayPageProps } from './page-props'
import { ClocksForwardPage } from './clocks-forward/ClocksForwardPage'
import { EggHuntPage } from './egg-hunt/EggHuntPage'
import { LongTablePage } from './long-table/LongTablePage'
import { MendingMorningPage } from './mending-morning/MendingMorningPage'
import { PancakeRacePage } from './pancake-race/PancakeRacePage'
import { WakingTheTreesPage } from './waking-the-trees/WakingTheTreesPage'

/** The page for each big day that has something to play, by its id. */
export const BIG_DAY_PAGES: Record<string, (props: BigDayPageProps) => ReactNode> = {
  // May
  'mending-morning': MendingMorningPage,
  // June
  'long-table': LongTablePage,
  // July
  // August
  // September
  // October
  // November
  // December
  // January
  'waking-the-trees': WakingTheTreesPage,
  // February
  'pancake-race': PancakeRacePage,
  // March
  'clocks-forward': ClocksForwardPage,
  // April
  'egg-hunt': EggHuntPage,
}
