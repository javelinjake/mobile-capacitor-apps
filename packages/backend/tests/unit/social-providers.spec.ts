import { describe, expect, it } from 'vitest'
import { socialProviderOptions } from '../../src/auth/options'

const both = { apple: true, google: true }

describe('socialProviderOptions', () => {
  it('checks native tokens against the bundle id (Apple) and the web client id (Google), with no secrets', () => {
    const providers = socialProviderOptions(both, { APPLE_APP_BUNDLE_ID: 'uk.co.example.app', GOOGLE_CLIENT_ID: 'web.apps.googleusercontent.com' }, true)
    expect(providers.apple).toMatchObject({ clientId: 'uk.co.example.app', appBundleIdentifier: 'uk.co.example.app', audience: ['uk.co.example.app'], clientSecret: '' })
    expect(providers.google).toMatchObject({ clientId: 'web.apps.googleusercontent.com', clientSecret: '' })
  })

  it('accepts a Services ID for Apple and more than one Google client id', () => {
    const providers = socialProviderOptions(both, {
      APPLE_APP_BUNDLE_ID: 'uk.co.example.app',
      APPLE_CLIENT_ID: 'uk.co.example.web',
      APPLE_CLIENT_SECRET: 'jwt',
      GOOGLE_CLIENT_ID: 'web.apps.googleusercontent.com, ios.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'secret',
    }, true)
    expect(providers.apple).toMatchObject({ clientId: 'uk.co.example.web', audience: ['uk.co.example.app', 'uk.co.example.web'], clientSecret: 'jwt' })
    expect(providers.google).toMatchObject({ clientId: ['web.apps.googleusercontent.com', 'ios.apps.googleusercontent.com'], clientSecret: 'secret' })
  })

  it('refuses to start in production without the ids, and leaves out methods that are off', () => {
    expect(() => socialProviderOptions({ apple: true }, {}, true)).toThrow('APPLE_APP_BUNDLE_ID')
    expect(() => socialProviderOptions({ google: true }, {}, true)).toThrow('GOOGLE_CLIENT_ID')
    expect(socialProviderOptions(both, {}, false)).toHaveProperty('google')
    expect(socialProviderOptions({ emailPassword: true }, {}, true)).toEqual({})
  })
})
