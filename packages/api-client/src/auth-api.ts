import type { ApiClient } from './client'
import type { SessionUser, SocialProvider } from './types'

/** An identity token from the phone's Google or Apple sheet (the native package's social sign-in). */
export interface IdTokenInput {
  provider: SocialProvider
  token: string
  nonce?: string
  /** The name Apple shares on the first sign-in only. */
  name?: string
}

/**
 * Everything an app needs from sign-in. `createLiveAuthApi` talks to the api app, `createMockAuthApi` is in memory.
 * An app picks one with its compile-time data mode, so a `live` build drops the mock.
 */
export interface AuthApi {
  /** The person signed in on this device, or null. */
  getSession: () => Promise<SessionUser | null>
  signInAnonymously: () => Promise<SessionUser>
  signInWithEmail: (email: string, password: string) => Promise<SessionUser>
  /** The identity token from the phone's Google or Apple sheet. A guest on this device is linked to the account. */
  signInWithIdToken: (input: IdTokenInput) => Promise<SessionUser>
  signUpWithEmail: (input: { email: string, password: string, name: string, callbackURL: string }) => Promise<{ needsVerification: boolean }>
  requestPasswordReset: (email: string, redirectTo: string) => Promise<void>
  resetPassword: (token: string, newPassword: string) => Promise<void>
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
  exportAccount: () => Promise<unknown>
}

/** Sign-in through the app's api client. `getApi` is called on each use, so the client is made only when needed. */
export function createLiveAuthApi(getApi: () => ApiClient): AuthApi {
  return {
    getSession: () => getApi().auth.getSession(),
    signInAnonymously: () => getApi().auth.signInAnonymously(),
    signInWithEmail: (email, password) => getApi().auth.signInWithEmail(email, password),
    signInWithIdToken: input => getApi().auth.signInWithIdToken(input),
    signUpWithEmail: input => getApi().auth.signUpWithEmail(input),
    requestPasswordReset: (email, redirectTo) => getApi().auth.requestPasswordReset(email, redirectTo),
    resetPassword: (token, newPassword) => getApi().auth.resetPassword(token, newPassword),
    signOut: () => getApi().auth.signOut(),
    deleteAccount: () => getApi().auth.deleteAccount(),
    exportAccount: () => getApi().auth.exportAccount(),
  }
}
