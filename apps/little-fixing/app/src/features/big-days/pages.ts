import type { ReactNode } from 'react'
import type { BigDayPageProps } from './page-props'
import { BonfireNightPage } from './bonfire-night/BonfireNightPage'
import { ChristmasDinnerPage } from './christmas-dinner/ChristmasDinnerPage'
import { FetePage } from './fete/FetePage'
import { LanternWalkPage } from './lantern-walk/LanternWalkPage'
import { LongTablePage } from './long-table/LongTablePage'
import { LongestNightPage } from './longest-night/LongestNightPage'
import { MarrowShowPage } from './marrow-show/MarrowShowPage'
import { MendingMorningPage } from './mending-morning/MendingMorningPage'
import { RegattaPage } from './regatta/RegattaPage'

/** The page for each big day that has something to play, by its id. */
export const BIG_DAY_PAGES: Record<string, (props: BigDayPageProps) => ReactNode> = {
  // May
  'mending-morning': MendingMorningPage,
  // June
  'long-table': LongTablePage,
  // July
  'fete': FetePage,
  // August
  'regatta': RegattaPage,
  // September
  'marrow-show': MarrowShowPage,
  // October
  'lantern-walk': LanternWalkPage,
  // November
  'bonfire-night': BonfireNightPage,
  // December
  'longest-night': LongestNightPage,
  'christmas-dinner': ChristmasDinnerPage,
  // January
  // February
  // March
  // April
}
