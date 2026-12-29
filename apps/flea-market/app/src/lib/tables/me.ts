import type { SessionUser } from '@ld/api-client'
import { createSessionProfile } from '@ld/api-client'
import { useSyncExternalStore } from 'react'
import { onSessionLost } from '@/lib/api/client'
import { authApi } from '@/lib/auth/auth-api'
import { preferenceStorage } from '@/lib/platform/storage'

/**
 * Who this phone is to the server. Nobody at all until they start or join a table: that makes a guest, and it is the
 * only time the game signs anybody in. The profile kept here is only so it opens with no signal. The session is a cookie
 * on the web and in the Keychain or Keystore on a phone.
 */
const profile = createSessionProfile(preferenceStorage)
const listeners = new Set<() => void>()
let me: SessionUser | null = null

function show(next: SessionUser | null) {
  me = next
  listeners.forEach(listener => listener())
}

export const getMe = () => me

export function onMe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useMe = () => useSyncExternalStore(onMe, getMe)

/** Reads who this phone was, once, when the app opens. */
export async function loadMe() {
  show(await profile.read())
}

/** Makes a guest, or finds the one there is. */
export async function signInForTables(): Promise<SessionUser> {
  if (me)
    return me
  const user = await authApi.getSession() ?? await authApi.signInAnonymously()
  await profile.write(user)
  show(user)
  return user
}

export async function forgetMe() {
  show(null)
  await profile.clear()
}

/** The server no longer knows this phone, such as after a month away. It can join again with the code. */
onSessionLost(() => void forgetMe())

/** Deletes the guest, their name at every table and their Sundays. The game on the phone is not touched. */
export async function deleteMe() {
  await authApi.deleteAccount()
  await forgetMe()
}
