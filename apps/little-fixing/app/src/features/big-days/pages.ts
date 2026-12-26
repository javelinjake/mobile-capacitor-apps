import type { ReactNode } from 'react'
import type { BigDayPageProps } from './page-props'
import { BonfireNightPage } from './bonfire-night/BonfireNightPage'
import { LanternWalkPage } from './lantern-walk/LanternWalkPage'
import { LongTablePage } from './long-table/LongTablePage'
import { MendingMorningPage } from './mending-morning/MendingMorningPage'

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
  'lantern-walk': LanternWalkPage,
  // November
  'bonfire-night': BonfireNightPage,
  // December
  // January
  // February
  // March
  // April
}
