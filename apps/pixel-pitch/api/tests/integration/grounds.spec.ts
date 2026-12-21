import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { academyOffer, DEFAULT_CONFIG, generateCatalogue } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

const T0 = Date.UTC(2026, 10, 12, 12)
const MIN = 60_000
const physio = DEFAULT_CONFIG.grounds.buildings.find(building => building.id === 'physio')!
const catalogue = generateCatalogue(DEFAULT_CONFIG)
const training = DEFAULT_CONFIG.grounds.buildings.find(building => building.id === 'training')!

let payload: Payload
let alice: Session
let bob: Session

async function setState(session: Session, at: number, patch: (current: GameResponse['club']['state']) => object) {
  const current = (await act(session, 'sync', {}, { at })).json as GameResponse
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, ...patch(current.club.state) } as never }, overrideAccess: true })
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, T0)
  await found(bob, T0, 'Bob FC')
})

describe('the club\'s grounds', () => {
  it('builds the Physio Room\'s first level at once, for its price, once, and answers a repeated request the same', async () => {
    // Nothing piled up in the stadium yet: a build collects the pile first, and this one is about the price alone.
    await setState(alice, T0 + MIN, state => ({ coins: 100_000, idle: { ...state.idle, stadiumCollectedAt: T0 + 2 * MIN } }))
    const response = await act(alice, 'grounds/build', { id: 'physio' }, { key: 'physio-1', at: T0 + 2 * MIN })
    expect(response.status).toBe(200)
    const game = response.json as GameResponse
    expect(game.club.state.grounds.levels).toEqual({ physio: 1 })
    expect(game.club.state.coins).toBe(100_000 - physio.levels[0].cost)
    const again = await act(alice, 'grounds/build', { id: 'physio' }, { key: 'physio-1', at: T0 + 2 * MIN })
    expect(again.json).toEqual(response.json)

    const owner = (await payload.findByID({ collection: 'clubs', id: game.club.id, depth: 0, overrideAccess: true })).owner
    const rows = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: owner } }, { reason: { equals: 'ground' } }] }, depth: 0, overrideAccess: true })
    expect(rows.docs.map(row => ({ amount: row.amount, ref: row.ref }))).toEqual([{ amount: -physio.levels[0].cost, ref: 'physio:1' }])
  })

  it('takes its time at a later level, one build at a time, and is finished by the server\'s clock', async () => {
    const at = T0 + 3 * MIN
    const started = await act(alice, 'grounds/build', { id: 'physio' }, { at })
    expect(started.status).toBe(200)
    const readyAt = at + physio.levels[1].buildMinutes * MIN
    expect((started.json as GameResponse).club.state.grounds.build).toEqual({ kind: 'ground', id: 'physio', level: 2, readyAt })
    const busy = await act(alice, 'stadium/upgrade', { stand: 'north' }, { at: at + MIN })
    expect(busy.status).toBe(400)
    expect(JSON.stringify(busy.json)).toContain('building')
    const done = (await act(alice, 'sync', {}, { at: readyAt + HOUR })).json as GameResponse
    expect(done.club.state.grounds).toEqual({ levels: { physio: 2 }, build: null, training: [], academy: { picks: 0, nextAt: 0 } })
  })

  it('refuses a building there is not, and builds only for the caller\'s own club', async () => {
    expect((await act(alice, 'grounds/build', { id: 'roof' }, { at: T0 + 2 * HOUR })).status).toBe(400)
    expect((await act(alice, 'grounds/build', {}, { at: T0 + 2 * HOUR })).status).toBe(400)
    const bobs = (await act(bob, 'sync', {}, { at: T0 + 2 * HOUR })).json as GameResponse
    expect(bobs.club.state.grounds).toEqual({ levels: {}, build: null, training: [], academy: { picks: 0, nextAt: 0 } })
  })

  it('trains a player at the Training Ground, +1 trained when collected after the session, and only the caller\'s own player', async () => {
    const at = T0 + 3 * HOUR
    await setState(alice, at, current => ({ coins: 100_000, league: { ...current.league, tier: 2 } }))
    expect((await act(alice, 'grounds/build', { id: 'training' }, { at: at + MIN })).status).toBe(200)
    const before = (await act(alice, 'sync', {}, { at: at + MIN })).json as GameResponse
    const card = before.cards[0]
    const bobs = (await act(bob, 'sync', {}, { at: at + MIN })).json as GameResponse
    expect((await act(bob, 'grounds/training/start', { cardId: card.id }, { at: at + 2 * MIN })).status).toBe(400)
    expect((await act(bob, 'grounds/training/start', { cardId: bobs.cards[0].id }, { at: at + 2 * MIN })).status).toBe(400)

    const started = await act(alice, 'grounds/training/start', { cardId: card.id }, { key: 'train-1', at: at + 2 * MIN })
    expect(started.status).toBe(200)
    const readyAt = at + 2 * MIN + training.levels[0].trainMinutes * MIN
    expect((started.json as GameResponse).club.state.grounds.training).toEqual([{ cardId: card.id, readyAt }])
    expect((await act(alice, 'grounds/training/start', { cardId: card.id }, { key: 'train-1', at: at + 2 * MIN })).json).toEqual(started.json)
    expect((await act(alice, 'sell', { cardId: card.id }, { at: at + 3 * MIN })).status).toBe(400)
    expect((await act(alice, 'grounds/training/collect', {}, { at: at + 4 * MIN })).status).toBe(400)

    const collected = await act(alice, 'grounds/training/collect', {}, { at: readyAt })
    expect(collected.status).toBe(200)
    const after = collected.json as GameResponse
    expect(after.cards.find(entry => entry.id === card.id)!.trained).toBe(card.trained + 1)
    expect(after.club.state.grounds.training).toEqual([])
  })

  it('signs a player from the academy\'s intake, free, once an intake, and the same three the app shows', async () => {
    const at = T0 + 6 * HOUR
    await setState(alice, at, current => ({ coins: 100_000, league: { ...current.league, tier: 4 }, grounds: { ...current.grounds, training: [] } }))
    expect((await act(alice, 'grounds/build', { id: 'academy' }, { at: at + MIN })).status).toBe(200)
    const before = (await act(alice, 'sync', {}, { at: at + MIN })).json as GameResponse
    const offer = academyOffer(before.club.state, before.cards, before.club.id, catalogue, DEFAULT_CONFIG)
    expect(offer).toHaveLength(3)
    expect((await act(bob, 'grounds/academy/pick', { playerId: offer[0].id }, { at: at + 2 * MIN })).status).toBe(400)

    const picked = await act(alice, 'grounds/academy/pick', { playerId: offer[0].id }, { key: 'academy-1', at: at + 2 * MIN })
    expect(picked.status).toBe(200)
    const after = picked.json as GameResponse
    expect(after.club.state.coins).toBe(before.club.state.coins)
    expect(after.cards.some(card => card.playerId === offer[0].id)).toBe(true)
    expect(after.club.state.grounds.academy.picks).toBe(1)
    expect((await act(alice, 'grounds/academy/pick', { playerId: offer[0].id }, { key: 'academy-1', at: at + 2 * MIN })).json).toEqual(picked.json)
    expect((await act(alice, 'grounds/academy/pick', { playerId: offer[1].id }, { at: at + 3 * MIN })).status).toBe(400)
  })
})
