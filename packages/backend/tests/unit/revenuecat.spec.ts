import type { PayloadRequest } from 'payload'
import type { PurchaseOptions } from '../../src/endpoints/revenuecat'
import { describe, expect, it, vi } from 'vitest'
import { createRevenueCatEndpoint, isRefund } from '../../src/endpoints/revenuecat'

// The webhook's own decisions, with the database stood in for: the integration tests cover it against Postgres.
vi.mock('../../src/transactions', () => ({ withTransaction: (_req: unknown, fn: () => Promise<unknown>) => fn(), lockName: async () => {} }))

type Doc = Record<string, unknown>

function fakePayload(events: Doc[] = []) {
  const created: Doc[] = []
  const payload = {
    db: { defaultIDType: 'number' },
    count: async () => ({ totalDocs: 0 }),
    find: async ({ where }: { where: { transactionId: { equals: string } } }) => ({ docs: events.filter(event => event.transactionId === where.transactionId.equals) }),
    findByID: async ({ id }: { id: number }) => ({ id }),
    create: async ({ data }: { data: Doc }) => {
      created.push(data)
      return data
    },
  }
  return { payload, created }
}

/** Like `send`, also answering every entitlement written. */
async function sendAndWatch(options: Omit<PurchaseOptions, 'secret'>, event: Doc) {
  const { payload, created } = fakePayload()
  const updates: Doc[] = []
  const watched = {
    ...payload,
    find: async (args: { collection: string, where: { transactionId?: { equals: string } } }) => args.collection === 'entitlements' ? { docs: [] } : payload.find(args as never),
    create: async (args: { collection: string, data: Doc }) => {
      if (args.collection === 'entitlements')
        updates.push(args.data)
      return payload.create(args)
    },
  }
  const endpoint = createRevenueCatEndpoint({ secret: 'shh', ...options })
  const req = {
    payload: watched,
    headers: new Headers({ authorization: 'Bearer shh' }),
    json: async () => ({ event: { id: 'evt', app_user_id: '7', ...event } }),
  } as unknown as PayloadRequest
  await endpoint.handler(req)
  return { record: created.find(doc => doc.eventId === 'evt')!, updates }
}

async function send(options: Omit<PurchaseOptions, 'secret'>, event: Doc, events: Doc[] = []) {
  const { payload, created } = fakePayload(events)
  const endpoint = createRevenueCatEndpoint({ secret: 'shh', ...options })
  const req = {
    payload,
    headers: new Headers({ authorization: 'Bearer shh' }),
    json: async () => ({ event: { id: 'evt', app_user_id: '7', ...event } }),
  } as unknown as PayloadRequest
  const response = await endpoint.handler(req)
  return { status: response.status, body: await response.json(), record: created[0] }
}

describe('the RevenueCat webhook', () => {
  it('knows a refund: a cancellation from customer support', () => {
    expect(isRefund({ type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT' })).toBe(true)
    expect(isRefund({ type: 'CANCELLATION', cancel_reason: 'UNSUBSCRIBE' })).toBe(false)
  })

  it('keeps what the app granted, so a refund can undo exactly that', async () => {
    const onEvent = vi.fn(async () => ({ granted: { productId: 'gems', rewards: [] } }))
    const { record } = await send({ onEvent }, { type: 'NON_RENEWING_PURCHASE', product_id: 'gems', transaction_id: 'tx', environment: 'PRODUCTION' })
    expect(onEvent).toHaveBeenCalledWith(expect.objectContaining({ kind: 'purchase' }))
    expect(record).toMatchObject({ result: 'applied', transactionId: 'tx', environment: 'PRODUCTION', granted: { productId: 'gems' } })
  })

  it('hands a refund the grant of the purchase it undoes, and refuses one with nothing standing to undo', async () => {
    const onEvent = vi.fn(async () => undefined)
    const paid = [{ eventId: 'buy', type: 'NON_RENEWING_PURCHASE', appUserId: '7', transactionId: 'tx', result: 'applied', granted: { productId: 'gems', rewards: [] } }]
    const refund = { type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', product_id: 'gems', transaction_id: 'tx' }

    expect((await send({ onEvent }, refund, paid)).record.result).toBe('refunded')
    expect(onEvent).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'refund', granted: paid[0].granted }))

    onEvent.mockClear()
    // Refunded already (the newest outcome on the transaction), or never paid here.
    expect((await send({ onEvent }, refund, [{ eventId: 'refund', type: 'CANCELLATION', appUserId: '7', transactionId: 'tx', result: 'refunded' }, ...paid])).record.result).toBe('not-purchased')
    expect((await send({ onEvent }, refund)).record.result).toBe('not-purchased')
    expect(onEvent).not.toHaveBeenCalled()
  })

  it('pays a transaction once, whatever other event later says it was paid', async () => {
    const onEvent = vi.fn(async () => ({ granted: { productId: 'gems' } }))
    const paid = [{ eventId: 'buy', type: 'INITIAL_PURCHASE', appUserId: '7', transactionId: 'tx', result: 'applied', granted: { productId: 'gems' } }]
    const again = { type: 'NON_RENEWING_PURCHASE', product_id: 'gems', transaction_id: 'tx' }
    expect((await send({ onEvent }, again, paid)).record.result).toBe('already-paid')
    expect(onEvent).not.toHaveBeenCalled()
  })

  it('never refunds from a user the event does not speak for', async () => {
    const onEvent = vi.fn(async () => undefined)
    const paid = [{ eventId: 'buy', type: 'NON_RENEWING_PURCHASE', appUserId: '8', transactionId: 'tx', result: 'applied', granted: {} }]
    const refund = { type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', transaction_id: 'tx' }
    expect((await send({ onEvent }, refund, paid)).record.result).toBe('owner-mismatch')
    expect(onEvent).not.toHaveBeenCalled()
    // RevenueCat merged user 8 into 7: the refund speaks for both, and is taken from 8, who was paid.
    expect((await send({ onEvent }, { ...refund, aliases: ['7', '8'] }, paid)).record.result).toBe('refunded')
    expect(onEvent).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'refund', user: { id: 8 } }))
  })

  it('refuses every sandbox event before touching anything when told to', async () => {
    const onEvent = vi.fn(async () => undefined)
    for (const type of ['INITIAL_PURCHASE', 'RENEWAL', 'EXPIRATION', 'REFUND_REVERSED']) {
      const { record, updates } = await sendAndWatch({ onEvent, sandbox: 'refuse' }, { type, environment: 'SANDBOX', entitlement_ids: ['pass'], transaction_id: 'tx' })
      expect(record.result).toBe('sandbox-refused')
      expect(updates).toEqual([])
    }
    const { record } = await send({ onEvent, sandbox: 'refuse' }, { type: 'CANCELLATION', cancel_reason: 'CUSTOMER_SUPPORT', environment: 'SANDBOX', transaction_id: 'tx' })
    expect(record.result).toBe('sandbox-refused')
    expect(onEvent).not.toHaveBeenCalled()
  })

  it('pays a sandbox purchase unless told to refuse them, and says so in the record', async () => {
    const onEvent = vi.fn(async () => undefined)
    const sandbox = { type: 'NON_RENEWING_PURCHASE', product_id: 'gems', environment: 'SANDBOX' }
    expect((await send({ onEvent }, sandbox)).record).toMatchObject({ result: 'applied', environment: 'SANDBOX' })
    onEvent.mockClear()
    expect((await send({ onEvent, sandbox: 'refuse' }, sandbox)).record.result).toBe('sandbox-refused')
    expect(onEvent).not.toHaveBeenCalled()
  })

  describe('looking up the user', () => {
    async function sendWith(findByID: (args: { disableErrors?: boolean }) => Promise<unknown>) {
      const { payload, created } = fakePayload()
      const onEvent = vi.fn(async () => undefined)
      const endpoint = createRevenueCatEndpoint({ secret: 'shh', onEvent })
      const req = {
        payload: { ...payload, findByID },
        headers: new Headers({ authorization: 'Bearer shh' }),
        json: async () => ({ event: { id: 'evt', app_user_id: '7', type: 'NON_RENEWING_PURCHASE', product_id: 'gems', transaction_id: 'tx' } }),
      } as unknown as PayloadRequest
      return { response: endpoint.handler(req), created, onEvent }
    }

    it('records an event for a user who does not exist as ignored, and answers 200', async () => {
      // Payload answers null for a missing document only when asked to with `disableErrors`.
      const { response, created, onEvent } = await sendWith(async ({ disableErrors }) => {
        if (!disableErrors)
          throw new Error('Not Found')
        return null
      })
      const answer = await response
      expect(answer.status).toBe(200)
      expect(await answer.json()).toEqual({ ok: true, result: 'ignored' })
      expect(created[0]).toMatchObject({ eventId: 'evt', result: 'ignored' })
      expect(onEvent).not.toHaveBeenCalled()
    })

    it('fails on any other database error, records nothing, so RevenueCat delivers it again', async () => {
      const { response, created, onEvent } = await sendWith(async () => {
        throw new Error('connection terminated')
      })
      await expect(response).rejects.toThrow('connection terminated')
      expect(created).toEqual([])
      expect(onEvent).not.toHaveBeenCalled()
    })
  })
})
