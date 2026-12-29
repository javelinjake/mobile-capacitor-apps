/** Every screen loads on demand, so three.js and the physics engine stay out of the first download. */
export const pages = {
  home: () => import('@/pages/HomePage').then(module => ({ Component: module.default })),
  starter: () => import('@/pages/StarterPage').then(module => ({ Component: module.default })),
  photo: () => import('@/pages/PhotoPage').then(module => ({ Component: module.default })),
  build: () => import('@/pages/BuildPage').then(module => ({ Component: module.default })),
  play: () => import('@/pages/PlayPage').then(module => ({ Component: module.default })),
  ready: () => import('@/pages/ReadyPage').then(module => ({ Component: module.default })),
  run: () => import('@/pages/RunPage').then(module => ({ Component: module.default })),
  replay: () => import('@/pages/ReplayPage').then(module => ({ Component: module.default })),
  results: () => import('@/pages/ResultsPage').then(module => ({ Component: module.default })),
  help: () => import('@/pages/HelpPage').then(module => ({ Component: module.default })),
  settings: () => import('@/pages/SettingsPage').then(module => ({ Component: module.default })),
  notFound: () => import('@/pages/NotFoundPage').then(module => ({ Component: module.default })),
}
