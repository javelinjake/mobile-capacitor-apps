import { createBrowserRouter, Navigate } from 'react-router'
import { BandsSheet } from '@/features/bands/BandsSheet'
import { FieldsSheet } from '@/features/fields/FieldsSheet'
import { SettingsSheet } from '@/features/settings/SettingsSheet'
import { FestivalScreen } from '@/pages/FestivalScreen'

/**
 * One live screen. The fields, the bands and Settings are child routes drawn in a docked sheet over it, named by `title`, so
 * Android Back closes them and the game waits underneath.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: FestivalScreen,
    children: [
      { path: 'fields', Component: FieldsSheet, handle: { title: 'Three fields' } },
      { path: 'bands', Component: BandsSheet, handle: { title: 'All twenty bands' } },
      { path: 'settings', Component: SettingsSheet, handle: { title: 'Settings' } },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
