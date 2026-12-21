import { createAuthActions } from '@ld/app-kit'
import { getFrontendOrigin } from '../../../config/env.config'
import { authApi } from '../../../lib/auth/auth-api'

/** Email sign-up and password reset, with links that open the app on its public web origin. */
export const { registerWithEmail, requestPasswordReset, completePasswordReset } = createAuthActions(authApi, getFrontendOrigin)
