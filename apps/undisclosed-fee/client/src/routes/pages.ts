import { afterFirstLoad } from '@ld/utils/async/after-first-load'

/**
 * Every page loads on demand, so the first screen only downloads what it shows. The tab screens are also fetched when
 * the first screen has loaded and the browser is idle (`preloadTabScreens`), so switching tabs never waits on the network.
 */
export const pages = {
  login: () => import('../pages/LoginPage').then(m => ({ Component: m.LoginPage })),
  register: () => import('../pages/RegisterPage').then(m => ({ Component: m.RegisterPage })),
  forgotPassword: () => import('../pages/ForgotPasswordPage').then(m => ({ Component: m.ForgotPasswordPage })),
  resetPassword: () => import('../pages/ResetPasswordPage').then(m => ({ Component: m.ResetPasswordPage })),
  today: () => import('../pages/TodayPage').then(m => ({ Component: m.TodayPage })),
  play: () => import('../pages/PlayPage').then(m => ({ Component: m.PlayPage })),
  summary: () => import('../pages/SummaryPage').then(m => ({ Component: m.SummaryPage })),
  pastDays: () => import('../pages/PastDaysPage').then(m => ({ Component: m.PastDaysPage })),
  pastPlay: () => import('../pages/PastPlayPage').then(m => ({ Component: m.PastPlayPage })),
  pastLate: () => import('../pages/PastDayPage').then(m => ({ Component: m.PastLatePage })),
  pastDay: () => import('../pages/PastDayPage').then(m => ({ Component: m.PastDayPage })),
  report: () => import('../pages/ReportPage').then(m => ({ Component: m.ReportPage })),
  leagues: () => import('../pages/LeaguesPage').then(m => ({ Component: m.LeaguesPage })),
  newLeague: () => import('../pages/NewLeaguePage').then(m => ({ Component: m.NewLeaguePage })),
  join: () => import('../pages/JoinPage').then(m => ({ Component: m.JoinPage })),
  table: () => import('../pages/TablePage').then(m => ({ Component: m.TablePage })),
  members: () => import('../pages/MembersPage').then(m => ({ Component: m.MembersPage })),
  reveal: () => import('../pages/RevealPage').then(m => ({ Component: m.RevealPage })),
  profile: () => import('../pages/ProfilePage').then(m => ({ Component: m.ProfilePage })),
  howToPlay: () => import('../pages/HowToPlayPage').then(m => ({ Component: m.HowToPlayPage })),
  settings: () => import('../pages/SettingsPage').then(m => ({ Component: m.SettingsPage })),
  notFound: () => import('@ld/app-kit/router').then(m => ({ Component: m.NotFoundScreen })),
}

export function preloadTabScreens() {
  const load = () => {
    void pages.today()
    void pages.leagues()
    void pages.pastDays()
    void pages.profile()
    void pages.play()
  }

  return afterFirstLoad(load)
}
