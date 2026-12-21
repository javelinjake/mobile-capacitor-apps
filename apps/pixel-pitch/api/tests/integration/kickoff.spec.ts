import type { FixtureResult, GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found } from './game-helpers'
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

describe('kick off now', () => {
  it('plays the next league match at once, stores it, pays it once, and answers a repeated request the same', async () => {
    const before = (await act(alice, 'sync', {}, { at: T0 + MIN })).json as GameResponse
    const response = await act(alice, 'league/kickoff', { fixtureNo: 0, gems: 0 }, { key: 'kickoff-1', at: T0 + 2 * MIN })
    expect(response.status).toBe(200)
    const game = response.json as GameResponse & { fixture: FixtureResult }
    expect(game.fixtures).toHaveLength(1)
    const fixture = game.fixtures[0]
    expect(fixture).toMatchObject({ no: 0, kickoffAt: T0 + 2 * MIN, tier: 1 })
    expect(game.club.state.league.fixtureNo).toBe(1)
    expect(game.club.state.coins).toBe(before.club.state.coins + fixture.coins)
    expect(game.club.state.idle.gems).toBe(before.club.state.idle.gems)

    const again = await act(alice, 'league/kickoff', { fixtureNo: 0, gems: 0 }, { key: 'kickoff-1', at: T0 + 2 * MIN })
    expect(again.json).toEqual(response.json)

    const owner = (await payload.findByID({ collection: 'clubs', id: game.club.id, depth: 0, overrideAccess: true })).owner
    const stored = await payload.find({ collection: 'fixtures', where: { and: [{ owner: { equals: owner } }, { no: { equals: 0 } }] }, depth: 0, overrideAccess: true })
    expect(stored.docs).toHaveLength(1)
    const rows = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: owner } }, { reason: { equals: 'matches' } }] }, depth: 0, overrideAccess: true })
    expect(rows.docs).toHaveLength(1)
    expect(rows.docs[0]).toMatchObject({ currency: 'coins', amount: fixture.coins })
  })

  it('kicks off only the caller\'s own match', async () => {
    const bobs = (await act(bob, 'sync', {}, { at: T0 + 3 * MIN })).json as GameResponse
    await act(alice, 'league/kickoff', { fixtureNo: 1, gems: 0 }, { at: T0 + 3 * MIN })
    const after = (await act(bob, 'sync', {}, { at: T0 + 3 * MIN })).json as GameResponse
    expect(after.club.state.league.fixtureNo).toBe(bobs.club.state.league.fixtureNo)
  })

  it('refuses a match or a price the player was not shown, and asks for both', async () => {
    const carol = await guest()
    await found(carol, T0, 'Carol FC')
    const shown = (await act(carol, 'sync', {}, { at: T0 + MIN })).json as GameResponse
    const no = shown.club.state.league.fixtureNo
    // No quote at all.
    expect((await act(carol, 'league/kickoff', {}, { at: T0 + 2 * MIN })).status).toBe(400)
    // A match that is not the next one: nothing is played or charged.
    const stale = await act(carol, 'league/kickoff', { fixtureNo: no - 1, gems: 0 }, { at: T0 + 2 * MIN })
    expect(stale.status).toBe(400)
    expect(JSON.stringify(stale.json)).toContain('kickoff-changed')
    const after = (await act(carol, 'sync', {}, { at: T0 + 2 * MIN })).json as GameResponse
    expect(after.club.state.league.fixtureNo).toBe(no)
    expect(after.club.state.idle.gems).toBe(shown.club.state.idle.gems)
  })
})
