import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { DEFAULT_CONFIG, projectOf, projectPrice } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 10, 12)
const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code
const banner = projectOf('banner', config)!

let payload: Payload
let erin: Session
let frank: Session

beforeAll(async () => {
  payload = await boot()
  erin = await guest()
  frank = await guest('bearer')
  await found(erin, T0, 'Erin FC')
  await found(frank, T0, 'Frank FC')
})

/** Every stand built in full, coins in hand, and a title in the cabinet. */
async function establish(session: Session, full = true) {
  const current = (await act(session, 'sync', {}, { at: T0 })).json as GameResponse
  const stands = config.stadium.stands.map(stand => stand.cost.length - (full ? 0 : 1))
  const state = { ...current.club.state, coins: 1_000_000, idle: { ...current.club.state.idle, stands, stadiumCollectedAt: T0 }, trophies: [{ tier: 2, at: T0 - HOUR, champion: true }] }
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: state as never }, overrideAccess: true })
}

describe('club projects', () => {
  it('builds a project for an honour at the price shown, finishes it by the server clock, and re-equips it free', async () => {
    await establish(frank, false)
    expect(codeOf(await act(frank, 'projects/start', { projectId: 'banner', honour: 'club:founded', cost: banner.coins }, { at: T0 }))).toBe('locked')

    await establish(erin)
    expect((await act(erin, 'projects/start', { projectId: 'banner', honour: 'club:founded' }, { at: T0 })).status).toBe(400)
    expect(codeOf(await act(erin, 'projects/start', { projectId: 'banner', honour: 'club:founded', cost: banner.coins + 1 }, { at: T0 }))).toBe('price-changed')
    expect(codeOf(await act(erin, 'projects/start', { projectId: 'monument', honour: 'club:founded', cost: projectOf('monument', config)!.coins }, { at: T0 }))).toBe('honour')

    const started = await act(erin, 'projects/start', { projectId: 'banner', honour: 'title:2', cost: banner.coins }, { at: T0 })
    expect(started.status, JSON.stringify(started.json)).toBe(200)
    expect(started.json.club.state.coins).toBe(1_000_000 - banner.coins)
    expect(started.json.club.state.projects.build).toMatchObject({ projectId: 'banner', edition: 1, readyAt: T0 + banner.hours * HOUR })
    expect(codeOf(await act(erin, 'projects/start', { projectId: 'plaque', honour: 'title:2', cost: projectOf('plaque', config)!.coins }, { at: T0 }))).toBe('building')

    // Finished on the next visit after its time, with the app closed in between.
    const later = (await act(erin, 'sync', {}, { at: T0 + banner.hours * HOUR })).json as GameResponse
    expect(later.club.state.projects.build).toBeNull()
    expect(later.club.state.projects.done).toEqual([expect.objectContaining({ id: 'banner:1', doneAt: T0 + banner.hours * HOUR })])
    expect(later.club.state.projects.equipped).toEqual({ banner: 'banner:1' })

    const second = await act(erin, 'projects/start', { projectId: 'banner', honour: 'club:founded', cost: projectPrice(banner, 2, config) }, { at: T0 + banner.hours * HOUR })
    expect(second.status, JSON.stringify(second.json)).toBe(200)
    const both = (await act(erin, 'sync', {}, { at: T0 + 2 * banner.hours * HOUR })).json as GameResponse
    expect(both.club.state.projects.equipped).toEqual({ banner: 'banner:2' })
    const coins = both.club.state.coins
    const back = await act(erin, 'projects/equip', { projectId: 'banner', doneId: 'banner:1' }, { at: T0 + 2 * banner.hours * HOUR })
    expect(back.status).toBe(200)
    expect(back.json.club.state.projects.equipped).toEqual({ banner: 'banner:1' })
    expect(back.json.club.state.coins).toBe(coins)

    // Frank cannot put Erin's project on show, and the ledger names both builds.
    expect(codeOf(await act(frank, 'projects/equip', { projectId: 'banner', doneId: 'banner:1' }, { at: T0 }))).toBe('not-built')
    const ledger = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: erin.user!.id } }, { reason: { equals: 'project' } }] }, depth: 0, overrideAccess: true, sort: 'createdAt' })
    expect(ledger.docs.map(row => [row.amount, row.ref])).toEqual([[-banner.coins, 'banner:1'], [-projectPrice(banner, 2, config), 'banner:2']])
  })
})
