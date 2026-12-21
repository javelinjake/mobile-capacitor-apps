import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, decideShown, found } from './game-helpers'
import { boot, guest } from './harness'

const T0 = Date.UTC(2026, 10, 12, 12)
const MIN = 60_000

let payload: Payload
let alice: Session
let bob: Session

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, T0)
  await found(bob, T0, 'Bob FC')
})

describe('the quest chain', () => {
  it('pays a step only once it is done, once, and answers a repeated request the same', async () => {
    expect((await act(alice, 'quests/claim', { stepId: 'open-pack' }, { at: T0 + MIN })).status).toBe(400)
    expect((await act(alice, 'quests/claim', {}, { at: T0 + MIN })).status).toBe(400)
    await act(alice, 'packs/open', { source: 'shelf' }, { at: T0 + 2 * MIN })
    await decideShown(alice, ['keep', 'keep', 'keep'], { at: T0 + 2 * MIN })
    const before = (await act(alice, 'sync', {}, { at: T0 + 3 * MIN })).json as GameResponse

    const response = await act(alice, 'quests/claim', { stepId: 'open-pack' }, { key: 'quest-1', at: T0 + 3 * MIN })
    expect(response.status).toBe(200)
    const game = response.json as GameResponse
    expect(game.club.state.quests.claimed).toEqual(['open-pack'])
    expect(game.club.state.coins).toBe(before.club.state.coins + 300)
    const again = await act(alice, 'quests/claim', { stepId: 'open-pack' }, { key: 'quest-1', at: T0 + 3 * MIN })
    expect(again.json).toEqual(response.json)
    // A new request for the same step is refused: it was claimed.
    expect((await act(alice, 'quests/claim', { stepId: 'open-pack' }, { at: T0 + 4 * MIN })).status).toBe(400)

    const owner = (await payload.findByID({ collection: 'clubs', id: game.club.id, depth: 0, overrideAccess: true })).owner
    const rows = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: owner } }, { reason: { equals: 'quest' } }] }, depth: 0, overrideAccess: true })
    expect(rows.docs.map(row => ({ currency: row.currency, amount: row.amount, ref: row.ref }))).toEqual([{ currency: 'coins', amount: 300, ref: 'open-pack' }])
  })

  it('claims only for the caller\'s own club', async () => {
    const bobs = (await act(bob, 'sync', {}, { at: T0 + 5 * MIN })).json as GameResponse
    expect(bobs.club.state.quests.claimed).toEqual([])
    expect((await act(bob, 'quests/claim', { stepId: 'open-pack' }, { at: T0 + 5 * MIN })).status).toBe(400)
  })
})
