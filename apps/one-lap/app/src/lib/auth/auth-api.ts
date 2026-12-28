import type { AuthApi } from '@ld/api-client'
import { createLiveAuthApi, createMockAuthApi } from '@ld/api-client'
import { getApi } from '@/lib/api/client'
import { MOCK_WORLD_KEY, mockStorage } from '@/lib/platform/mock-storage'

export type { AuthApi } from '@ld/api-client'

/** The pretend server's half: deleting the account takes everything it was holding with it. */
function createPretendAuthApi(): AuthApi {
  const api = createMockAuthApi({ storage: mockStorage })
  return {
    ...api,
    async deleteAccount() {
      await api.deleteAccount()
      mockStorage().removeItem(MOCK_WORLD_KEY)
    },
  }
}

/**
 * Who this phone is. `live` talks to the api app; `mock` is on the phone, so the app runs with nothing else started. A
 * compile-time constant, so a build carries only one.
 */
export const authApi = import.meta.env.VITE_DATA_MODE === 'live' ? createLiveAuthApi(getApi) : createPretendAuthApi()
