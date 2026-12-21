export type DataMode = 'mock' | 'live'

export interface AppRuntimeConfig {
  /** Where the room server is, for a live build: https://rooms.example.com. Public, like every VITE_ value. */
  VITE_ROOM_URL: string
  VITE_FRONTEND_URL: string
}

function pickValue(runtimeValue: string | undefined, buildValue: string | undefined): string {
  const runtime = runtimeValue?.trim()
  if (runtime)
    return runtime

  return buildValue?.trim() ?? ''
}

/**
 * Web builds can override the URLs at runtime via `/config.js`.
 * Native bundles only see build-time values. The data mode is never overridable at runtime.
 */
function readRuntimeConfig(): AppRuntimeConfig {
  const runtime = import.meta.env.DEV || import.meta.env.VITE_BUILD_TARGET === 'native'
    ? {}
    : (window.__APP_CONFIG__ ?? {})

  return {
    VITE_ROOM_URL: pickValue(runtime.VITE_ROOM_URL, import.meta.env.VITE_ROOM_URL).replace(/\/+$/, ''),
    VITE_FRONTEND_URL: pickValue(runtime.VITE_FRONTEND_URL, import.meta.env.VITE_FRONTEND_URL).replace(/\/+$/, ''),
  }
}

/**
 * `mock` runs a practice room in the browser with pretend players (development, tests, the offline playtest build).
 * `live` talks to the room server.
 * A release build must be `live`: `config-vite` refuses to build otherwise unless `VITE_ALLOW_MOCK_BUILD=1`.
 */
export function getDataMode(): DataMode {
  const raw = import.meta.env.VITE_DATA_MODE?.trim()

  if (!raw) {
    if (import.meta.env.DEV)
      return 'mock'
    throw new Error('VITE_DATA_MODE is not set. Use "live" for a real build.')
  }
  if (raw !== 'mock' && raw !== 'live')
    throw new Error(`VITE_DATA_MODE must be "mock" or "live", not "${raw}".`)
  if (raw === 'mock' && import.meta.env.PROD && import.meta.env.VITE_ALLOW_MOCK_BUILD !== '1')
    throw new Error('A production build cannot use mock data.')

  return raw
}

export function validateEnv(): AppRuntimeConfig {
  const config = readRuntimeConfig()
  const dataMode = getDataMode()

  if (dataMode === 'live' && !/^https?:\/\//.test(config.VITE_ROOM_URL))
    throw new Error('A live build needs VITE_ROOM_URL set to the address of the room server. See .env.example.')
  if (dataMode === 'live' && import.meta.env.VITE_BUILD_TARGET === 'native' && !/^https:\/\//.test(config.VITE_ROOM_URL))
    throw new Error('Native builds need VITE_ROOM_URL to be an https address.')

  return config
}

let cachedConfig: AppRuntimeConfig | null = null

export function getEnvConfig(): AppRuntimeConfig {
  if (!cachedConfig)
    cachedConfig = validateEnv()

  return cachedConfig
}

/**
 * The public origin of the web app, for the room invite link, which opens the app through a Universal or App Link.
 * A native build gets it from `hostname` in `app.meta.ts` (see `config-vite`): its own origin is `localhost`.
 */
export function getFrontendOrigin() {
  return getEnvConfig().VITE_FRONTEND_URL || window.location.origin
}
