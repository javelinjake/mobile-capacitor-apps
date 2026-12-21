import type { SessionUser } from '@ld/api-client'
import { createSessionProfile, isApiError } from '@ld/api-client'
import { readOnlineHint } from '@ld/native'
import { create } from 'zustand'
import { runBeforeUserSwitch, UnsentGuestWritesError, whileSwitchingUser } from '@/app/switch-hooks'
import { onSessionLost } from '@/lib/api/client'
import { authApi } from '@/lib/auth/auth-api'
import { preferenceStorage } from '@/lib/platform/storage'

/** The signed-in person, cached on the device so the app opens signed in while offline. Never a token. */
const { read: readSessionProfile, write: writeSessionProfile, clear: clearSessionProfile } = createSessionProfile(preferenceStorage)

/**
 * Set while this device has a session, and cleared only when the person signs out or deletes on purpose. It is not a
 * token, only "someone was signed in here", so a session that ends by itself (expired, rejected) can be told apart
 * from a first launch even after the app is killed on the screen that says so.
 */
const HAD_SESSION_KEY = 'had-session'

interface AuthState {
  status: 'bootstrapping' | 'authenticated' | 'anonymous'
  user: SessionUser | null
  userId: string | null
  /**
   * A session this device had could not be restored, and the person has not yet chosen what to do. A new guest would
   * start empty, so the app says so first instead of starting one without a word.
   */
  restoreFailed: boolean
  bootstrap: () => Promise<void>
  /** Email and password. A guest who signs in carries their data into the account (done by the server). */
  login: (email: string, password: string) => Promise<void>
  /** A guest account, created on first launch so people can start without an account. */
  loginAsGuest: () => Promise<void>
  logout: () => Promise<void>
  /** The server rejected the session. Drops it locally; queued writes stay with this user's outbox. */
  expireSession: () => Promise<void>
  deleteAccount: () => Promise<void>
  /** The person chose to start again after a session could not be restored. */
  startAfresh: () => Promise<void>
}

let bootstrapPromise: Promise<void> | null = null

/** A server that cannot be reached, or that is failing, says nothing about whether the session is valid. */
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
    set({ status: 'authenticated', user, userId: user.id, restoreFailed: false })
  }

  /**
   * `chosen` is the person signing out or deleting: the next start is a fresh one, as on a new phone. `lost` is a
   * session that ended by itself; if this device had one, the person is told before anything new is made.
   */
  async function leave(why: 'chosen' | 'lost') {
    const hadSession = why === 'lost' && ((await readSessionProfile()) !== null || (await preferenceStorage.get(HAD_SESSION_KEY)) === '1')
    await clearSessionProfile()
    if (why === 'chosen')
      await preferenceStorage.remove(HAD_SESSION_KEY)
    bootstrapPromise = Promise.resolve()
    set({ status: 'anonymous', user: null, userId: null, restoreFailed: hadSession })
  }

  return {
    status: 'bootstrapping',
    user: null,
    userId: null,
    restoreFailed: false,
    bootstrap: () => {
      if (!bootstrapPromise) {
        bootstrapPromise = (async () => {
          const cached = await readSessionProfile()
          const online = await readOnlineHint()

          if (!online && cached) {
            set({ status: 'authenticated', user: cached, userId: cached.id })
            return
          }

          try {
            const user = await authApi.getSession()
            if (user) {
              await remember(user)
              set({ status: 'authenticated', user, userId: user.id })
              return
            }
            await leave('lost')
          }
          catch (error) {
            if (cached && (isUnreachable(error) || !online)) {
              set({ status: 'authenticated', user: cached, userId: cached.id })
              return
            }
            await leave('lost')
          }
        })()
      }

      return bootstrapPromise
    },
    login: async (email, password) => {
      // A guest's queued writes go first: once the server merges the guest into the account, any left would never
      // be sent. If some cannot go now (offline, the server failing), stop and say so rather than lose them.
      if (get().user?.isAnonymous) {
        const unsent = await runBeforeUserSwitch()
        if (unsent > 0)
          throw new UnsentGuestWritesError(unsent)
      }
      // While the credentials change, no outbox sends anything: it would go out under the new session.
      await whileSwitchingUser(async () => become(await authApi.signInWithEmail(email, password)))
    },
    loginAsGuest: async () => {
      await become(await authApi.signInAnonymously())
    },
    logout: async () => {
      await whileSwitchingUser(async () => {
        try {
          await authApi.signOut()
        }
        catch {
          // The local session still ends. Pending writes stay in this user's outbox.
        }
        await leave('chosen')
      })
    },
    expireSession: async () => {
      try {
        await authApi.signOut()
      }
      catch {
        // The session is already rejected.
      }
      await leave('lost')
    },
    deleteAccount: async () => {
      await authApi.deleteAccount()
      await leave('chosen')
    },
    startAfresh: async () => {
      await preferenceStorage.remove(HAD_SESSION_KEY)
      set({ restoreFailed: false })
    },
  }
})

onSessionLost(() => {
  void useAuthStore.getState().expireSession()
})
