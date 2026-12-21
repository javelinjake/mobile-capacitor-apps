import type { SessionUser } from '@ld/api-client'
import { ApiError } from '@ld/api-client'
import { ToastProvider } from '@ld/ui'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The phone's Google or Apple sheet, the api and the device's cached screens, faked. What is real: the buttons, the
 * hook, the auth store, and the way they hand a guest over to the account.
 */
const fake = vi.hoisted(() => ({
  providers: ['google'] as Array<'apple' | 'google'>,
  sheet: vi.fn(),
  signInWithIdToken: vi.fn(),
  cleared: [] as string[],
  tracked: [] as Array<[string, unknown]>,
}))

vi.mock('@ld/native/social', () => {
  class SocialSignInCancelled extends Error {}
  return {
    SocialSignInCancelled,
    isSocialSignInCancelled: (error: unknown) => error instanceof SocialSignInCancelled,
    socialProvidersFor: () => fake.providers,
    signInWith: (provider: string, config: unknown) => fake.sheet(provider, config),
  }
})

vi.mock('@/lib/auth/auth-api', () => ({
  authApi: { signInWithIdToken: (input: unknown) => fake.signInWithIdToken(input) },
}))

// Device storage (Preferences, IndexedDB) kept in memory.
vi.mock('@/lib/platform/storage', () => {
  const values = new Map<string, string>()
  return {
    preferenceStorage: {
      get: async (key: string) => values.get(key) ?? null,
      set: async (key: string, value: string) => void values.set(key, value),
      remove: async (key: string) => void values.delete(key),
    },
  }
})

vi.mock('@/app/session-data', () => ({
  clearUserData: async (id: string) => void fake.cleared.push(id),
}))

vi.mock('@/lib/telemetry/telemetry', () => ({
  telemetry: { track: (event: string, data: unknown) => void fake.tracked.push([event, data]) },
}))

const guest: SessionUser = { id: '41', email: 'guest@guest.invalid', name: null, image: null, role: 'member', isAnonymous: true, emailVerified: false }
const account: SessionUser = { id: '42', email: 'ada@gmail.com', name: 'Ada', image: null, role: 'member', isAnonymous: false, emailVerified: true }

async function setUp() {
  const { useAuthStore } = await import('@/stores/auth.store')
  const { SocialSignInButtons } = await import('@/components/auth/SocialSignInButtons')
  useAuthStore.setState({ status: 'authenticated', user: guest, userId: guest.id })
  const onSignedIn = vi.fn()
  render(<ToastProvider><SocialSignInButtons from="prompt" onSignedIn={onSignedIn} /></ToastProvider>)
  return { useAuthStore, onSignedIn }
}

function tap(name: RegExp) {
  return act(async () => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
}

beforeEach(() => {
  vi.stubEnv('VITE_DATA_MODE', 'live')
  fake.providers = ['google']
  fake.sheet.mockReset().mockResolvedValue({ provider: 'google', token: 'google-jwt' })
  fake.signInWithIdToken.mockReset().mockResolvedValue(account)
  fake.cleared = []
  fake.tracked = []
})

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

describe('one-tap cloud save', () => {
  it('signs a guest in with the account on the phone, and clears the guest\'s cached screens', async () => {
    const { useAuthStore, onSignedIn } = await setUp()
    await tap(/continue with google/i)

    expect(fake.sheet).toHaveBeenCalledWith('google', expect.objectContaining({ apple: true }))
    expect(fake.signInWithIdToken).toHaveBeenCalledWith({ provider: 'google', token: 'google-jwt' })
    // The store keeps the session profile on the device before it switches to the account.
    await waitFor(() => expect(onSignedIn).toHaveBeenCalledOnce())
    expect(useAuthStore.getState()).toMatchObject({ status: 'authenticated', userId: '42', user: { isAnonymous: false } })
    expect(fake.cleared).toEqual(['41'])
    expect(fake.tracked).toContainEqual(['social_sign_in', { provider: 'google', from: 'prompt', linked: true }])
    expect(await screen.findByText(/signed in with google/i)).toBeTruthy()
  })

  it('offers Apple first where the phone has both', async () => {
    fake.providers = ['apple', 'google']
    await setUp()
    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(['Continue with Apple', 'Continue with Google'])
  })

  it('says nothing when the player closes the sheet, and keeps the guest', async () => {
    const { SocialSignInCancelled } = await import('@ld/native/social')
    fake.sheet.mockRejectedValue(new SocialSignInCancelled())
    const { useAuthStore, onSignedIn } = await setUp()
    await tap(/continue with google/i)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(useAuthStore.getState().user).toEqual(guest)
    expect(fake.cleared).toEqual([])
    expect(onSignedIn).not.toHaveBeenCalled()
  })

  it('sends a player whose email already has an unconfirmed account to their password', async () => {
    fake.signInWithIdToken.mockRejectedValue(new ApiError(401, 'account not linked', { code: 'OAUTH_LINK_ERROR', message: 'account not linked' }))
    const { useAuthStore } = await setUp()
    await tap(/continue with google/i)

    expect((await screen.findByRole('alert')).textContent).toMatch(/sign in with its password/i)
    expect(useAuthStore.getState().user).toEqual(guest)
    expect(fake.tracked).toContainEqual(['social_sign_in_failed', { provider: 'google', from: 'prompt', reason: 'link-refused' }])
  })

  it('points at email when the sheet itself fails', async () => {
    fake.sheet.mockRejectedValue(new Error('[16] Account reauth failed'))
    await setUp()
    await tap(/continue with google/i)
    expect((await screen.findByRole('alert')).textContent).toMatch(/google sign-in did not work.*use email/i)
  })

  it('shows nothing on the web, or with mock data', async () => {
    fake.providers = []
    await setUp()
    expect(screen.queryByRole('button')).toBeNull()
    cleanup()

    vi.stubEnv('VITE_DATA_MODE', 'mock')
    fake.providers = ['google']
    await setUp()
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('the warning for a guest', () => {
  const warning = /the one on this phone is deleted/i

  it('tells a guest that an account with a club of its own replaces the club on this phone', async () => {
    await setUp()
    expect(screen.getByText(warning).textContent).toMatch(/anything bought here moves across/i)
  })

  it('is not shown to an account, or where the screen says it in its own words', async () => {
    const { useAuthStore } = await setUp()
    act(() => useAuthStore.setState({ user: account, userId: account.id }))
    expect(screen.queryByText(warning)).toBeNull()
    cleanup()

    const { SocialSignInButtons } = await import('@/components/auth/SocialSignInButtons')
    useAuthStore.setState({ user: guest, userId: guest.id })
    render(<ToastProvider><SocialSignInButtons from="login" guestNote={false} /></ToastProvider>)
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeTruthy()
    expect(screen.queryByText(warning)).toBeNull()
  })
})
