import { createBrowserRouter } from 'react-router'
import { RequireDriver } from '@/app/RequireDriver'
import { RootLayout } from '@/routes/root-layout'
import { pages } from './pages'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        Component: RequireDriver,
        children: [
          { path: '/', lazy: pages.home, handle: { title: 'One Lap' } },
          { path: '/drive/:track', lazy: pages.drive, handle: { title: 'Drive' } },
          { path: '/levels', lazy: pages.levels, handle: { title: 'Levels' } },
          { path: '/table', lazy: pages.table, handle: { title: 'Today' } },
          { path: '/week', lazy: pages.week, handle: { title: 'This week' } },
          { path: '/groups', lazy: pages.groups, handle: { title: 'Groups' } },
          { path: '/join/:code', lazy: pages.join, handle: { title: 'Join a group' } },
          { path: '/past', lazy: pages.past, handle: { title: 'Past tracks' } },
          { path: '/corners/:day', lazy: pages.corners, handle: { title: 'Corner by corner' } },
          { path: '/garage', lazy: pages.garage, handle: { title: 'Garage' } },
          { path: '/season', lazy: pages.season, handle: { title: 'The season' } },
          { path: '/share', lazy: pages.share, handle: { title: 'Send it' } },
          { path: '/lap/:token', lazy: pages.sharedLap, handle: { title: 'A mate’s lap' } },
          { path: '/settings', lazy: pages.settings, handle: { title: 'Settings' } },
          { path: '/privacy', lazy: pages.privacy, handle: { title: 'Privacy' } },
        ],
      },
      { path: '*', lazy: pages.notFound, handle: { title: 'Not found' } },
    ],
  },
])
