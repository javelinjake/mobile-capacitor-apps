import { createBrowserRouter, Navigate } from 'react-router'
import { SettingsScreen } from '@/features/settings/SettingsScreen'
import { HOME, SETTINGS } from '@/lib/places'
import { HomePage } from '@/pages/HomePage'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: HOME, Component: HomePage },
  { path: SETTINGS, Component: SettingsScreen },
  { path: '*', element: <Navigate to={HOME} replace /> },
])
