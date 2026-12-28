import { afterFirstLoad } from '@ld/utils/async/after-first-load'

/** Every page loads on demand. The ones a day is made of are fetched as soon as the first screen is up and the phone is idle. */
export const pages = {
  home: () => import('@/pages/HomePage').then(m => ({ Component: m.HomePage })),
  drive: () => import('@/pages/DrivePage').then(m => ({ Component: m.DrivePage })),
  levels: () => import('@/pages/LevelsPage').then(m => ({ Component: m.LevelsPage })),
  table: () => import('@/pages/TablePage').then(m => ({ Component: m.TablePage })),
  week: () => import('@/pages/WeekPage').then(m => ({ Component: m.WeekPage })),
  groups: () => import('@/pages/GroupsPage').then(m => ({ Component: m.GroupsPage })),
  join: () => import('@/pages/JoinPage').then(m => ({ Component: m.JoinPage })),
  past: () => import('@/pages/PastPage').then(m => ({ Component: m.PastPage })),
  corners: () => import('@/pages/CornersPage').then(m => ({ Component: m.CornersPage })),
  garage: () => import('@/pages/GaragePage').then(m => ({ Component: m.GaragePage })),
  season: () => import('@/pages/SeasonPage').then(m => ({ Component: m.SeasonPage })),
  share: () => import('@/pages/SharePage').then(m => ({ Component: m.SharePage })),
  sharedLap: () => import('@/pages/SharedLapPage').then(m => ({ Component: m.SharedLapPage })),
  settings: () => import('@/pages/SettingsPage').then(m => ({ Component: m.SettingsPage })),
  privacy: () => import('@/pages/PrivacyPage').then(m => ({ Component: m.PrivacyPage })),
  notFound: () => import('@ld/app-kit/router').then(m => ({ Component: m.NotFoundScreen })),
}

/** So a lap, and what comes after it, never waits on a signal. */
export function preloadDrive() {
  return afterFirstLoad(() => {
    void pages.drive()
    void pages.levels()
    void pages.table()
    void pages.share()
    void pages.week()
  })
}
