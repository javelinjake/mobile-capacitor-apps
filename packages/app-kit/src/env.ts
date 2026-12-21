import { isNativeApiUrl } from '@ld/utils/url/native-api-url'

export type DataMode = 'mock' | 'live'

/** The build-time values the runtime config reads: pass the app's `import.meta.env`. */
export interface AppBuildEnv {
  readonly DEV: boolean
  readonly PROD: boolean
  readonly VITE_DATA_MODE?: string
  readonly VITE_BUILD_TARGET?: string
  readonly VITE_ALLOW_MOCK_BUILD?: string
  readonly VITE_API_URL?: string
  readonly VITE_FRONTEND_URL?: string
}

export interface AppRuntimeConfig {
  /** Empty on the web: the app calls `/api` on its own origin and the host forwards it. Required on native. */
  VITE_API_URL: string
  VITE_FRONTEND_URL: string
}

export interface RuntimeEnvOptions {
  env: AppBuildEnv
  /** What `/config.js` set on a web build. Defaults to `window.__APP_CONFIG__`. */
  runtime?: () => Partial<AppRuntimeConfig> | undefined
  /** The page's own origin. Defaults to `window.location.origin`. */
  origin?: () => string
}

export interface RuntimeEnv {
  /**
   * `mock` runs the app against an in-memory backend (development, tests, Lighthouse). `live` talks to the api app.
   * A release build must be `live`: `config-vite` refuses to build otherwise unless `VITE_ALLOW_MOCK_BUILD=1`.
   */
  getDataMode: () => DataMode
  /** Reads and checks the config. Throws a message for the person deploying when it is wrong. */
  validateEnv: () => AppRuntimeConfig
  /** The checked config, read once. */
  getEnvConfig: () => AppRuntimeConfig
  /**
   * The public origin of the web app. Used for links in emails, which open the app through a Universal or App Link.
   * A native build gets it from `hostname` in `app.meta.ts` (see `config-vite`): its own origin is `localhost`.
   */
  getFrontendOrigin: () => string
}

function pickValue(runtimeValue: string | undefined, buildValue: string | undefined): string {
  return runtimeValue?.trim() || (buildValue?.trim() ?? '')
}

const trimSlashes = (url: string) => url.replace(/\/+$/, '')

/**
 * An app's runtime config. Web builds can override the URLs at runtime via `/config.js`; native bundles only see
 * build-time values. The data mode is never overridable at runtime.
 *
 * ```ts
 * export const { getDataMode, validateEnv, getEnvConfig, getFrontendOrigin } = createRuntimeEnv({ env: import.meta.env })
 * ```
 */
export function createRuntimeEnv(options: RuntimeEnvOptions): RuntimeEnv {
  const { env } = options
  const runtime = options.runtime ?? (() => (globalThis as { __APP_CONFIG__?: Partial<AppRuntimeConfig> }).__APP_CONFIG__)
  const origin = options.origin ?? (() => globalThis.location.origin)
  let cached: AppRuntimeConfig | null = null

  function readRuntimeConfig(): AppRuntimeConfig {
    const values = env.DEV || env.VITE_BUILD_TARGET === 'native' ? {} : (runtime() ?? {})
    return {
      VITE_API_URL: trimSlashes(pickValue(values.VITE_API_URL, env.VITE_API_URL)),
      VITE_FRONTEND_URL: trimSlashes(pickValue(values.VITE_FRONTEND_URL, env.VITE_FRONTEND_URL)),
    }
  }

  function getDataMode(): DataMode {
    const raw = env.VITE_DATA_MODE?.trim()
    if (!raw) {
      if (env.DEV)
        return 'mock'
      throw new Error('VITE_DATA_MODE is not set. Use "live" for a real build.')
    }
    if (raw !== 'mock' && raw !== 'live')
      throw new Error(`VITE_DATA_MODE must be "mock" or "live", not "${raw}".`)
    if (raw === 'mock' && env.PROD && env.VITE_ALLOW_MOCK_BUILD !== '1')
      throw new Error('A production build cannot use mock data.')
    return raw
  }

  function validateEnv(): AppRuntimeConfig {
    const config = readRuntimeConfig()
    // https, or http to this machine for a dev build (the simulator, or a phone on USB with `adb reverse`).
    if (getDataMode() === 'live' && env.VITE_BUILD_TARGET === 'native' && !isNativeApiUrl(config.VITE_API_URL))
      throw new Error('Native builds need VITE_API_URL set to the https address of the api app (or http://localhost for a dev build). See .env.example.')
    return config
  }

  function getEnvConfig(): AppRuntimeConfig {
    cached ??= validateEnv()
    return cached
  }

  return {
    getDataMode,
    validateEnv,
    getEnvConfig,
    getFrontendOrigin: () => getEnvConfig().VITE_FRONTEND_URL || origin(),
  }
}
