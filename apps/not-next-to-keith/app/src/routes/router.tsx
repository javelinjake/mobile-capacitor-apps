import { createBrowserRouter, Navigate } from 'react-router'
import { ArchivePage, VenuePage } from '@/pages/ArchivePage'
import { FamilyPage } from '@/pages/FamilyPage'
import { HomePage } from '@/pages/HomePage'
import { NoAdsPage } from '@/pages/NoAdsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SolvedPage } from '@/pages/SolvedPage'
import { TablePage } from '@/pages/TablePage'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/wedding/:id', Component: TablePage },
  { path: '/wedding/:id/done', Component: SolvedPage },
  { path: '/archive', Component: ArchivePage },
  { path: '/archive/:venue', Component: VenuePage },
  { path: '/family', Component: FamilyPage },
  { path: '/family/:person', Component: FamilyPage },
  { path: '/no-ads', Component: NoAdsPage },
  { path: '/settings', Component: SettingsPage },
  { path: '*', element: <Navigate to="/" replace /> },
])
