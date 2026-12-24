import { createBrowserRouter, Navigate } from 'react-router'
import { Opening } from '@/components/Opening'
import { BrokenPage } from '@/pages/BrokenPage'
import { TitlePage } from '@/pages/TitlePage'
import { pages } from '@/routes/pages'

/** Every screen. The addresses themselves are in lib/places.ts. */
export const router = createBrowserRouter([
  {
    ErrorBoundary: BrokenPage,
    HydrateFallback: Opening,
    children: [
      { path: '/', Component: TitlePage },
      { path: '/meeting', lazy: pages.meeting },
      { path: '/endings', lazy: pages.endings },
      { path: '/regulars/:id?', lazy: pages.regulars },
      { path: '/ballot', lazy: pages.ballot },
      { path: '/settings', lazy: pages.settings },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
