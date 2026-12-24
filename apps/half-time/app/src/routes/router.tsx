import { createBrowserRouter, Navigate } from 'react-router'
import { DayPage } from '@/pages/DayPage'
import { HomePage } from '@/pages/HomePage'
import { PlayPage } from '@/pages/PlayPage'
import { ReportPage } from '@/pages/ReportPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { MissedPage, TodayPage } from '@/pages/TodayPage'
import { UnlockPage } from '@/pages/UnlockPage'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/day/:id', Component: DayPage },
  { path: '/day/:id/play', Component: PlayPage },
  { path: '/day/:id/report', Component: ReportPage },
  { path: '/today', Component: TodayPage },
  { path: '/missed', Component: MissedPage },
  { path: '/unlock', Component: UnlockPage },
  { path: '/settings', Component: SettingsPage },
  { path: '*', element: <Navigate to="/" replace /> },
])
