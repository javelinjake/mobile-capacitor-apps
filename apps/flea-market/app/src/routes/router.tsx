import { createBrowserRouter, Navigate } from 'react-router'
import { HOME } from '@/lib/places'
import { DoorsPage } from '@/pages/DoorsPage'
import { FoundPage } from '@/pages/FoundPage'
import { HallPage } from '@/pages/HallPage'
import { HomePage } from '@/pages/HomePage'
import { NotebookPage } from '@/pages/NotebookPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { StallPage } from '@/pages/StallPage'
import { SundaysPage } from '@/pages/SundaysPage'
import { SundayStallPage } from '@/pages/SundayStallPage'
import { UnlockPage } from '@/pages/UnlockPage'

/** Every screen. Spelt out, and the same as in `lib/places.ts`, because tooling reads this file for the addresses. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/stall', Component: StallPage },
  { path: '/hall', Component: HallPage },
  { path: '/doors', Component: DoorsPage },
  { path: '/notebook', Component: NotebookPage },
  { path: '/found', Component: FoundPage },
  { path: '/sundays', Component: SundaysPage },
  { path: '/sundays/stall', Component: SundayStallPage },
  { path: '/unlock', Component: UnlockPage },
  { path: '/settings', Component: SettingsPage },
  { path: '*', element: <Navigate to={HOME} replace /> },
])
