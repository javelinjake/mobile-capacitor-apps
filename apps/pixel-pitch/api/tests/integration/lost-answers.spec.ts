import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

// A costly request whose answer was lost, sent again. With the key it was first sent with (the app's `sendOnce`)
// the server replays the first answer. With a new key (the key lost with a restart, another tab) a request that
// names what the manager saw meets the state it made and is refused, instead of training or building twice.

const T0 = Date.UTC(2026, 10, 11, 12)

let payload: Payload
let manager: Session
let now = T0

async function setState(session: Session, patch: (current: GameResponse['club']['state']) => object) {
  const current = (await act(session, 'sync', {}, { at: now })).json as GameResponse
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, ...patch(current.club.state) } as never }, overrideAccess: true })
  return current
}

const ledgerRows = async (reason: string) => (await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: manager.user!.id } }, { reason: { equals: reason } }] }, depth: 0, overrideAccess: true, limit: 100 })).docs
const codeOf = (json: unknown) => (json as { errors?: Array<{ data?: { code?: string } }> }).errors?.[0]?.data?.code

beforeAll(async () => {
  payload = await boot()
  manager = await guest()
  await found(manager, T0)
})

describe('a training session sent again', () => {
  it('with its first key is answered as it was; with a new key, for the training seen, is refused', async () => {
    now += HOUR
    const club = await setState(manager, () => ({ coins: 100_000 }))
    const card = club.cards[0]
    const body = { cardId: card.id, pay: 'coins', trained: card.trained }
    const first = await act(manager, 'train', body, { at: now, key: 'train-once' })
    expect(first.status).toBe(200)
    const replay = await act(manager, 'train', body, { at: now, key: 'train-once' })
    expect(replay.json).toEqual(first.json)
    const again = await act(manager, 'train', body, { at: now })
    expect(again.status).toBe(400)
    expect(codeOf(again.json)).toBe('seen-changed')
    expect((await ledgerRows('train')).filter(row => row.ref === card.id)).toHaveLength(1)
    // The training as it stands now is a new session.
    const next = await act(manager, 'train', { ...body, trained: card.trained + 1 }, { at: now })
    expect(next.status).toBe(200)
  })

  it('from an app that names nothing trains as before, and a seen value that is not a number is refused', async () => {
    const club = (await act(manager, 'sync', {}, { at: now })).json as GameResponse
    const card = club.cards[0]
    expect((await act(manager, 'train', { cardId: card.id }, { at: now })).status).toBe(200)
    expect((await act(manager, 'train', { cardId: card.id, trained: 'two' }, { at: now })).status).toBe(400)
  })
})

describe('an instant stand level sent again', () => {
  it('is built once for the level the manager saw', async () => {
    now += HOUR
    await setState(manager, () => ({ coins: 100_000 }))
    const first = await act(manager, 'stadium/upgrade', { stand: 'west', level: 1 }, { at: now })
    expect(first.status).toBe(200)
    expect(first.json).toMatchObject({ stand: 'west', level: 1 })
    const again = await act(manager, 'stadium/upgrade', { stand: 'west', level: 1 }, { at: now })
    expect(again.status).toBe(400)
    expect(codeOf(again.json)).toBe('seen-changed')
    expect((await ledgerRows('stadium-upgrade')).filter(row => String(row.ref).startsWith('west:'))).toHaveLength(1)
  })
})
