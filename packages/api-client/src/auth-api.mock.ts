import type { AuthApi } from './auth-api'
import type { SessionUser } from './types'
import { ApiError } from './errors'

/** The part of the Web Storage API the mock uses: sessionStorage, or localStorage in a playtest build. */
export interface MockSessionStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export interface MockAuthApiOptions {
  /** Where the session is kept, read on every call: `mockStorage` from `mockPersistence()` (`@ld/offline`). */
  storage: () => MockSessionStorage
  /** The page's query string, for `?mock-user=ada`. Defaults to the current location's. */
  search?: () => string
}

const SESSION_KEY = 'ld-mock-session'

const wait = () => new Promise<void>(resolve => setTimeout(resolve, 10))

function userFor(email: string): SessionUser {
  const bee = email.toLowerCase().startsWith('b')
  return {
    id: bee ? 'user-b' : 'user-a',
    email,
    name: bee ? 'Bee' : 'Ada',
    image: null,
    role: 'member',
    isAnonymous: false,
    emailVerified: true,
  }
}

/**
 * An in-memory stand-in for the api app's sign-in, so an app runs with nothing else started and tests are hermetic.
 * Any email signs in with any password. An address starting with "b" becomes Bee, everything else Ada. The session
 * survives a reload (sessionStorage), like a cookie would, and a relaunch in a playtest build (localStorage).
 * `?mock-user=ada` opens a signed-in screen directly: Lighthouse and screenshots cannot click through sign-in.
 */
export function createMockAuthApi(options: MockAuthApiOptions): AuthApi {
  const search = options.search ?? (() => globalThis.location?.search ?? '')

  function writeSession(user: SessionUser | null) {
    if (user)
      options.storage().setItem(SESSION_KEY, JSON.stringify(user))
    else
      options.storage().removeItem(SESSION_KEY)
  }

  function readSession(): SessionUser | null {
    try {
      const raw = options.storage().getItem(SESSION_KEY)
      if (raw)
        return JSON.parse(raw) as SessionUser

      const seed = new URLSearchParams(search()).get('mock-user')
      if (seed) {
        const user = userFor(`${seed}@example.com`)
        writeSession(user)
        return user
      }
      return null
    }
    catch {
      return null
    }
  }

  return {
    async getSession() {
      await wait()
      return readSession()
    },
    async signInAnonymously() {
      await wait()
      const user: SessionUser = { id: 'guest', email: 'guest@guest.invalid', name: null, image: null, role: 'member', isAnonymous: true, emailVerified: false }
      writeSession(user)
      return user
    },
    async signInWithEmail(email, password) {
      await wait()
      if (!password)
        throw new ApiError(401, 'Invalid email or password')
      const user = userFor(email)
      writeSession(user)
      return user
    },
    async signInWithIdToken({ provider, name }) {
      await wait()
      const user: SessionUser = { ...userFor(`${provider}.player@example.com`), name: name || 'Ada' }
      writeSession(user)
      return user
    },
    async signUpWithEmail() {
      await wait()
      return { needsVerification: true }
    },
    async requestPasswordReset() {
      await wait()
    },
    async resetPassword() {
      await wait()
    },
    async signOut() {
      writeSession(null)
    },
    async deleteAccount() {
      writeSession(null)
    },
    async exportAccount() {
      return { exportedAt: new Date().toISOString(), account: readSession(), data: {} }
    },
  }
}
