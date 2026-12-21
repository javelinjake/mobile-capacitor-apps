import { beforeEach, describe, expect, it, vi } from 'vitest'

/** A stand-in for the social login plugin and the platform, set per test. */
const device = vi.hoisted(() => ({
  platform: 'android' as 'android' | 'ios' | 'web',
  initialize: [] as unknown[],
  logins: [] as unknown[],
  logouts: [] as string[],
  result: {} as Record<string, unknown>,
  error: undefined as unknown,
  loads: 0,
}))

vi.mock('../src/platform', () => ({
  isNativePlatform: () => device.platform !== 'web',
  isIos: () => device.platform === 'ios',
  isAndroid: () => device.platform === 'android',
}))

vi.mock('@capgo/capacitor-social-login', () => {
  device.loads++
  return {
    SocialLogin: {
      initialize: async (options: unknown) => {
        device.initialize.push(options)
      },
      login: async (options: unknown) => {
        device.logins.push(options)
        if (device.error)
          throw device.error
        return { provider: (options as { provider: string }).provider, result: device.result }
      },
      logout: async ({ provider }: { provider: string }) => {
        device.logouts.push(provider)
      },
    },
  }
})

const config = { googleWebClientId: 'web.apps.googleusercontent.com', apple: true }

async function load() {
  vi.resetModules()
  return import('../src/social-sign-in')
}

beforeEach(() => {
  device.platform = 'android'
  device.initialize = []
  device.logins = []
  device.logouts = []
  device.result = {}
  device.error = undefined
})

describe('loading', () => {
  it('does not load the plugin until a sign-in starts (it installs a browser handler as it loads)', async () => {
    const { signInWithGoogle, socialProvidersFor } = await load()
    const before = device.loads
    socialProvidersFor(config)
    expect(device.loads).toBe(before)
    device.result = { idToken: 'google-jwt' }
    await signInWithGoogle(config)
    expect(device.loads).toBe(before + 1)
  })
})

describe('socialProvidersFor', () => {
  it('offers Google on Android, Apple on iOS, and nothing on the web', async () => {
    const { socialProvidersFor } = await load()
    expect(socialProvidersFor(config)).toEqual(['google'])
    device.platform = 'ios'
    expect(socialProvidersFor(config)).toEqual(['apple'])
    expect(socialProvidersFor({ ...config, googleIosClientId: 'ios.apps.googleusercontent.com' })).toEqual(['apple', 'google'])
    device.platform = 'web'
    expect(socialProvidersFor(config)).toEqual([])
  })

  it('offers no Google on Android without the web client id', async () => {
    const { socialProvidersFor } = await load()
    expect(socialProvidersFor({ apple: true })).toEqual([])
  })
})

describe('signInWithGoogle', () => {
  it('asks for no scopes (Android refuses them on a stock activity) and forgets Google\'s copy of the token', async () => {
    const { signInWithGoogle } = await load()
    device.result = { responseType: 'online', idToken: 'google-jwt', accessToken: null, profile: {} }
    await expect(signInWithGoogle(config)).resolves.toEqual({ provider: 'google', token: 'google-jwt' })
    expect(device.logins).toEqual([{ provider: 'google', options: {} }])
    expect(device.initialize).toEqual([{ google: expect.objectContaining({ webClientId: config.googleWebClientId, iOSServerClientId: config.googleWebClientId, skipAuthOnlyAuthorizationAfterSignIn: true }) }])
    expect(device.logouts).toEqual(['google'])
  })

  it('initialises the plugin once however many times it is asked', async () => {
    const { initSocialSignIn, signInWithGoogle } = await load()
    device.result = { idToken: 'google-jwt' }
    await initSocialSignIn(config)
    await signInWithGoogle(config)
    await signInWithGoogle(config)
    expect(device.initialize).toHaveLength(1)
  })

  it('turns the player closing the sheet into a cancellation, not an error', async () => {
    const { isSocialSignInCancelled, signInWithGoogle } = await load()
    device.error = Object.assign(new Error('Google Sign-In cancelled by user'), { code: 'USER_CANCELLED' })
    const outcome = await signInWithGoogle(config).catch((error: unknown) => error)
    expect(isSocialSignInCancelled(outcome)).toBe(true)
  })

  it('fails plainly when Google hands back no token', async () => {
    const { isSocialSignInCancelled, signInWithGoogle } = await load()
    device.result = { responseType: 'online', idToken: null }
    const outcome = await signInWithGoogle(config).catch((error: unknown) => error)
    expect(isSocialSignInCancelled(outcome)).toBe(false)
    expect(String(outcome)).toMatch(/did not return an identity token/)
  })
})

describe('signInWithApple', () => {
  it('passes on the name Apple shares only the first time', async () => {
    device.platform = 'ios'
    const { signInWithApple } = await load()
    device.result = { idToken: 'apple-jwt', profile: { user: 'u', email: null, givenName: 'Ada', familyName: 'Lovelace' } }
    await expect(signInWithApple(config)).resolves.toEqual({ provider: 'apple', token: 'apple-jwt', name: 'Ada Lovelace' })
    expect(device.initialize).toEqual([expect.objectContaining({ apple: {} })])
  })
})
