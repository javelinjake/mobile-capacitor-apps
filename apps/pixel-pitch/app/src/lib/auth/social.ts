import type { SocialProvider, SocialSignInConfig } from '@ld/native/social'
import { isIos } from '@ld/native'
import { socialProvidersFor } from '@ld/native/social'
import { authMethods } from '@/config/auth.config'

export type { SocialProvider }

/**
 * One-tap sign-in with the account already on the phone: Google on Android, Apple on iOS. Public ids only (anything
 * `VITE_` ships to every player); the api's `GOOGLE_CLIENT_ID` must be this same Google web client id.
 */
export const socialConfig: SocialSignInConfig = {
  googleWebClientId: authMethods.google ? import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID?.trim() || undefined : undefined,
  apple: authMethods.apple,
}

/**
 * The sign-ins to offer on this device, Apple first. None on the web (it keeps email), and none in mock data mode,
 * where there is no server to check the token.
 */
export function socialProviders(): SocialProvider[] {
  if (import.meta.env.VITE_DATA_MODE !== 'live')
    return []
  return socialProvidersFor(socialConfig)
}

export const providerName: Record<SocialProvider, string> = { apple: 'Apple', google: 'Google' }

/** Where an account made with this phone's sign-in opens: the same kind of phone, never the web (which has email). */
export function socialReach() {
  return isIos() ? 'iPhone and iPad' : 'Android phones and tablets'
}
