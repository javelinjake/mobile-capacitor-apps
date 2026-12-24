/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** mock: development, tests and the playtest build (pretend ads and purchase). live: the store build. */
  readonly VITE_DATA_MODE?: 'mock' | 'live'
  readonly VITE_ALLOW_MOCK_BUILD?: string
  /** `1` in the offline playtest build: Settings has playtest tools. */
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
  /** RevenueCat public SDK keys. Without one the purchase is not offered. */
  readonly VITE_REVENUECAT_IOS_KEY?: string
  readonly VITE_REVENUECAT_ANDROID_KEY?: string
  /** AdMob units: the ad after a wedding, and the one watched for another hint. Without one that ad is not shown. */
  readonly VITE_ADMOB_INTERSTITIAL_IOS?: string
  readonly VITE_ADMOB_INTERSTITIAL_ANDROID?: string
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
