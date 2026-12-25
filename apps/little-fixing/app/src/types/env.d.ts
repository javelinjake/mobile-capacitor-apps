/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BUILD_TARGET?: 'web' | 'native'
  /** `package.json` version, set by config-vite. */
  readonly VITE_APP_VERSION: string
  /** Native build number when built with `BUILD_NUMBER` set, otherwise empty. */
  readonly VITE_APP_BUILD: string
  /** RevenueCat's public keys. Without the one for this phone, the ticket is not for sale. */
  readonly VITE_REVENUECAT_IOS_KEY?: string
  readonly VITE_REVENUECAT_ANDROID_KEY?: string
  /** PostHog's public project key. Without it the game never asks to count anything, and never does. */
  readonly VITE_POSTHOG_KEY?: string
  /** Where the counts go. PostHog's servers in Europe unless this says otherwise. */
  readonly VITE_POSTHOG_HOST?: string
  /** The privacy, terms and help pages. Each has a link in Settings once it is set, and the stores ask for the first. */
  readonly VITE_PRIVACY_URL?: string
  readonly VITE_TERMS_URL?: string
  readonly VITE_SUPPORT_URL?: string
}
