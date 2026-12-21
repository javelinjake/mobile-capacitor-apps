import { afterFirstLoad } from '@ld/utils/async/after-first-load'

/**
 * Every page loads on demand, so the first screen only downloads what it shows. The tab screens are also fetched when
 * the first screen has loaded and the browser is idle (`preloadTabScreens`), so switching tabs never waits on the network.
 */
export const pages = {
  login: () => import('@/pages/LoginPage').then(m => ({ Component: m.LoginPage })),
  register: () => import('@/pages/RegisterPage').then(m => ({ Component: m.RegisterPage })),
  forgotPassword: () => import('@/pages/ForgotPasswordPage').then(m => ({ Component: m.ForgotPasswordPage })),
  resetPassword: () => import('@/pages/ResetPasswordPage').then(m => ({ Component: m.ResetPasswordPage })),
  onboarding: () => import('@/pages/OnboardingPage').then(m => ({ Component: m.OnboardingPage })),
  club: () => import('@/pages/ClubPage').then(m => ({ Component: m.ClubPage })),
  goals: () => import('@/pages/GoalsPage').then(m => ({ Component: m.GoalsPage })),
  history: () => import('@/pages/HistoryPage').then(m => ({ Component: m.HistoryPage })),
  savedMatch: () => import('@/pages/SavedMatchPage').then(m => ({ Component: m.SavedMatchPage })),
  pass: () => import('@/pages/PassPage').then(m => ({ Component: m.PassPage })),
  album: () => import('@/pages/AlbumPage').then(m => ({ Component: m.AlbumPage })),
  arcade: () => import('@/pages/ArcadePage').then(m => ({ Component: m.ArcadePage })),
  arcadePlay: () => import('@/pages/ArcadePlayPage').then(m => ({ Component: m.ArcadePlayPage })),
  packs: () => import('@/pages/PacksPage').then(m => ({ Component: m.PacksPage })),
  squad: () => import('@/pages/SquadPage').then(m => ({ Component: m.SquadPage })),
  league: () => import('@/pages/LeaguePage').then(m => ({ Component: m.LeaguePage })),
  challenge: () => import('@/pages/ChallengePage').then(m => ({ Component: m.ChallengePage })),
  chances: () => import('@/pages/ChancesPage').then(m => ({ Component: m.ChancesPage })),
  match: () => import('@/pages/MatchPage').then(m => ({ Component: m.MatchPage })),
  team: () => import('@/pages/TeamPage').then(m => ({ Component: m.TeamPage })),
  joinCrew: () => import('@/pages/JoinCrewPage').then(m => ({ Component: m.JoinCrewPage })),
  superPlay: () => import('@/pages/SuperPlayPage').then(m => ({ Component: m.SuperPlayPage })),
  allComersLineup: () => import('@/pages/AllComersLineupPage').then(m => ({ Component: m.AllComersLineupPage })),
  cupShootout: () => import('@/pages/CupShootoutPage').then(m => ({ Component: m.CupShootoutPage })),
  allComersCup: () => import('@/pages/AllComersCupPage').then(m => ({ Component: m.AllComersCupPage })),
  gauntlet: () => import('@/pages/GauntletPage').then(m => ({ Component: m.GauntletPage })),
  gauntletLadder: () => import('@/pages/GauntletLadderPage').then(m => ({ Component: m.GauntletLadderPage })),
  cupTie: () => import('@/pages/CupTiePage').then(m => ({ Component: m.CupTiePage })),
  clashPlay: () => import('@/pages/ClashPlayPage').then(m => ({ Component: m.ClashPlayPage })),
  settings: () => import('@/pages/SettingsPage').then(m => ({ Component: m.SettingsPage })),
  shop: () => import('@/pages/ShopPage').then(m => ({ Component: m.ShopPage })),
  clubLook: () => import('@/pages/ClubLookPage').then(m => ({ Component: m.ClubLookPage })),
  stadium: () => import('@/pages/StadiumPage').then(m => ({ Component: m.StadiumPage })),
  transfers: () => import('@/pages/TransfersPage').then(m => ({ Component: m.TransfersPage })),
  signing: () => import('@/pages/SigningPage').then(m => ({ Component: m.SigningPage })),
  academy: () => import('@/pages/AcademyPage').then(m => ({ Component: m.AcademyPage })),
  notFound: () => import('@ld/app-kit/router').then(m => ({ Component: m.NotFoundScreen })),
}

export function preloadTabScreens() {
  const load = () => {
    void pages.club()
    void pages.packs()
    void pages.squad()
    void pages.arcade()
    void pages.league()
  }

  return afterFirstLoad(load)
}
