import type { ApiClient } from './client'
import type { ApiClientOptions } from './types'
import { createApiClient } from './client'

export interface AppApi {
  /** The one client for the app, made on first use (after the runtime config has been read). */
  getApi: () => ApiClient
  /** The auth store registers here, so a 401 on any data request ends the session. Replaces the last handler. */
  onSessionLost: (handler: () => void) => void
}

/**
 * The app's api client, made lazily from `options()` the first time it is asked for. A 401 on an authenticated request
 * calls whatever handler was last given to `onSessionLost`, so the client can be made before the auth store exists.
 *
 * ```ts
 * export const { getApi, onSessionLost } = createAppApi(() => ({ baseUrl, mode: native ? 'token' : 'cookie', tokenStorage }))
 * ```
 */
export function createAppApi(options: () => Omit<ApiClientOptions, 'onUnauthorized'>): AppApi {
  let client: ApiClient | null = null
  let sessionLost: () => void = () => {}

  return {
    getApi() {
      client ??= createApiClient({ ...options(), onUnauthorized: () => sessionLost() })
      return client
    },
    onSessionLost(handler) {
      sessionLost = handler
    },
  }
}
