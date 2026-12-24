/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BUILD_TARGET?: 'web' | 'native'
  /** `package.json` version, set by config-vite. */
  readonly VITE_APP_VERSION: string
  /** Native build number when built with `BUILD_NUMBER` set, otherwise empty. */
  readonly VITE_APP_BUILD: string
}
