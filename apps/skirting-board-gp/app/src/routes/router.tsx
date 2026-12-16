import { createBrowserRouter, Navigate } from 'react-router'
import { GarageSheet } from '@/features/garage/GarageSheet'
import { MovingSheet } from '@/features/moving/MovingSheet'
import { SettingsSheet } from '@/features/settings/SettingsSheet'
import { TrackSheet } from '@/features/track/TrackSheet'
import { HouseScreen } from '@/pages/HouseScreen'

/**
 * One live screen, the house. Each menu is a child route drawn in its docked sheet over the race, named by `title`;
 * the dock opens them in place of the current entry, so Android Back closes the sheet rather than walking history.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: HouseScreen,
    children: [
      { path: 'garage', Component: GarageSheet, handle: { title: 'Garage' } },
      { path: 'track', Component: TrackSheet, handle: { title: 'Track' } },
      { path: 'moving', Component: MovingSheet, handle: { title: 'Moving Day' } },
      { path: 'settings', Component: SettingsSheet, handle: { title: 'Settings' } },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
