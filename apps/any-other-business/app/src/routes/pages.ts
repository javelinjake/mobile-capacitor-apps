import { afterFirstLoad } from '@ld/utils/async/after-first-load'

/**
 * Every screen but the title, so the first download is only what the title needs. They are all fetched before anybody
 * is likely to want them, so opening one never waits on the network. In the store apps they are already on the phone.
 */
export const pages = {
  ballot: () => import('@/pages/BallotPage').then(page => ({ Component: page.BallotPage })),
  endings: () => import('@/pages/EndingsPage').then(page => ({ Component: page.EndingsPage })),
  meeting: () => import('@/pages/MeetingPage').then(page => ({ Component: page.MeetingPage })),
  regulars: () => import('@/pages/RegularsPage').then(page => ({ Component: page.RegularsPage })),
  settings: () => import('@/pages/SettingsPage').then(page => ({ Component: page.SettingsPage })),
}

// One that fails is asked for again when it is opened.
function fetchNow(load: () => Promise<unknown>) {
  void load().catch(() => {})
}

/** The meeting at once, because it is the next thing anybody opens, and the rest when the phone has nothing better to do. */
export function preloadPages() {
  fetchNow(pages.meeting)
  return afterFirstLoad(() => Object.values(pages).forEach(fetchNow))
}
