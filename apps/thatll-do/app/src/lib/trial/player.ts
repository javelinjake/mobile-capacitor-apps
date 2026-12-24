import type { SessionUser } from '@ld/api-client'
import { createAppApi, createLiveAuthApi, createMockAuthApi, createSessionProfile } from '@ld/api-client'
import { createRuntimeEnv } from '@ld/app-kit'
import { createCredentialStorage, createKeyValueStorage, isNativePlatform } from '@ld/native'
import { mockPersistence } from '@ld/offline'
import { isMockBuild } from '@/lib/build'

/**
 * Who this phone is to the trial's server. There are no accounts to sign in to: somebody who starts a table or joins one
 * is given a session of their own then, and nobody else ever has one. On a phone it is kept in the Keychain or Keystore.
 */

export const { mockStorage } = mockPersistence({ dataMode: isMockBuild ? 'mock' : 'live', persist: import.meta.env.VITE_MOCK_PERSIST })

const { getEnvConfig } = createRuntimeEnv({ env: import.meta.env })

export const { getApi, onSessionLost } = createAppApi(() => {
  const isNative = isNativePlatform()
  return { baseUrl: getEnvConfig().VITE_API_URL, mode: isNative ? 'token' : 'cookie', tokenStorage: isNative ? createCredentialStorage() : undefined }
})

const auth = isMockBuild ? createMockAuthApi({ storage: mockStorage }) : createLiveAuthApi(getApi)
const profile = createSessionProfile(createKeyValueStorage('thatll-do-trial'))

let player: SessionUser | null | undefined

onSessionLost(() => {
  player = null
  void profile.clear()
})

/** The player, if this phone has ever been one. Works with no signal. */
export async function knownPlayer(): Promise<SessionUser | null> {
  player ??= await profile.read()
  return player
}

/** The player, made now if there is none. Needs a signal. */
export async function ensurePlayer(): Promise<SessionUser> {
  const known = await knownPlayer()
  if (known)
    return known
  // A session can outlive what the phone remembers of it, such as after its storage is cleared.
  player = await auth.getSession() ?? await auth.signInAnonymously()
  await profile.write(player)
  return player
}

/** Deletes everything the server has about them, and forgets who they were. */
export async function deletePlayer() {
  if (await knownPlayer())
    await auth.deleteAccount()
  player = null
  await profile.clear()
}
