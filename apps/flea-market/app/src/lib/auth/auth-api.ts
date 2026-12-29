import { createLiveAuthApi, createMockAuthApi } from '@ld/api-client'
import { getApi } from '@/lib/api/client'
import { mockStorage } from '@/lib/platform/mock-storage'

export type { AuthApi } from '@ld/api-client'

/**
 * Sign-in. `live` talks to the api app; `mock` is in memory, so the app runs with nothing else started (any email
 * signs in with any password: see `createMockAuthApi`). A compile-time constant, so a build carries only one.
 */
export const authApi = import.meta.env.VITE_DATA_MODE === 'live' ? createLiveAuthApi(getApi) : createMockAuthApi({ storage: mockStorage })
