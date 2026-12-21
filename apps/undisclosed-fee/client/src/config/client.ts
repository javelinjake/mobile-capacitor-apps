import type { TabBarItem } from '@ld/mobile-ui'
import type { ContentBundle, Edition, GameConfig } from '@ld/undisclosed-fee-core'
import type { Sport, SportTheme } from './sport'
import { SPORTS } from './sport'

/** What the game reads of an app's `app.meta.ts`. */
export interface ClientMeta {
  name: string
  /** Production web origin without the scheme, or empty until there is one. */
  hostname: string
  auth: { emailPassword: boolean, anonymous: boolean, apple: boolean, google: boolean }
  capabilities: { push?: boolean, ota?: boolean }
}

/**
 * Everything that makes one sport's app differ from another's. An app passes it to `startClient` from its `main.tsx`;
 * the screens, hooks and the mock read it here and nowhere else.
 */
export interface ClientSetup {
  /** The app's folder name under `apps/`. Names what the app keeps on the device, so never change it once released. */
  slug: string
  meta: ClientMeta
  edition: Edition
  /**
   * The seed content for mock mode (development, tests, the offline playtest build). It holds every answer, so a live
   * build passes `null`, behind a build-time constant, and never bundles it.
   */
  loadSeed: (() => Promise<ContentBundle>) | null
}

let current: ClientSetup | null = null

export function setupClient(setup: ClientSetup) {
  if (!(setup.edition.id in SPORTS))
    throw new Error(`No ball or accent for "${setup.edition.id}". Add it to SPORTS in the client's config/sport.ts.`)
  current = setup
}

/** Read when something is drawn or called, never while a module loads: modules load before `startClient` runs. */
export function clientSetup(): ClientSetup {
  if (!current)
    throw new Error('The game was used before startClient() ran.')
  return current
}

export const appMeta = (): ClientMeta => clientSetup().meta
export const authMethods = () => clientSetup().meta.auth
export const edition = (): Edition => clientSetup().edition
export const sport = (): Sport => clientSetup().edition.id as Sport
export const sportTheme = (): SportTheme => SPORTS[sport()]

/** The numbers and words the screens preview with. The api's own config decides every outcome. */
export const gameConfig = (): GameConfig => clientSetup().edition.config

/** Where a signed-in player lands. */
export const DEFAULT_ROUTE = '/today'

export const tabItems: TabBarItem[] = [
  { to: '/today', label: 'Today' },
  { to: '/leagues', label: 'Leagues' },
  { to: '/past', label: 'Past days' },
  { to: '/profile', label: 'Profile' },
]
