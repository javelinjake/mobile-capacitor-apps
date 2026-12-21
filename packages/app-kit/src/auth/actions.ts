import type { AuthApi } from '@ld/api-client'
import type { RegisterFormValues } from './schemas'

/** Where the sign-in screens live in every app, and where the links in sign-in emails land. */
export const AUTH_PATHS = {
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
} as const

export interface AuthActions {
  registerWithEmail: (input: RegisterFormValues) => Promise<{ needsVerification: boolean }>
  requestPasswordReset: (email: string) => Promise<void>
  completePasswordReset: (token: string, password: string) => Promise<void>
}

/**
 * The email sign-in actions behind the shared screens. Email links open the app through a Universal or App Link, so
 * they point at the public web origin (`getFrontendOrigin`). The sign-up link confirms the address and lands on the
 * sign-in screen. The reset link lands on the reset screen with a token.
 */
export function createAuthActions(authApi: AuthApi, getFrontendOrigin: () => string): AuthActions {
  return {
    registerWithEmail: input => authApi.signUpWithEmail({ ...input, callbackURL: `${getFrontendOrigin()}${AUTH_PATHS.login}?verified=1` }),
    requestPasswordReset: email => authApi.requestPasswordReset(email, `${getFrontendOrigin()}${AUTH_PATHS.resetPassword}`),
    completePasswordReset: (token, password) => authApi.resetPassword(token, password),
  }
}
