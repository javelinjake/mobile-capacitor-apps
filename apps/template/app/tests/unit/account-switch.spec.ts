import { createMemoryStorage, createOutbox, scopeStorageKey } from '@ld/offline'
import { beforeEach, describe, expect, it, vi } from 'vitest'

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

async function launch() {
  vi.resetModules()
  const hooks = await import('@/app/switch-hooks')
  const { useAuthStore } = await import('@/stores/auth.store')
  await useAuthStore.getState().bootstrap()
  return { store: useAuthStore, hooks }
}

/** A guest's outbox wired as the session scope wires it, with three writes queued and the first held open. */
async function guestOutbox(app: Awaited<ReturnType<typeof launch>>) {
  const guestId = app.store.getState().userId!
  const sent: Array<{ id: string, as: string | null }> = []
  const outbox = createOutbox({
    storage: createMemoryStorage(),
    storageKey: scopeStorageKey('outbox', 'template', guestId),
    userId: guestId,
    projectId: 'template',
    ownsSession: () => !app.hooks.isSwitchingUser() && app.store.getState().userId === guestId,
  })
  outbox.register('note:create', async (payload) => {
    sent.push({ id: (payload as { id: string }).id, as: app.store.getState().userId })
  })
  app.hooks.setBeforeUserSwitch(async () => {
    await outbox.flush()
    return outbox.pending().length
  })
  return { outbox, sent }
}

describe('a guest signing in to an account', () => {
  beforeEach(() => {
    device.clear()
    sessionStorage.clear()
  })

  it('sends the guest\'s queued writes first, as the guest', async () => {
    const app = await launch()
    await app.store.getState().loginAsGuest()
    const guestId = app.store.getState().userId
    const { outbox, sent } = await guestOutbox(app)
    for (const id of ['n1', 'n2'])
      await outbox.enqueue('note:create', { id }, id)

    await app.store.getState().login('ada@example.com', 'password')
    expect(sent).toEqual([{ id: 'n1', as: guestId }, { id: 'n2', as: guestId }])
    expect(app.store.getState().user?.isAnonymous).toBeFalsy()
  })

  it('stops and says so when guest writes could not be sent, and keeps them', async () => {
    const app = await launch()
    await app.store.getState().loginAsGuest()
    const guestId = app.store.getState().userId
    const { outbox } = await guestOutbox(app)
    outbox.register('note:create', async () => {
      throw new TypeError('Failed to fetch')
    })
    await outbox.enqueue('note:create', { id: 'n1' }, 'n1')

    await expect(app.store.getState().login('ada@example.com', 'password')).rejects.toBeInstanceOf(app.hooks.UnsentGuestWritesError)
    expect(app.store.getState().userId).toBe(guestId)
    expect(outbox.pending().map(item => item.id)).toEqual(['n1'])
    outbox.dispose()
  })

  it('sends nothing while the credentials are changing', async () => {
    const app = await launch()
    await app.store.getState().loginAsGuest()
    const { outbox, sent } = await guestOutbox(app)
    app.hooks.setBeforeUserSwitch(async () => 0)
    await outbox.enqueue('note:create', { id: 'late' }, 'late')

    let flushedDuringSwitch: Promise<void> | undefined
    await app.hooks.whileSwitchingUser(async () => {
      flushedDuringSwitch = outbox.flush()
    })
    await flushedDuringSwitch
    expect(sent).toHaveLength(0)
    expect(outbox.pending()).toHaveLength(1)
    outbox.dispose()
  })
})
