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
  home: () => import('@/pages/HomePage').then(m => ({ Component: m.HomePage })),
  notes: () => import('@/pages/NotesPage').then(m => ({ Component: m.NotesPage })),
  noteDetail: () => import('@/pages/NoteDetailPage').then(m => ({ Component: m.NoteDetailPage })),
  settings: () => import('@/pages/SettingsPage').then(m => ({ Component: m.SettingsPage })),
  notFound: () => import('@ld/app-kit/router').then(m => ({ Component: m.NotFoundScreen })),
}

export function preloadTabScreens() {
  const load = () => {
    void pages.home()
    void pages.notes()
    void pages.settings()
  }

  return afterFirstLoad(load)
}
