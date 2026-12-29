import type { OutboxOptions } from '../src/index'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryStorage, createOutbox, runOrQueue, scopeStorageKey } from '../src/index'

function outboxFor(userId: string, storage = createMemoryStorage(), options: Partial<OutboxOptions> = {}) {
  return createOutbox({
    storage,
    storageKey: scopeStorageKey('outbox', 'template', userId),
    userId,
    projectId: 'template',
    ...options,
  })
}

const serverDown = () => Object.assign(new Error('Service unavailable'), { status: 503 })
const refused = () => Object.assign(new Error('Bad request'), { status: 400 })

describe('write-ahead outbox', () => {
  it('persists the operation before the request runs', async () => {
    const storage = createMemoryStorage()
    const outbox = outboxFor('user-a', storage)
    let storedFirst = false

    const result = await runOrQueue(outbox, 'note:create', { id: 'n1' }, 'n1', async () => {
      const stored = await storage.get<{ items: Array<{ id: string }> }>(scopeStorageKey('outbox', 'template', 'user-a'))
      storedFirst = stored?.items.some(item => item.id === 'n1') ?? false
      throw new TypeError('Failed to fetch')
    })

    expect(storedFirst).toBe(true)
    expect(result).toBe('queued')
    expect(outbox.getItems()).toHaveLength(1)
    outbox.dispose()
  })

  it('replays a persisted item once when flush overlaps', async () => {
    const outbox = outboxFor('user-a')
    let calls = 0
    outbox.register('note:create', async () => {
      calls += 1
      await new Promise(resolve => setTimeout(resolve, 20))
    })

    await outbox.enqueue('note:create', { id: 'n1' }, 'n1')
    await Promise.all([outbox.flush(), outbox.flush()])

    expect(calls).toBe(1)
    expect(outbox.getItems()).toHaveLength(0)
  })

  describe('switching account while a write is in flight', () => {
    function heldOpen() {
      const sent: Array<{ id: string, as: string }> = []
      let release!: () => void
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      let signedInAs = 'guest'
      const storage = createMemoryStorage()
      const outbox = outboxFor('guest', storage, { ownsSession: () => signedInAs === 'guest' })
      outbox.register('note:create', async (payload) => {
        const { id } = payload as { id: string }
        // The request carries whoever is signed in when it goes out.
        sent.push({ id, as: signedInAs })
        if (id === 'n1')
          await gate
      })
      const switchTo = (user: string) => {
        signedInAs = user
      }
      return { outbox, storage, sent, release, switchTo }
    }

    async function queueThree(outbox: ReturnType<typeof outboxFor>) {
      for (const id of ['n1', 'n2', 'n3'])
        await outbox.enqueue('note:create', { id }, id)
    }

    it('makes a second flush wait for the one in flight', async () => {
      const { outbox, release } = heldOpen()
      await queueThree(outbox)
      const first = outbox.flush()
      await vi.waitFor(() => expect(outbox.getSnapshot().isFlushing).toBe(true))
      let secondDone = false
      const second = outbox.flush().then(() => {
        secondDone = true
      })
      await new Promise(resolve => setTimeout(resolve, 10))
      expect(secondDone).toBe(false)
      release()
      await Promise.all([first, second])
      expect(outbox.getItems()).toHaveLength(0)
    })

    it('sends nothing more once the session belongs to someone else, and keeps the rest for the guest', async () => {
      const { outbox, storage, sent, release, switchTo } = heldOpen()
      await queueThree(outbox)
      const first = outbox.flush()
      await vi.waitFor(() => expect(sent).toHaveLength(1))
      const second = outbox.flush()

      switchTo('account')
      release()
      await Promise.all([first, second])

      expect(sent).toEqual([{ id: 'n1', as: 'guest' }])
      expect(outbox.pending().map(item => item.id)).toEqual(['n2', 'n3'])
      // Still stored under the guest, so it is there again on the next launch as the guest.
      const reopened = outboxFor('guest', storage)
      await reopened.ready
      expect(reopened.getItems().map(item => item.id)).toEqual(['n2', 'n3'])
    })

    it('stops between writes when disposed, and never retries after', async () => {
      vi.useFakeTimers()
      const { outbox, sent, release } = heldOpen()
      await queueThree(outbox)
      const flushing = outbox.flush()
      await vi.waitFor(() => expect(sent).toHaveLength(1))
      outbox.dispose()
      release()
      await flushing
      await outbox.settled()
      await vi.advanceTimersByTimeAsync(10 * 60_000)
      await outbox.flush()
      expect(sent.map(entry => entry.id)).toEqual(['n1'])
      expect(outbox.pending()).toHaveLength(2)
      vi.useRealTimers()
    })

    it('stops after a failed write too, and on sign-out', async () => {
      let signedInAs: string | null = 'guest'
      const sent: string[] = []
      const outbox = outboxFor('guest', createMemoryStorage(), { ownsSession: () => signedInAs === 'guest', retryDelay: () => 60_000 })
      outbox.register('note:create', async (payload) => {
        const { id } = payload as { id: string }
        sent.push(id)
        if (id === 'n1') {
          signedInAs = null
          throw refused()
        }
      })
      await queueThree(outbox)
      await outbox.flush()
      expect(sent).toEqual(['n1'])
      expect(outbox.pending().map(item => item.id)).toEqual(['n2', 'n3'])
      outbox.dispose()
    })

    it('stores but does not send a write made once the session has changed', async () => {
      let signedInAs = 'account'
      const outbox = outboxFor('guest', createMemoryStorage(), { ownsSession: () => signedInAs === 'guest' })
      const run = vi.fn(async () => {})
      expect(await runOrQueue(outbox, 'note:create', { id: 'n1' }, 'n1', run)).toBe('queued')
      expect(run).not.toHaveBeenCalled()
      expect(outbox.pending()).toHaveLength(1)
      signedInAs = 'guest'
      outbox.register('note:create', async () => {})
      await outbox.flush()
      expect(outbox.pending()).toHaveLength(0)
    })

    it('does not send anything offline, and keeps it all for the guest', async () => {
      const send = vi.fn(async () => {})
      const offline = outboxFor('guest', createMemoryStorage(), { isOnline: () => false })
      offline.register('note:create', send)
      await queueThree(offline)
      await offline.flush()
      expect(send).not.toHaveBeenCalled()
      expect(offline.pending()).toHaveLength(3)
    })
  })

  it('keeps an expired session with the owning user', async () => {
    const storage = createMemoryStorage()
    const owner = outboxFor('user-a', storage)
    const other = createOutbox({
      storage,
      storageKey: scopeStorageKey('outbox', 'template', 'user-b'),
      userId: 'user-b',
      projectId: 'template',
    })

    owner.register('note:create', async () => {
      throw Object.assign(new Error('Token expired'), { status: 401 })
    })
    await owner.enqueue('note:create', { id: 'n1', title: 'A' }, 'n1')
    await owner.flush()

    expect(owner.getItems()[0]?.hold).toBe('auth')
    expect(owner.getItems()[0]?.userId).toBe('user-a')

    let otherCalls = 0
    other.register('note:create', async () => {
      otherCalls += 1
    })
    await other.flush()

    expect(otherCalls).toBe(0)
    expect(other.getItems()).toHaveLength(0)
    expect(owner.getItems()).toHaveLength(1)
  })

  it('does not replay another account queue', async () => {
    const storage = createMemoryStorage()
    const owner = outboxFor('user-a', storage)
    await owner.enqueue('note:create', { id: 'n1' }, 'n1')

    const other = createOutbox({
      storage,
      storageKey: scopeStorageKey('outbox', 'template', 'user-b'),
      userId: 'user-b',
      projectId: 'template',
    })
    let calls = 0
    other.register('note:create', async () => {
      calls += 1
    })
    await other.flush()

    expect(calls).toBe(0)
    expect(owner.getItems()).toHaveLength(1)
  })

  it('parks an unreadable storage version instead of replaying it', async () => {
    const storage = createMemoryStorage()
    const key = scopeStorageKey('outbox', 'template', 'user-a')
    await storage.set(key, {
      version: 99,
      items: [{ id: 'old', type: 'note:create', payload: {}, userId: 'user-a', projectId: 'template', createdAt: 1, attempts: 0 }],
    })

    const outbox = outboxFor('user-a', storage)
    await outbox.ready

    expect(outbox.getItems()).toHaveLength(0)
    expect(await storage.get(`${key}:unreadable`)).toMatchObject({ version: 99 })
  })

  describe('retries', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('never drops a write that keeps failing to reach the server', async () => {
      const onDrop = vi.fn()
      const outbox = outboxFor('user-a', createMemoryStorage(), { retryDelay: () => 60_000, onDrop })
      outbox.register('note:create', async () => {
        throw new TypeError('Failed to fetch')
      })
      await outbox.enqueue('note:create', { id: 'n1' }, 'n1')

      for (let i = 0; i < 12; i++)
        await outbox.flush()

      expect(outbox.getItems()).toHaveLength(1)
      expect(outbox.getItems()[0]).toMatchObject({ id: 'n1', attempts: 12, lastError: 'Failed to fetch' })
      expect(onDrop).not.toHaveBeenCalled()
      outbox.dispose()
    })

    it('asks again while the server is still working on it, and drops a 409 that says why', async () => {
      const onDrop = vi.fn()
      const outbox = outboxFor('user-a', createMemoryStorage(), { retryDelay: () => 60_000, onDrop })
      const answers = [
        { status: 504 },
        { status: 409, body: { errors: [{ message: 'This request is already being processed.' }] } },
        { status: 409, body: { errors: [{ message: 'Update the app.', data: { code: 'other-rules' } }] } },
      ]
      outbox.register('note:create', () => Promise.reject(Object.assign(new Error('No'), answers.shift())))
      await outbox.enqueue('note:create', { id: 'n1' }, 'n1')

      await outbox.flush()
      await outbox.flush()
      expect(outbox.getItems()).toHaveLength(1)
      expect(onDrop).not.toHaveBeenCalled()
      await outbox.flush()
      expect(outbox.getItems()).toHaveLength(0)
      expect(onDrop).toHaveBeenCalledOnce()
      outbox.dispose()
    })

    it('stops at the first retryable failure so later writes keep their order', async () => {
      const outbox = outboxFor('user-a', createMemoryStorage(), { retryDelay: () => 60_000 })
      const sent: string[] = []
      let down = true
      outbox.register('note:create', async (payload) => {
        const { id } = payload as { id: string }
        if (down && id === 'n1')
          throw serverDown()
        sent.push(id)
      })
      await outbox.enqueue('note:create', { id: 'n1' }, 'n1')
      await outbox.enqueue('note:create', { id: 'n2' }, 'n2')

      await outbox.flush()
      expect(sent).toEqual([])
      expect(outbox.getItems().map(item => item.id)).toEqual(['n1', 'n2'])

      down = false
      await outbox.flush()
      expect(sent).toEqual(['n1', 'n2'])
      expect(outbox.getItems()).toHaveLength(0)
      outbox.dispose()
    })

    it('flushes again by itself after a growing back-off', async () => {
      vi.useFakeTimers()
      const outbox = outboxFor('user-a')
      let calls = 0
      outbox.register('note:create', async () => {
        calls += 1
        if (calls < 3)
          throw serverDown()
      })
      await outbox.enqueue('note:create', { id: 'n1' }, 'n1')

      await outbox.flush()
      expect(calls).toBe(1)

      await vi.advanceTimersByTimeAsync(1999)
      expect(calls).toBe(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(calls).toBe(2)

      // The second wait is twice as long.
      await vi.advanceTimersByTimeAsync(2000)
      expect(calls).toBe(2)
      await vi.advanceTimersByTimeAsync(2000)
      expect(calls).toBe(3)
      expect(outbox.getItems()).toHaveLength(0)
    })

    it('stops retrying once disposed', async () => {
      vi.useFakeTimers()
      const outbox = outboxFor('user-a')
      let calls = 0
      outbox.register('note:create', async () => {
        calls += 1
        throw serverDown()
      })
      await outbox.enqueue('note:create', { id: 'n1' }, 'n1')
      await outbox.flush()
      outbox.dispose()

      await vi.advanceTimersByTimeAsync(10 * 60_000)
      await outbox.flush()
      expect(calls).toBe(1)
      expect(outbox.getItems()).toHaveLength(1)
    })

    it('retries a write runOrQueue could not send', async () => {
      vi.useFakeTimers()
      const outbox = outboxFor('user-a')
      const sent: string[] = []
      outbox.register('note:create', async (payload) => {
        sent.push((payload as { id: string }).id)
      })

      const result = await runOrQueue(outbox, 'note:create', { id: 'n1' }, 'n1', async () => {
        throw new TypeError('Failed to fetch')
      })
      expect(result).toBe('queued')
      expect(outbox.getItems()[0]?.attempts).toBe(1)

      await vi.advanceTimersByTimeAsync(2000)
      expect(sent).toEqual(['n1'])
      expect(outbox.getItems()).toHaveLength(0)
    })
  })

  describe('permanent refusals', () => {
    it('drops only the refused write, tells the app and sends the rest', async () => {
      const onDrop = vi.fn()
      const outbox = outboxFor('user-a', createMemoryStorage(), { onDrop })
      const sent: string[] = []
      outbox.register('note:create', async (payload) => {
        const { id } = payload as { id: string }
        if (id === 'n1')
          throw refused()
        sent.push(id)
      })
      await outbox.enqueue('note:create', { id: 'n1' }, 'n1')
      await outbox.enqueue('note:create', { id: 'n2' }, 'n2')

      await outbox.flush()

      expect(onDrop).toHaveBeenCalledTimes(1)
      expect(onDrop.mock.calls[0]?.[0]).toMatchObject({ id: 'n1' })
      expect(onDrop.mock.calls[0]?.[1]).toMatchObject({ status: 400 })
      expect(sent).toEqual(['n2'])
      expect(outbox.getItems()).toHaveLength(0)
    })

    it('calls onDrop when runOrQueue is refused', async () => {
      const onDrop = vi.fn()
      const outbox = outboxFor('user-a', createMemoryStorage(), { onDrop })

      await expect(runOrQueue(outbox, 'note:create', { id: 'n1' }, 'n1', async () => {
        throw refused()
      })).rejects.toMatchObject({ status: 400 })

      expect(onDrop).toHaveBeenCalledWith(expect.objectContaining({ id: 'n1' }), expect.objectContaining({ status: 400 }))
      expect(outbox.getItems()).toHaveLength(0)
    })
  })
})
