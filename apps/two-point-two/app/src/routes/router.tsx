import { createBrowserRouter, Navigate } from 'react-router'
import { DailyPlayPage, PastPage, ResultPage, StopPage, TablePage } from '@/pages/DailyPages'
import { HomePage } from '@/pages/HomePage'
import { HowPage, MorePage, SettingsPage, TimesPage } from '@/pages/OtherPages'
import { DropPage, PracticePage, SlowPage } from '@/pages/PracticePages'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/how', Component: HowPage },
  { path: '/slow', Component: SlowPage },
  { path: '/practice', Component: PracticePage },
  { path: '/drop', Component: DropPage },
  { path: '/daily/:date', Component: DailyPlayPage },
  { path: '/daily/:date/result', Component: StopPage },
  { path: '/daily/:date/table', Component: TablePage },
  { path: '/past', Component: PastPage },
  { path: '/times', Component: TimesPage },
  { path: '/more', Component: MorePage },
  { path: '/settings', Component: SettingsPage },
  { path: '/result', Component: ResultPage },
  { path: '*', element: <Navigate to="/" replace /> },
])
