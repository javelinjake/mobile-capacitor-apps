/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** mock: development, tests and the playtest build (a pretend shop, advert and trial table). live: the store build. */
  readonly VITE_DATA_MODE?: 'mock' | 'live'
  readonly VITE_ALLOW_MOCK_BUILD?: string
  /** `1` in the offline playtest build: Settings has playtest tools, and the pretend table is kept on the phone. */
  readonly VITE_MOCK_PERSIST?: string
  readonly VITE_BUILD_TARGET?: 'web' | 'native'
  readonly VITE_PWA_DEV?: string
  /** Where the api is. Empty on the web, where it is on the same address. */
  readonly VITE_API_URL?: string
  /** `package.json` version, set by config-vite. */
  readonly VITE_APP_VERSION: string
  /** Native build number when built by the release script (`BUILD_NUMBER`), otherwise empty. */
  readonly VITE_APP_BUILD: string
  /** `version+build`, the release name crash reports and source maps share. */
  readonly VITE_APP_RELEASE: string
  /** dev / staging / prod for native builds; the Vercel environment for the web. */
  readonly VITE_APP_ENV: string
  /** RevenueCat public SDK keys. Without one nothing is for sale. */
  readonly VITE_REVENUECAT_IOS_KEY?: string
  readonly VITE_REVENUECAT_ANDROID_KEY?: string
  /** AdMob rewarded ad unit ids (public). Without one the neighbour always goes for nothing. */
  readonly VITE_ADMOB_REWARDED_IOS?: string
  readonly VITE_ADMOB_REWARDED_ANDROID?: string
  /** Anonymous counts and crash reports. Without a key its switch is not shown and nothing is ever sent. */
  readonly VITE_POSTHOG_KEY?: string
  readonly VITE_SENTRY_DSN?: string
  /** The public pages Settings links to. A production store release refuses to build without the first two. */
  readonly VITE_PRIVACY_URL?: string
  readonly VITE_TERMS_URL?: string
  readonly VITE_SUPPORT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
