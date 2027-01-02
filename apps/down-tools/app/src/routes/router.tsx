import { createBrowserRouter, Navigate } from 'react-router'
import { SettingsSheet } from '@/features/settings/SettingsSheet'
import { HoleScreen } from '@/pages/HoleScreen'

/**
 * One live screen, the hole: everything there is to do is on it. Settings is a child route drawn in a docked sheet over
 * it, named by `title` and opened in place of the current entry, so Android Back closes it.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: HoleScreen,
    children: [
      { path: 'settings', Component: SettingsSheet, handle: { title: 'Settings' } },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
