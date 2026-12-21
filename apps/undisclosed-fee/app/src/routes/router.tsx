import { createBrowserRouter } from 'react-router'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { GuestOnly, RequireAuth } from '@/components/layout/guards'
import { StackLayout } from '@/components/layout/StackLayout'
import { TabsLayout } from '@/components/layout/TabsLayout'
import { HomeRedirect } from '@/pages/HomeRedirect'
import { RootLayout } from '@/routes/root-layout'
import { pages } from './pages'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    children: [
      {
        Component: GuestOnly,
        children: [
          {
            Component: AuthLayout,
            children: [
              { path: '/login', lazy: pages.login, handle: { title: 'Sign in' } },
              { path: '/register', lazy: pages.register, handle: { title: 'Save your account' } },
              { path: '/forgot-password', lazy: pages.forgotPassword, handle: { title: 'Reset password' } },
              { path: '/reset-password', lazy: pages.resetPassword, handle: { title: 'New password' } },
            ],
          },
        ],
      },
      {
        Component: RequireAuth,
        children: [
          {
            Component: TabsLayout,
            children: [
              { path: '/', Component: HomeRedirect },
              { path: '/today', lazy: pages.today, handle: { title: 'Today' } },
              { path: '/leagues', lazy: pages.leagues, handle: { title: 'Leagues' } },
              { path: '/past', lazy: pages.pastDays, handle: { title: 'Past days' } },
              { path: '/profile', lazy: pages.profile, handle: { title: 'Profile' } },
            ],
          },
          {
            Component: StackLayout,
            children: [
              { path: '/play', lazy: pages.play, handle: { title: 'Play' } },
              { path: '/summary', lazy: pages.summary, handle: { title: 'Your window' } },
              { path: '/summary/:day', lazy: pages.pastDay, handle: { title: 'Your window' } },
              { path: '/past/:day/play', lazy: pages.pastPlay, handle: { title: 'Past day' } },
              { path: '/past/:day', lazy: pages.pastLate, handle: { title: 'Past day' } },
              { path: '/report', lazy: pages.report, handle: { title: 'Answer check' } },
              { path: '/leagues/new', lazy: pages.newLeague, handle: { title: 'New league' } },
              { path: '/leagues/:leagueId', lazy: pages.table, handle: { title: 'League' } },
              { path: '/leagues/:leagueId/members', lazy: pages.members, handle: { title: 'Members' } },
              { path: '/leagues/:leagueId/reveal', lazy: pages.reveal, handle: { title: 'Deadline day' } },
              { path: '/join', lazy: pages.join, handle: { title: 'Join a league' } },
              { path: '/join/:code', lazy: pages.join, handle: { title: 'Join a league' } },
              { path: '/settings', lazy: pages.settings, handle: { title: 'Settings' } },
              { path: '/how-to-play', lazy: pages.howToPlay, handle: { title: 'How to play' } },
            ],
          },
        ],
      },
      { path: '*', lazy: pages.notFound, handle: { title: 'Not found' } },
    ],
  },
])
