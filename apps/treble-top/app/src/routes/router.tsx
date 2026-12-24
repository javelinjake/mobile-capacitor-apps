import { createBrowserRouter, Navigate } from 'react-router'
import { HOME } from '@/lib/places'
import { CabinetPage } from '@/pages/CabinetPage'
import { FirstPage } from '@/pages/FirstPage'
import { HomePage } from '@/pages/HomePage'
import { MatsPage } from '@/pages/MatsPage'
import { RunPage } from '@/pages/RunPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TonightPage } from '@/pages/TonightPage'
import { TonightsRunPage } from '@/pages/TonightsRunPage'
import { UnlockPage } from '@/pages/UnlockPage'

/** Every screen. Spelt out, and the same as in `lib/places.ts`, because tooling reads this file for the addresses. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/first', Component: FirstPage },
  { path: '/run', Component: RunPage },
  { path: '/tonight', Component: TonightPage },
  { path: '/tonight/run', Component: TonightsRunPage },
  { path: '/cabinet', Component: CabinetPage },
  { path: '/mats', Component: MatsPage },
  { path: '/unlock', Component: UnlockPage },
  { path: '/settings', Component: SettingsPage },
  { path: '*', element: <Navigate to={HOME} replace /> },
])
