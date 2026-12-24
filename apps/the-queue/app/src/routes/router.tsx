import { createBrowserRouter, Navigate } from 'react-router'
import { RumourScreen } from '@/features/rumour/RumourScreen'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { WhereItGoesScreen } from '@/features/where/WhereItGoesScreen'
import { HOME, RUMOUR, SETTINGS, TICKET, WHERE_IT_GOES } from '@/lib/places'
import { HomePage } from '@/pages/HomePage'
import { TicketPage } from '@/pages/TicketPage'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: HOME, Component: HomePage },
  { path: WHERE_IT_GOES, Component: WhereItGoesScreen },
  { path: RUMOUR, Component: RumourScreen },
  { path: SETTINGS, Component: SettingsScreen },
  { path: TICKET, Component: TicketPage },
  { path: '*', element: <Navigate to={HOME} replace /> },
])
