import { createBrowserRouter, Navigate } from 'react-router'
import { RaceSheet } from '@/features/raceday/RaceSheet'
import { SeasonSheet } from '@/features/season/SeasonSheet'
import { SettingsSheet } from '@/features/settings/SettingsSheet'
import { HouseScreen } from '@/pages/HouseScreen'

/**
 * One live screen, the house: everything there is to do is on it. A race's plan, the season and Settings are child routes
 * drawn in a docked sheet over the race, named by `title` and opened in place of the current entry, so Android Back
 * closes them.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: HouseScreen,
    children: [
      { path: 'race/:raceId', Component: RaceSheet, handle: { title: 'Race day' } },
      { path: 'season', Component: SeasonSheet, handle: { title: 'Season' } },
      { path: 'settings', Component: SettingsSheet, handle: { title: 'Settings' } },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
