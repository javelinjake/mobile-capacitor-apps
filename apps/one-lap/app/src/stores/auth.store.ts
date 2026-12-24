import type { SessionUser } from '@ld/api-client'
import { createSessionProfile, isApiError } from '@ld/api-client'
import { readOnlineHint } from '@ld/native'
import { create } from 'zustand'
import { onSessionLost } from '@/lib/api/client'
import { authApi } from '@/lib/auth/auth-api'
import { preferenceStorage } from '@/lib/platform/storage'

/** Who this phone is, kept on it so the app opens with no signal. Never a token. */
const { read: readSessionProfile, write: writeSessionProfile, clear: clearSessionProfile } = createSessionProfile(preferenceStorage)

/**
 * Set while this phone has an account, and cleared only when it is deleted on purpose. Not a token, only "somebody was
 * here", so an account that has gone by itself can be told apart from a first launch, even after the app is closed on
 * the screen that says so.
 */
const HAD_SESSION_KEY = 'had-session'

interface AuthState {
  status: 'bootstrapping' | 'authenticated' | 'anonymous'
  userId: string | null
  /** The account this phone had could not be found again, and they have not yet said what to do. */
  restoreFailed: boolean
  bootstrap: () => Promise<void>
  /** An account for this phone. Nobody signs up: it is made on the first launch. */
  loginAsGuest: () => Promise<void>
  /** The server no longer knows this phone. Laps waiting to be sent stay on it. */
  expireSession: () => Promise<void>
  deleteAccount: () => Promise<void>
  /** Looks for the account again, for somebody whose signal let them down. */
  lookAgain: () => Promise<void>
  /** Gives the old account up and starts another. */
  startAfresh: () => Promise<void>
}

let bootstrapPromise: Promise<void> | null = null

/** A server that cannot be reached, or that is failing, says nothing about whether the account is there. */
function isUnreachable(error: unknown) {
  return error instanceof TypeError || (isApiError(error) && (error.status >= 500 || error.status === 0))
}

async function remember(user: SessionUser) {
  await writeSessionProfile(user)
  await preferenceStorage.set(HAD_SESSION_KEY, '1')
}

export const useAuthStore = create<AuthState>((set, get) => {
  async function become(user: SessionUser) {
    await remember(user)
    bootstrapPromise = Promise.resolve()
    set({ status: 'authenticated', userId: user.id, restoreFailed: false })
  }

  async function leave(why: 'chosen' | 'lost') {
    const hadSession = why === 'lost' && ((await readSessionProfile()) !== null || (await preferenceStorage.get(HAD_SESSION_KEY)) === '1')
    await clearSessionProfile()
    if (why === 'chosen')
      await preferenceStorage.remove(HAD_SESSION_KEY)
    bootstrapPromise = Promise.resolve()
    set({ status: 'anonymous', userId: null, restoreFailed: hadSession })
  }

  async function find() {
    const cached = await readSessionProfile()
    const online = await readOnlineHint()
    if (!online && cached) {
      set({ status: 'authenticated', userId: cached.id })
      return
    }
    try {
      const user = await authApi.getSession()
      await (user ? become(user) : leave('lost'))
    }
    catch (error) {
      if (cached && (isUnreachable(error) || !online))
        set({ status: 'authenticated', userId: cached.id })
      else
        await leave('lost')
    }
  }

  return {
    status: 'bootstrapping',
    userId: null,
    restoreFailed: false,
    bootstrap: () => {
      bootstrapPromise ??= find()
      return bootstrapPromise
    },
    loginAsGuest: async () => become(await authApi.signInAnonymously()),
    expireSession: async () => {
      if (get().status !== 'authenticated')
        return
      await leave('lost')
    },
    deleteAccount: async () => {
      await authApi.deleteAccount()
      await leave('chosen')
    },
    lookAgain: find,
    startAfresh: async () => {
      // Lets go of whatever the old account left behind. The server may not know it any more, which is fine.
      await authApi.signOut().catch(() => undefined)
      await preferenceStorage.remove(HAD_SESSION_KEY)
      set({ restoreFailed: false })
    },
  }
})

onSessionLost(() => {
  void useAuthStore.getState().expireSession()
})
