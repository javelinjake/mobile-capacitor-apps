import { createAppApi } from '@ld/api-client'
import { isNativePlatform } from '@ld/native'
import { getEnvConfig } from '../../config/env.config'
import { credentialStorage } from '../platform/storage'

/**
 * One client for the app. Web: the session cookie, calls go to `/api` on this origin. Native: the session token is
 * kept in the Keychain or Keystore and sent as a bearer token to the absolute API address. The auth store registers
 * with `onSessionLost`, so a 401 on any data request ends the session.
 */
export const { getApi, onSessionLost } = createAppApi(() => {
  const native = isNativePlatform()
  return { baseUrl: getEnvConfig().VITE_API_URL, mode: native ? 'token' : 'cookie', tokenStorage: native ? credentialStorage : undefined }
})
