/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** mock: the playtest build (playtest tools in Settings). live: the store build, which may not hold playtest code. */
  readonly VITE_DATA_MODE?: 'mock' | 'live'
  readonly VITE_ALLOW_MOCK_BUILD?: string
  /** `1` in the offline playtest build: the save stays on the phone between launches and Settings has playtest tools. */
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
  /** The public pages Settings links to (About). A production store release refuses to build without the first two. */
  readonly VITE_PRIVACY_URL?: string
  readonly VITE_TERMS_URL?: string
  readonly VITE_SUPPORT_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
