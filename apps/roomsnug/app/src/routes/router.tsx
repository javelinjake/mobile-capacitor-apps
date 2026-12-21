import { createBrowserRouter } from 'react-router'
import { HomePage } from '@/pages/HomePage'
import { HowPage, PrivacyPage, RulesPage } from '@/pages/InfoPages'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { RoomPage } from '@/pages/RoomPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { RootLayout } from '@/routes/root-layout'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      { path: '/', Component: HomePage, handle: { title: 'Home' } },
      // The share link. Universal Links and App Links open the same path in the installed app.
      { path: '/r/:code', Component: RoomPage, handle: { title: 'Room' } },
      { path: '/settings', Component: SettingsPage, handle: { title: 'Settings' } },
      { path: '/how', Component: HowPage, handle: { title: 'How it works' } },
      { path: '/rules', Component: RulesPage, handle: { title: 'Room rules' } },
      { path: '/privacy', Component: PrivacyPage, handle: { title: 'Privacy' } },
      { path: '*', Component: NotFoundPage, handle: { title: 'Not found' } },
    ],
  },
])
