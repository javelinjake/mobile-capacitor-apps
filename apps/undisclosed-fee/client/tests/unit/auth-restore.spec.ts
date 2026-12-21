import { beforeEach, describe, expect, it, vi } from 'vitest'

// The device's preferences, kept across launches (Capacitor Preferences needs a localStorage Node does not give jsdom).
const device = vi.hoisted(() => new Map<string, string>())
vi.mock('../../src/lib/platform/storage', async () => {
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
  const { useAuthStore } = await import('../../src/stores/auth.store')
  await useAuthStore.getState().bootstrap()
  return useAuthStore
}

describe('a session that cannot be restored', () => {
  beforeEach(() => {
    device.clear()
    sessionStorage.clear()
  })

  it('is not mistaken for one on a first launch', async () => {
    const store = await launch()
    expect(store.getState()).toMatchObject({ status: 'anonymous', restoreFailed: false })
  })

  it('is said, after the session this device had has gone', async () => {
    const first = await launch()
    await first.getState().login('ada@example.com', 'password')
    // The server forgets the session while the app is closed.
    sessionStorage.clear()
    const store = await launch()
    expect(store.getState()).toMatchObject({ status: 'anonymous', restoreFailed: true })

    await store.getState().startAfresh()
    expect(store.getState().restoreFailed).toBe(false)
    expect((await launch()).getState().restoreFailed).toBe(false)
  })

  it('is said when the server rejects the session mid-use, and cleared by signing in', async () => {
    const store = await launch()
    await store.getState().loginAsGuest()
    await store.getState().expireSession()
    expect(store.getState()).toMatchObject({ status: 'anonymous', restoreFailed: true })
    await store.getState().login('ada@example.com', 'password')
    expect(store.getState()).toMatchObject({ status: 'authenticated', restoreFailed: false })
  })

  it('is not said after signing out on purpose', async () => {
    const store = await launch()
    await store.getState().login('ada@example.com', 'password')
    await store.getState().logout()
    expect(store.getState().restoreFailed).toBe(false)
    expect((await launch()).getState().restoreFailed).toBe(false)
  })
})
