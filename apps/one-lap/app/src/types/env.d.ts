/// <reference types="vite/client" />

interface AppRuntimeConfig {
  VITE_API_URL?: string
  VITE_FRONTEND_URL?: string
}

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  readonly VITE_FRONTEND_URL?: string
  readonly VITE_DATA_MODE?: 'mock' | 'live'
  readonly VITE_ALLOW_MOCK_BUILD?: string
  /** '1' in the offline playtest build: the mock keeps its data in localStorage, so it survives a relaunch. */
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
  /** Sentry DSN (public). Crash reports are offered only when set. */
  readonly VITE_SENTRY_DSN?: string
  /** PostHog project key (public). Anonymous counts are offered only when set, and off until allowed. */
  readonly VITE_POSTHOG_KEY?: string
  /** RevenueCat's public keys, one for each store. Without the one for this phone, seasons are not on sale. */
  readonly VITE_REVENUECAT_IOS_KEY?: string
  readonly VITE_REVENUECAT_ANDROID_KEY?: string
  /** The public pages Settings links to (About). A production store release refuses to build without the first two. */
  readonly VITE_PRIVACY_URL?: string
  readonly VITE_TERMS_URL?: string
  readonly VITE_SUPPORT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare global {
  interface Window {
    __APP_CONFIG__?: AppRuntimeConfig
  }
}

export {}
