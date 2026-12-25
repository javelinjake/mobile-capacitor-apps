import type { SessionUser } from '@ld/api-client'
import { createSessionProfile } from '@ld/api-client'
import { useSyncExternalStore } from 'react'
import { onSessionLost } from '@/lib/api/client'
import { authApi } from '@/lib/auth/auth-api'
import { preferenceStorage } from '@/lib/platform/storage'

/**
 * Who this phone is to the server. Nobody at all until a starter is taken home: that makes a guest, and it is the only
 * time the game signs anybody in. The profile kept here is only so it opens with no signal. The session is a cookie on
 * the web and in the Keychain or Keystore on a phone.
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

async function remember(user: SessionUser) {
  await profile.write(user)
  show(user)
  return user
}

/** Whoever this phone still has a session for, without making anybody new. A reinstalled iPhone app often has one. */
export async function findMe(): Promise<SessionUser | null> {
  const user = me ?? await authApi.getSession()
  return user && !me ? remember(user) : user
}

/** Makes a guest, or finds the one there is. */
export async function signIn(): Promise<SessionUser> {
  return await findMe() ?? remember(await authApi.signInAnonymously())
}

export async function forgetMe() {
  show(null)
  await profile.clear()
}

/** The server no longer knows this phone. He carries on in his jar, but he has lost touch with his family. */
onSessionLost(() => void forgetMe())

/** Deletes the guest and everything the server had. The jar stays in the family tree with nobody's name on it. */
export async function deleteMe() {
  await authApi.deleteAccount()
  await forgetMe()
}
