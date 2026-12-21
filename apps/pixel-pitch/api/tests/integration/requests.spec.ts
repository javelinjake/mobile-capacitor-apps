import type { GameResponse, PlayerRequest } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { dayIndex, DEFAULT_CONFIG, FOOTBALLERS, requestMatches, requestPrice, withTeams } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found } from './game-helpers'
import { boot, guest } from './harness'

const config = DEFAULT_CONFIG
const catalogue = withTeams(FOOTBALLERS, config)
const T0 = Date.UTC(2026, 10, 10, 12)
const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code

let payload: Payload
let dana: Session

beforeAll(async () => {
  payload = await boot()
  dana = await guest()
  await found(dana, T0, 'Dana FC')
})

async function setClub(tier: number, coins: number) {
  const current = (await act(dana, 'sync', {}, { at: T0 })).json as GameResponse
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, coins, league: { ...current.club.state.league, tier } } as never }, overrideAccess: true })
  return (await act(dana, 'sync', {}, { at: T0 })).json as GameResponse
}

describe('player requests', () => {
  it('signs the chosen footballer at the price shown, once a day, and only from the league they open at', async () => {
    const request: PlayerRequest = { kind: 'position', target: 'GK' }
    const day = dayIndex(T0, config)

    const low = await setClub(1, 500_000)
    const [first] = requestMatches(request, { state: low.club.state, cards: low.cards, catalogue, config })
    const send = (body: Record<string, unknown>) => act(dana, 'transfer/request', body, { at: T0 })
    const refusedLow = await send({ request, playerId: first!.player.id, day, price: first!.price })
    expect(refusedLow.status).toBe(400)
    expect(codeOf(refusedLow)).toBe('request-limit')

    const club = await setClub(config.market.requests.fromTier, 500_000)
    const matches = requestMatches(request, { state: club.club.state, cards: club.cards, catalogue, config })
    const chosen = matches.find(match => match.player.rarity === 'pro') ?? matches[0]!
    expect(chosen.price).toBe(requestPrice(chosen.player, config))

    expect((await send({ request: { kind: 'wish', target: 'GK' }, playerId: chosen.player.id, day, price: chosen.price })).status).toBe(400)
    expect(codeOf(await send({ request, playerId: chosen.player.id, day: day - 1, price: chosen.price }))).toBe('expired')
    expect(codeOf(await send({ request, playerId: chosen.player.id, day, price: chosen.price - 1 }))).toBe('price-changed')
    const outfield = catalogue.find(player => player.position === 'FWD' && !player.altPosition)!
    expect(codeOf(await send({ request, playerId: outfield.id, day, price: requestPrice(outfield, config) }))).toBe('not-offered')

    const bought = await send({ request, playerId: chosen.player.id, day, price: chosen.price })
    expect(bought.status, JSON.stringify(bought.json)).toBe(200)
    expect(bought.json.club.state.coins).toBe(500_000 - chosen.price)
    expect(bought.json.club.state.transfers.requests).toBe(1)
    expect(bought.json.cards.some((card: { playerId: string }) => card.playerId === chosen.player.id)).toBe(true)
    const ledger = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: dana.user!.id } }, { reason: { equals: 'request' } }] }, depth: 0, overrideAccess: true })
    expect(ledger.docs).toHaveLength(1)
    expect(ledger.docs[0]).toMatchObject({ currency: 'coins', amount: -chosen.price, ref: chosen.player.id })

    const again = matches.find(match => match.player.id !== chosen.player.id)!
    const second = await send({ request, playerId: again.player.id, day, price: again.price })
    expect(codeOf(second)).toBe('request-limit')
    const after = (await act(dana, 'sync', {}, { at: T0 })).json as GameResponse
    expect(after.club.state.coins).toBe(500_000 - chosen.price)
  })
})
