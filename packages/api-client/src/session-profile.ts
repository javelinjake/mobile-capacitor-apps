import type { SessionUser } from './types'

/** Non-secret device preferences (the native package's `createKeyValueStorage`). Never the credential store. */
export interface ProfileStorage {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string) => Promise<void>
  remove: (key: string) => Promise<void>
}

export interface SessionProfile {
  /** The last signed-in person this device saw, or null. Anything unreadable counts as none. */
  read: () => Promise<SessionUser | null>
  write: (user: SessionUser) => Promise<void>
  clear: () => Promise<void>
}

const PROFILE_KEY = 'session-profile'

/**
 * The signed-in person, cached on the device so the app can open signed in while offline. It holds the profile only,
 * never a token: the session itself is the cookie on the web and the credential store on native.
 */
export function createSessionProfile(storage: ProfileStorage): SessionProfile {
  return {
    async read() {
      const raw = await storage.get(PROFILE_KEY)
      if (!raw)
        return null
      try {
        const parsed = JSON.parse(raw) as SessionUser | null
        return parsed?.id ? parsed : null
      }
      catch {
        return null
      }
    },
    async write(user) {
      await storage.set(PROFILE_KEY, JSON.stringify(user))
    },
    async clear() {
      await storage.remove(PROFILE_KEY)
    },
  }
}
