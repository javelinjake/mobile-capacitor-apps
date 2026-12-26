import type { ReactNode } from 'react'
import type { BigDayPageProps } from './page-props'
import { FetePage } from './fete/FetePage'
import { LongTablePage } from './long-table/LongTablePage'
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
  // November
  // December
  // January
  // February
  // March
  // April
}
