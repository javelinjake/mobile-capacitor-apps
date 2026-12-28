import { beforeEach, describe, expect, it, vi } from 'vitest'

// The device's preferences, kept across launches (Capacitor Preferences needs a localStorage Node does not give jsdom).
const device = vi.hoisted(() => new Map<string, string>())
vi.mock('@/lib/platform/storage', async () => {
  const { createMemoryStorage } = await import('@ld/offline')
  return {
    preferenceStorage: {
      get: async (key: string) => device.get(key) ?? null,
      set: async (key: string, value: string) => void device.set(key, value),
      remove: async (key: string) => void device.delete(key),
      clear: async () => device.clear(),
    },
    offlineStorage: createMemoryStorage(),
  }
})

// The store keeps its bootstrap in the module, so each launch is a fresh import over the same device storage.
async function launch() {
  vi.resetModules()
  const { useAuthStore } = await import('@/stores/auth.store')
  await useAuthStore.getState().bootstrap()
  return useAuthStore
}

describe('an account this phone cannot find', () => {
  beforeEach(() => {
    device.clear()
    sessionStorage.clear()
  })

  it('is not mistaken for a first launch, and a first launch is not mistaken for it', async () => {
    const store = await launch()
    expect(store.getState()).toMatchObject({ status: 'anonymous', restoreFailed: false })
    await store.getState().loginAsGuest()
    expect(store.getState()).toMatchObject({ status: 'authenticated', restoreFailed: false })
    expect((await launch()).getState()).toMatchObject({ status: 'authenticated', userId: 'guest' })
  })

  it('is said, and stays said on the next launch, until they choose to start again', async () => {
    await (await launch()).getState().loginAsGuest()
    // The server forgets the session while the app is closed.
    sessionStorage.clear()
    expect((await launch()).getState()).toMatchObject({ status: 'anonymous', restoreFailed: true })
    const store = await launch()
    expect(store.getState()).toMatchObject({ status: 'anonymous', restoreFailed: true })

    await store.getState().startAfresh()
    expect(store.getState().restoreFailed).toBe(false)
    expect((await launch()).getState().restoreFailed).toBe(false)
  })

  it('is said when the server turns the phone away while it is being used', async () => {
    const store = await launch()
    await store.getState().loginAsGuest()
    await store.getState().expireSession()
    expect(store.getState()).toMatchObject({ status: 'anonymous', restoreFailed: true })
  })

  it('is not said after deleting the account on purpose', async () => {
    const store = await launch()
    await store.getState().loginAsGuest()
    await store.getState().deleteAccount()
    expect(store.getState()).toMatchObject({ status: 'anonymous', userId: null, restoreFailed: false })
    expect((await launch()).getState().restoreFailed).toBe(false)
  })
})
