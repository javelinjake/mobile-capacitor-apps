/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** mock: development, tests and the playtest build (a pretend shop). live: the store build. */
  readonly VITE_DATA_MODE?: 'mock' | 'live'
  readonly VITE_ALLOW_MOCK_BUILD?: string
  readonly VITE_MOCK_PERSIST?: string
  readonly VITE_BUILD_TARGET?: 'web' | 'native'
  readonly VITE_PWA_DEV?: string
  /** `package.json` version, set by config-vite. */
  readonly VITE_APP_VERSION: string
  /** Native build number when built by the release script (`BUILD_NUMBER`), otherwise empty. */
  readonly VITE_APP_BUILD: string
  /** `version+build`, the release name crash reports and source maps share. */
  readonly VITE_APP_RELEASE: string
  /** dev / staging / prod for native builds; the Vercel environment for the web. */
  readonly VITE_APP_ENV: string
  /** RevenueCat public SDK keys. A live build for phones needs both. */
  readonly VITE_REVENUECAT_IOS_KEY?: string
  readonly VITE_REVENUECAT_ANDROID_KEY?: string
  /** Anonymous counts. Without a key the switch isn't shown and nothing is ever sent. */
  readonly VITE_POSTHOG_KEY?: string
  /** The public pages Settings links to. A production store release refuses to build without the first two. */
  readonly VITE_PRIVACY_URL?: string
  readonly VITE_TERMS_URL?: string
  readonly VITE_SUPPORT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
