import { createBrowserRouter, Navigate } from 'react-router'
import { BeachClipPage, BeachesPage, BeachPage } from '@/pages/BeachPages'
import { DailyClipPage, DailyPage, DailyPlayPage, PastPage, ResultPage, TodayPage } from '@/pages/DailyPages'
import { HomePage } from '@/pages/HomePage'
import { MorePage, SettingsPage } from '@/pages/OtherPages'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/beaches', Component: BeachesPage },
  { path: '/beach/:id', Component: BeachPage },
  { path: '/beach/:id/clip', Component: BeachClipPage },
  { path: '/today', Component: TodayPage },
  { path: '/today/past', Component: PastPage },
  { path: '/today/:date', Component: DailyPage },
  { path: '/today/:date/play', Component: DailyPlayPage },
  { path: '/today/:date/clip', Component: DailyClipPage },
  { path: '/result', Component: ResultPage },
  { path: '/more', Component: MorePage },
  { path: '/settings', Component: SettingsPage },
  { path: '*', element: <Navigate to="/" replace /> },
])
