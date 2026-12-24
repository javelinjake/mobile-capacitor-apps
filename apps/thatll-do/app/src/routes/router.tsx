import { createBrowserRouter, Navigate } from 'react-router'
import { FieldPage } from '@/pages/FieldPage'
import { FieldsPage } from '@/pages/FieldsPage'
import { HomePage } from '@/pages/HomePage'
import { KennelPage } from '@/pages/KennelPage'
import { NoAdsPage } from '@/pages/NoAdsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { TrialGoPage, TrialPage } from '@/pages/TrialPages'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/fields', Component: FieldsPage },
  { path: '/field/:id', Component: FieldPage },
  { path: '/kennel', Component: KennelPage },
  { path: '/no-ads', Component: NoAdsPage },
  { path: '/trial', Component: TrialPage },
  { path: '/trial/go', Component: TrialGoPage },
  { path: '/settings', Component: SettingsPage },
  { path: '*', element: <Navigate to="/" replace /> },
])
