import type { OperationStorage } from '../../src'
import { describe, expect, it } from 'vitest'
import { ApiError, createOperations, OPERATION_RETAIN_MS, operationAnswered, SERVER_KEY_RETENTION_MS, stableJson } from '../../src'

// A costly action keeps its Idempotency-Key until the server answers it, so an answer lost on the way back is asked
// for again with the same key (and replayed), never applied a second time with a new one.

function storage() {
  const data = new Map<string, string>()
  const store: OperationStorage = {
    get: async name => data.get(name) ?? null,
    set: async (name, value) => {
      data.set(name, value)
    },
  }
  return { store, data }
}

/** A server that applies each key once and replays it after, as `defineAction` does. */
function server() {
  const seen = new Map<string, number>()
  let applied = 0
  let dropNext = false
  return {
    get applied() {
      return applied
    },
    /** The next answer is lost on the way back, after the server applied it. */
    dropAnswer() {
      dropNext = true
    },
    async send(key: string) {
      if (!seen.has(key))
        seen.set(key, ++applied)
      if (dropNext) {
        dropNext = false
        throw new TypeError('Failed to fetch')
      }
      return { purchase: seen.get(key)! }
    },
  }
}

/** A send that notes its key and fails with `status`. */
function failing(keys: string[], status: number) {
  return async (key: string) => {
    keys.push(key)
    throw new ApiError(status, 'not now')
  }
}

const buy = (account = 'u1', shown = 'offer-1') => ({ account, action: '/game/packs/buy', body: { shown } })

function setup(clock = { at: 1_000 }, kept = storage()) {
  let n = 0
  return { ops: createOperations({ now: () => clock.at, storage: kept.store, newKey: () => `key-${++n}-${clock.at}` }), clock, kept }
}

describe('an intent whose answer was lost', () => {
  it('is sent again with its first key, so the server applies it once', async () => {
    const { ops } = setup()
    const api = server()
    api.dropAnswer()
    await expect(ops.run(buy(), key => api.send(key))).rejects.toThrow('Failed to fetch')
    expect(await ops.run(buy(), key => api.send(key))).toEqual({ purchase: 1 })
    expect(api.applied).toBe(1)
  })

  it('keeps its key through a restart', async () => {
    const kept = storage()
    const api = server()
    api.dropAnswer()
    await expect(setup({ at: 1_000 }, kept).ops.run(buy(), key => api.send(key))).rejects.toThrow()
    const restarted = setup({ at: 5_000 }, kept).ops
    expect(await restarted.unresolved('u1')).toHaveLength(1)
    expect(await restarted.run(buy(), key => api.send(key))).toEqual({ purchase: 1 })
    expect(api.applied).toBe(1)
    expect(await restarted.unresolved('u1')).toEqual([])
  })

  it('keeps its key while the server is failing, busy or still working on it', async () => {
    const { ops } = setup()
    const keys: string[] = []
    for (const status of [500, 503, 429, 408, 409])
      await expect(ops.run(buy(), failing(keys, status))).rejects.toThrow()
    expect(new Set(keys).size).toBe(1)
  })
})

describe('a settled intent', () => {
  it('answered, the same tap again is a deliberate second purchase with a new key', async () => {
    const { ops } = setup()
    const api = server()
    expect(await ops.run(buy(), key => api.send(key))).toEqual({ purchase: 1 })
    expect(await ops.run(buy(), key => api.send(key))).toEqual({ purchase: 2 })
    expect(api.applied).toBe(2)
  })

  it('refused, the next is a new intent', async () => {
    const { ops } = setup()
    const keys: string[] = []
    await expect(ops.run(buy(), failing(keys, 402))).rejects.toThrow()
    await ops.run(buy(), async key => keys.push(key))
    expect(keys[0]).not.toBe(keys[1])
    expect(operationAnswered(new ApiError(400, 'no'))).toBe(true)
    expect(operationAnswered(new TypeError('offline'))).toBe(false)
  })
})

describe('what makes an intent', () => {
  it('a changed offer, another account, another action: each its own key', async () => {
    const { ops } = setup()
    const first = await ops.begin(buy())
    expect((await ops.begin(buy('u1', 'offer-2'))).key).not.toBe(first.key)
    expect((await ops.begin(buy('u2'))).key).not.toBe(first.key)
    expect((await ops.begin({ ...buy(), action: '/game/packs/pro' })).key).not.toBe(first.key)
    expect((await ops.begin({ ...buy(), subject: 'quote-7' })).key).not.toBe(first.key)
    expect((await ops.begin(buy())).key).toBe(first.key)
  })

  it('the same body in another key order is the same intent', async () => {
    const { ops } = setup()
    const a = await ops.begin({ account: 'u1', action: '/x', body: { b: 1, a: [1, { d: 2, c: 3 }] } })
    const b = await ops.begin({ account: 'u1', action: '/x', body: { a: [1, { c: 3, d: 2 }], b: 1 } })
    expect(b.key).toBe(a.key)
    expect(stableJson({ b: 1, a: undefined })).toBe('{"b":1}')
  })

  it('another device has its own keys: the server\'s rules decide between them', async () => {
    const one = setup().ops
    const two = setup({ at: 2_000 }).ops
    expect((await one.begin(buy())).key).not.toBe((await two.begin(buy())).key)
  })

  it('a user change keeps the first account\'s unanswered intent for that account only', async () => {
    const { ops } = setup()
    await ops.begin(buy('u1'))
    expect(await ops.unresolved('u2')).toEqual([])
    expect(await ops.unresolved('u1', '/game/packs/buy')).toHaveLength(1)
  })
})

describe('keys kept', () => {
  it('let go after a day, well inside the server\'s week', async () => {
    const clock = { at: 1_000 }
    const { ops } = setup(clock)
    const first = await ops.begin(buy())
    clock.at += OPERATION_RETAIN_MS
    expect((await ops.begin(buy())).key).not.toBe(first.key)
    expect(() => createOperations({ now: () => 0, retainMs: SERVER_KEY_RETENTION_MS })).toThrow()
  })

  it('stores no more than the account id, action, intent and key', async () => {
    const { ops, kept } = setup()
    await ops.begin(buy())
    const stored = JSON.parse(kept.data.get('operations')!) as Array<Record<string, unknown>>
    expect(Object.keys(stored[0]).sort()).toEqual(['account', 'action', 'id', 'key', 'startedAt'])
  })

  it('a damaged store starts empty', async () => {
    const kept = storage()
    kept.data.set('operations', '{nope')
    const { ops } = setup({ at: 1_000 }, kept)
    expect(await ops.unresolved('u1')).toEqual([])
  })
})
