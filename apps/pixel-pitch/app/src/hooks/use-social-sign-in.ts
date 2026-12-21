import type { SocialProvider } from '@/lib/auth/social'
import { isApiError } from '@ld/api-client'
import { isSocialSignInCancelled } from '@ld/native/social'
import { useToast } from '@ld/ui'
import { useState } from 'react'
import { clearUserData } from '@/app/session-data'
import { providerName } from '@/lib/auth/social'
import { telemetry } from '@/lib/telemetry/telemetry'
import { useAuthStore } from '@/stores/auth.store'
import { formatError } from '@/utils/format-error'

/** Better Auth's answer when the address already has an account whose email was never confirmed. */
function linkRefused(error: unknown) {
  return isApiError(error) && error.status === 401 && (error.body as { code?: string } | undefined)?.code === 'OAUTH_LINK_ERROR'
}

function failure(error: unknown) {
  if (linkRefused(error))
    return 'link-refused'
  if (isApiError(error))
    return `api-${error.status}`
  if (error instanceof TypeError)
    return 'offline'
  return 'native'
}

function message(provider: SocialProvider, error: unknown) {
  if (linkRefused(error))
    return 'That email already has an account. Sign in with its password instead.'
  if (isApiError(error) || error instanceof TypeError)
    return formatError(error)
  // The sheet itself failed: on Android this is nearly always the app's setup in Google Cloud (docs/native-release.md).
  return `${providerName[provider]} sign-in did not work. Try again, or use email.`
}

/**
 * Signs in with the Google or Apple account on the phone. A guest's club goes to the account on the server (or, if
 * the account already has a club, the player gets that one), so the guest's cached screens on this device are cleared.
 * Resolves true once signed in; closing the sheet is not an error.
 */
export function useSocialSignIn(from: string) {
  const loginWithProvider = useAuthStore(state => state.loginWithProvider)
  const toast = useToast()
  const [pending, setPending] = useState<SocialProvider | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function start(provider: SocialProvider) {
    const before = useAuthStore.getState().user
    const guestId = before?.isAnonymous ? before.id : null
    setPending(provider)
    setError(null)
    try {
      await loginWithProvider(provider)
      if (guestId)
        await clearUserData(guestId)
      telemetry.track('social_sign_in', { provider, from, linked: guestId !== null })
      toast.push(`Signed in with ${providerName[provider]}. Your club is saved to the cloud.`, 'success')
      return true
    }
    catch (reason) {
      if (!isSocialSignInCancelled(reason)) {
        telemetry.track('social_sign_in_failed', { provider, from, reason: failure(reason) })
        setError(message(provider, reason))
      }
      return false
    }
    finally {
      setPending(null)
    }
  }

  return { start, pending, error }
}
