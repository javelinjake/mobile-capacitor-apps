import type { ApiClient } from '../../src'
import { describe, expect, it, vi } from 'vitest'
import { ApiError, createAppApi, createLiveAuthApi, createMockAuthApi, createSessionProfile } from '../../src'

function memoryPreferences() {
  const data = new Map<string, string>()
  return {
    data,
    get: async (key: string) => data.get(key) ?? null,
    set: async (key: string, value: string) => void data.set(key, value),
    remove: async (key: string) => void data.delete(key),
  }
}

function memoryWebStorage() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('createAppApi', () => {
  it('makes the client once, on first use, and sends a 401 to the handler registered later', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 401 })) as unknown as typeof globalThis.fetch
    const options = vi.fn(() => ({ baseUrl: 'https://api.example.com', mode: 'cookie' as const, fetch }))
    const app = createAppApi(options)
    expect(options).not.toHaveBeenCalled()

    const lost = vi.fn()
    app.onSessionLost(lost)
    expect(app.getApi()).toBe(app.getApi())
    expect(options).toHaveBeenCalledTimes(1)

    await expect(app.getApi().auth.exportAccount()).rejects.toBeInstanceOf(ApiError)
    expect(lost).toHaveBeenCalledTimes(1)
  })
})

describe('createLiveAuthApi', () => {
  it('asks for the client on each call and passes the arguments through', async () => {
    const auth = { signInWithEmail: vi.fn(async () => ({ id: '1' })), requestPasswordReset: vi.fn(async () => undefined) }
    const getApi = vi.fn(() => ({ auth }) as unknown as ApiClient)
    const api = createLiveAuthApi(getApi)
    expect(getApi).not.toHaveBeenCalled()

    await api.signInWithEmail('ada@example.com', 'secret-123')
    await api.requestPasswordReset('ada@example.com', 'https://app.example.com/reset-password')
    expect(auth.signInWithEmail).toHaveBeenCalledWith('ada@example.com', 'secret-123')
    expect(auth.requestPasswordReset).toHaveBeenCalledWith('ada@example.com', 'https://app.example.com/reset-password')
    expect(getApi).toHaveBeenCalledTimes(2)
  })
})

describe('createMockAuthApi', () => {
  it('signs in anyone with a password, keeps the session in the storage given, and forgets it on sign-out', async () => {
    const storage = memoryWebStorage()
    const api = createMockAuthApi({ storage: () => storage, search: () => '' })

    expect(await api.getSession()).toBeNull()
    await expect(api.signInWithEmail('ada@example.com', '')).rejects.toMatchObject({ status: 401 })
    expect(await api.signInWithEmail('bee@example.com', 'x')).toMatchObject({ id: 'user-b', name: 'Bee' })
    expect(await createMockAuthApi({ storage: () => storage, search: () => '' }).getSession()).toMatchObject({ id: 'user-b' })

    await api.signOut()
    expect(await api.getSession()).toBeNull()
  })

  it('opens signed in with ?mock-user, and names a one-tap account after the name the phone shared', async () => {
    const api = createMockAuthApi({ storage: memoryWebStorage, search: () => '?mock-user=ada' })
    expect(await api.getSession()).toMatchObject({ id: 'user-a', email: 'ada@example.com' })
    expect(await api.signInWithIdToken({ provider: 'apple', token: 't', name: 'Grace' })).toMatchObject({ email: 'apple.player@example.com', name: 'Grace' })
  })
})

describe('createSessionProfile', () => {
  it('keeps the profile, and treats anything unreadable or without an id as none', async () => {
    const storage = memoryPreferences()
    const profile = createSessionProfile(storage)
    expect(await profile.read()).toBeNull()

    await profile.write({ id: '7', email: 'a@example.com', name: 'Ada', image: null, role: 'member', isAnonymous: false, emailVerified: true })
    expect(await profile.read()).toMatchObject({ id: '7' })

    storage.data.set('session-profile', '{not json')
    expect(await profile.read()).toBeNull()
    storage.data.set('session-profile', '{}')
    expect(await profile.read()).toBeNull()

    await profile.clear()
    expect(storage.data.has('session-profile')).toBe(false)
  })
})
