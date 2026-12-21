import { createBrowserRouter } from 'react-router'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { GuestOnly, RequireAuth } from '@/components/layout/guards'
import { StackLayout } from '@/components/layout/StackLayout'
import { ClubGate, NoClubGate } from '@/features/game/components/ClubGate'
import { GameTabs } from '@/features/game/components/GameTabs'
import { GameHints } from '@/features/game/components/HintLayer'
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
              { path: '/register', lazy: pages.register, handle: { title: 'Create account' } },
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
            Component: NoClubGate,
            children: [{ path: '/onboarding', lazy: pages.onboarding, handle: { title: 'New club' } }],
          },
          {
            Component: ClubGate,
            children: [{
              Component: GameHints,
              children: [
                {
                  Component: GameTabs,
                  children: [
                    { path: '/', Component: HomeRedirect },
                    { path: '/club', lazy: pages.club, handle: { title: 'Club' } },
                    { path: '/packs', lazy: pages.packs, handle: { title: 'Packs' } },
                    { path: '/squad', lazy: pages.squad, handle: { title: 'Squad' } },
                    { path: '/arcade', lazy: pages.arcade, handle: { title: 'Arcade' } },
                    { path: '/league', lazy: pages.league, handle: { title: 'League' } },
                  ],
                },
                {
                  Component: StackLayout,
                  children: [
                    { path: '/match/:no', lazy: pages.match, handle: { title: 'Match' } },
                    { path: '/league/team/:index', lazy: pages.team, handle: { title: 'Team' } },
                    { path: '/history', lazy: pages.history, handle: { title: 'Match history', backTo: '/league' } },
                    { path: '/history/:id', lazy: pages.savedMatch, handle: { title: 'Match', backTo: '/history' } },
                    { path: '/crew/join/:code', lazy: pages.joinCrew, handle: { title: 'Crew invite', backTo: '/league?view=crew' } },
                    { path: '/crew/super/play', lazy: pages.superPlay, handle: { title: 'Super Computer', backTo: '/league?view=crew' } },
                    { path: '/cup/all-comers', lazy: pages.allComersCup, handle: { title: 'All-Comers Cup', backTo: '/league?tab=cups' } },
                    { path: '/gauntlet', lazy: pages.gauntlet, handle: { title: 'The Gauntlet', backTo: '/club' } },
                    { path: '/gauntlet/:ladder', lazy: pages.gauntletLadder, handle: { title: 'The Gauntlet', backTo: '/gauntlet' } },
                    { path: '/cup/all-comers/lineup', lazy: pages.allComersLineup, handle: { title: 'Cup line-up', backTo: '/cup/all-comers' } },
                    { path: '/cup/tie', lazy: pages.cupTie, handle: { title: 'Cup tie', backTo: '/league?tab=cups' } },
                    { path: '/cup/shootout', lazy: pages.cupShootout, handle: { title: 'Shoot-out', backTo: '/league?tab=cups' } },
                    { path: '/crew/clash/play', lazy: pages.clashPlay, handle: { title: 'Crew Clash', backTo: '/league?view=crew' } },
                    { path: '/challenge', lazy: pages.challenge, handle: { title: 'Daily challenge' } },
                    { path: '/chances', lazy: pages.chances, handle: { title: 'Big Chances' } },
                    { path: '/goals', lazy: pages.goals, handle: { title: 'Goals' } },
                    { path: '/pass', lazy: pages.pass, handle: { title: 'League Pass' } },
                    { path: '/album', lazy: pages.album, handle: { title: 'Album' } },
                    { path: '/settings', lazy: pages.settings, handle: { title: 'Settings' } },
                    { path: '/shop', lazy: pages.shop, handle: { title: 'Shop' } },
                    { path: '/club/look', lazy: pages.clubLook, handle: { title: 'Club look', backTo: '/club' } },
                    { path: '/stadium', lazy: pages.stadium, handle: { title: 'Your grounds', backTo: '/club' } },
                    { path: '/transfers', lazy: pages.transfers, handle: { title: 'Transfer list' } },
                    { path: '/signing', lazy: pages.signing, handle: { title: 'Star Signing' } },
                    { path: '/academy', lazy: pages.academy, handle: { title: 'Youth Academy', backTo: '/stadium?tab=grounds' } },
                    // The back button on a game goes to the arcade, wherever the game was opened from.
                    { path: '/arcade/:cabinet', lazy: pages.arcadePlay, handle: { title: 'Arcade', backTo: '/arcade' } },
                  ],
                },
              ],
            }],
          },
        ],
      },
      { path: '*', lazy: pages.notFound, handle: { title: 'Not found' } },
    ],
  },
])
