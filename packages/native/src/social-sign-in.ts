import { isAndroid, isIos, isNativePlatform } from './platform'

type SocialLoginPlugin = typeof import('@capgo/capacitor-social-login')['SocialLogin']

let loaded: Promise<SocialLoginPlugin> | null = null

/**
 * The plugin is loaded on first use, never at import: its module installs an OAuth popup handler that reads browser
 * storage as soon as it loads, which the web build (email only) must not run on every page.
 */
function socialLogin() {
  loaded ??= import('@capgo/capacitor-social-login').then(module => module.SocialLogin)
  return loaded
}

export type SocialProvider = 'apple' | 'google'

export interface SocialSignInConfig {
  /**
   * Google's **web** OAuth client id (not the Android one). The api's `GOOGLE_CLIENT_ID` must be the same id, because
   * it is the audience of the token Google hands back. Android needs only this; the Android OAuth client in Google
   * Cloud (package name and SHA-1) is never passed in.
   */
  googleWebClientId?: string
  /** Google's iOS OAuth client id. Without it Google is not offered on iOS (its URL scheme must also be in Info.plist). */
  googleIosClientId?: string
  /** Turn on Sign in with Apple (iOS only here: Android would need a web redirect). */
  apple?: boolean
}

export interface IdTokenSignIn {
  provider: SocialProvider
  /** The identity token the api verifies (`auth.signInWithIdToken`). */
  token: string
  /**
   * The name Apple shares on the first sign-in only (it is never in the token). Empty otherwise, and always for
   * Google, whose token carries the name.
   */
  name?: string
}

/** The player closed the Google or Apple sheet. Not an error to show. */
export class SocialSignInCancelled extends Error {
  constructor() {
    super('Sign-in was cancelled.')
    this.name = 'SocialSignInCancelled'
  }
}

export function isSocialSignInCancelled(error: unknown): error is SocialSignInCancelled {
  return error instanceof SocialSignInCancelled
}

/**
 * The sign-ins this device can offer, in the order to show them: Apple first on iOS (Apple's review asks for it to be
 * at least as prominent as any other), Google on Android. Empty on the web, which keeps email.
 */
export function socialProvidersFor(config: SocialSignInConfig): SocialProvider[] {
  if (!isNativePlatform())
    return []
  if (isIos()) {
    return [
      ...(config.apple ? ['apple' as const] : []),
      ...(config.googleWebClientId && config.googleIosClientId ? ['google' as const] : []),
    ]
  }
  if (isAndroid() && config.googleWebClientId)
    return ['google']
  return []
}

let initialised: Promise<void> | null = null

/** Safe to call more than once: the plugin is set up on the first call only. */
export function initSocialSignIn(config: SocialSignInConfig) {
  if (!isNativePlatform())
    return Promise.resolve()
  initialised ??= socialLogin().then(SocialLogin => SocialLogin.initialize({
    ...(config.apple && isIos() ? { apple: {} } : {}),
    ...(config.googleWebClientId
      ? {
          google: {
            webClientId: config.googleWebClientId,
            iOSClientId: config.googleIosClientId,
            // On iOS too the token's audience is then the web client, the one id the api checks.
            iOSServerClientId: config.googleWebClientId,
            // Only the identity token is needed, not access to any Google API. Skipping the authorisation step also
            // avoids the hang it can cause on a stock Capacitor activity.
            skipAuthOnlyAuthorizationAfterSignIn: true,
          },
        }
      : {}),
  })).catch((error: unknown) => {
    initialised = null
    throw error
  })
  return initialised
}

function cancelled(error: unknown) {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'USER_CANCELLED'
}

/** The plugin keeps the Google token on the device after a sign-in. It has done its job once the api has it. */
async function forget(provider: SocialProvider) {
  try {
    await (await socialLogin()).logout({ provider })
  }
  catch {
    // Nothing to forget.
  }
}

async function login<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  }
  catch (error) {
    if (cancelled(error))
      throw new SocialSignInCancelled()
    throw error
  }
}

export async function signInWithApple(config: SocialSignInConfig): Promise<IdTokenSignIn> {
  await initSocialSignIn(config)
  const SocialLogin = await socialLogin()
  const { result } = await login(() => SocialLogin.login({ provider: 'apple', options: { scopes: ['email', 'name'] } }))
  if (!result.idToken)
    throw new Error('Apple did not return an identity token.')
  const name = [result.profile.givenName, result.profile.familyName].filter(Boolean).join(' ')
  return { provider: 'apple', token: result.idToken, name }
}

export async function signInWithGoogle(config: SocialSignInConfig): Promise<IdTokenSignIn> {
  await initSocialSignIn(config)
  // No `scopes`: email and profile are the default, and on Android any scopes list is refused unless MainActivity is
  // changed for the plugin.
  const SocialLogin = await socialLogin()
  const { result } = await login(() => SocialLogin.login({ provider: 'google', options: {} }))
  const token = 'idToken' in result ? result.idToken : null
  await forget('google')
  if (!token)
    throw new Error('Google did not return an identity token.')
  return { provider: 'google', token }
}

export function signInWith(provider: SocialProvider, config: SocialSignInConfig) {
  return provider === 'apple' ? signInWithApple(config) : signInWithGoogle(config)
}

export async function signOutSocial() {
  if (!isNativePlatform() || !initialised)
    return
  await Promise.allSettled([forget('apple'), forget('google')])
}
