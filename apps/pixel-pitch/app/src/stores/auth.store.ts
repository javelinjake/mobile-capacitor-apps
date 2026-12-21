import type { SessionUser } from '@ld/api-client'
import type { SocialProvider } from '@/lib/auth/social'
import { createSessionProfile, isApiError } from '@ld/api-client'
import { readOnlineHint } from '@ld/native'
import { signInWith } from '@ld/native/social'
import { create } from 'zustand'
import { onSessionLost } from '@/lib/api/client'
import { authApi } from '@/lib/auth/auth-api'
import { socialConfig } from '@/lib/auth/social'
import { preferenceStorage } from '@/lib/platform/storage'

/** The signed-in player, cached on the device so the app opens signed in while offline. Never a token. */
const { read: readSessionProfile, write: writeSessionProfile, clear: clearSessionProfile } = createSessionProfile(preferenceStorage)

/**
 * Set while this device has a session, and cleared only when the player signs out or deletes on purpose. It is not a
 * token, only "someone played here", so a session that ends by itself (expired, rejected) can be told apart from a
 * first launch even after the app is killed on the screen that says so.
 */
const HAD_SESSION_KEY = 'had-session'

interface AuthState {
  status: 'bootstrapping' | 'authenticated' | 'anonymous'
  user: SessionUser | null
  userId: string | null
  /**
   * A session this device had could not be restored, and the player has not yet chosen what to do. A new guest would
   * be an empty club, so the app asks first instead of starting one without a word.
   */
  restoreFailed: boolean
  bootstrap: () => Promise<void>
  /** Email and password. A guest who signs in carries their data into the account (done by the server). */
  login: (email: string, password: string) => Promise<void>
  /**
   * The Google or Apple account already on the phone: its sheet, then the api checks the token. A guest's club goes
   * to the account as with email. Rejects with `SocialSignInCancelled` when the player closes the sheet.
   */
  loginWithProvider: (provider: SocialProvider) => Promise<void>
  /** A guest account, created on first launch so people can start without an account. */
  loginAsGuest: () => Promise<void>
  logout: () => Promise<void>
  /** The server rejected the session. Drops it locally. */
  expireSession: () => Promise<void>
  deleteAccount: () => Promise<void>
  /** The player chose to start again after a session could not be restored. */
  startAfresh: () => Promise<void>
}

let bootstrapPromise: Promise<void> | null = null

/** A server that cannot be reached, or that is failing, says nothing about whether the session is valid. */
function isUnreachable(error: unknown) {
  return error instanceof TypeError || (isApiError(error) && (error.status >= 500 || error.status === 0))
}

/** The phone would otherwise keep announcing results for a club that is no longer on it. */
async function cancelAlerts() {
  try {
    const { cancelLocalNotifications } = await import('@ld/native/notifications')
    await cancelLocalNotifications()
  }
  catch {
    // Alerts that cannot be cancelled must not stop the player leaving.
  }
}

async function remember(user: SessionUser) {
  await writeSessionProfile(user)
  await preferenceStorage.set(HAD_SESSION_KEY, '1')
}

export const useAuthStore = create<AuthState>((set) => {
  async function become(user: SessionUser) {
    await remember(user)
    bootstrapPromise = Promise.resolve()
    set({ status: 'authenticated', user, userId: user.id, restoreFailed: false })
  }

  /**
   * `chosen` is the player signing out or deleting: the next club starts at once, as on a new phone. `lost` is a
   * session that ended by itself; if this device had one, the player is told before anything new is made.
   */
  async function leave(why: 'chosen' | 'lost') {
    const hadSession = why === 'lost' && ((await readSessionProfile()) !== null || (await preferenceStorage.get(HAD_SESSION_KEY)) === '1')
    await clearSessionProfile()
    if (why === 'chosen')
      await preferenceStorage.remove(HAD_SESSION_KEY)
    await cancelAlerts()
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
      await become(await authApi.signInWithEmail(email, password))
    },
    loginWithProvider: async (provider) => {
      await become(await authApi.signInWithIdToken(await signInWith(provider, socialConfig)))
    },
    loginAsGuest: async () => {
      await become(await authApi.signInAnonymously())
    },
    logout: async () => {
      try {
        await authApi.signOut()
      }
      catch {
        // The local session still ends.
      }
      await leave('chosen')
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
