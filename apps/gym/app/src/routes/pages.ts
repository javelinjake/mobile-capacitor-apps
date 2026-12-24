import { afterFirstLoad } from '@ld/utils/async/after-first-load'

/**
 * Screens off the logging path load on demand, so the first download is only the welcome and what a workout needs, start to finish. They are all
 * fetched once the first screen has settled, so opening one later never waits on the network.
 */
export const pages = {
  about: () => import('@/pages/AboutPage').then(m => ({ Component: m.AboutPage })),
  backup: () => import('@/pages/BackupPage').then(m => ({ Component: m.BackupPage })),
  exerciseProgress: () => import('@/pages/ExerciseProgressPage').then(m => ({ Component: m.ExerciseProgressPage })),
  finder: () => import('@/pages/FinderPage').then(m => ({ Component: m.FinderPage })),
  guide: () => import('@/pages/GuidePage').then(m => ({ Component: m.GuidePage })),
  kit: () => import('@/pages/KitPage').then(m => ({ Component: m.KitPage })),
  library: () => import('@/pages/LibraryPage').then(m => ({ Component: m.LibraryPage })),
  libraryDetail: () => import('@/pages/LibraryDetailPage').then(m => ({ Component: m.LibraryDetailPage })),
  preview: () => import('@/pages/PreviewPage').then(m => ({ Component: m.PreviewPage })),
  programme: () => import('@/pages/ProgrammePage').then(m => ({ Component: m.ProgrammePage })),
  programmes: () => import('@/pages/ProgrammesPage').then(m => ({ Component: m.ProgrammesPage })),
  progress: () => import('@/pages/ProgressPage').then(m => ({ Component: m.ProgressPage })),
  roundUp: () => import('@/pages/RoundUpPage').then(m => ({ Component: m.RoundUpPage })),
  settings: () => import('@/pages/SettingsPage').then(m => ({ Component: m.SettingsPage })),
}

export function preloadPages() {
  return afterFirstLoad(() => {
    // One that fails is asked for again when it is opened.
    for (const load of Object.values(pages))
      void load().catch(() => {})
  })
}
