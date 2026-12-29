import { createBrowserRouter } from 'react-router'
import { pages } from './pages'

export const router = createBrowserRouter([
  { path: '/', lazy: pages.home, handle: { title: 'Garage' } },
  { path: '/starter', lazy: pages.starter, handle: { title: 'Choose a starter' } },
  { path: '/photo', lazy: pages.photo, handle: { title: 'Your own car' } },
  { path: '/build/:carId', lazy: pages.build, handle: { title: 'Build' } },
  { path: '/play', lazy: pages.play, handle: { title: 'Challenges' } },
  { path: '/ready/:challengeId', lazy: pages.ready, handle: { title: 'Ready' } },
  { path: '/run/:challengeId', lazy: pages.run, handle: { title: 'Drive' } },
  { path: '/replay/:runId', lazy: pages.replay, handle: { title: 'Replay' } },
  { path: '/results/:runId', lazy: pages.results, handle: { title: 'Results' } },
  { path: '/help', lazy: pages.help, handle: { title: 'Help' } },
  { path: '/settings', lazy: pages.settings, handle: { title: 'Settings' } },
  { path: '*', lazy: pages.notFound, handle: { title: 'Not found' } },
])
