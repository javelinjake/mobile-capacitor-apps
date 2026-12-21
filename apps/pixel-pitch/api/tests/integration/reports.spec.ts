import type { Chance, FixtureResult, GameResponse, MatchReport, ReportSummary } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import { commentarySeed, commentate, DEFAULT_CONFIG, perfectTaps, playConfig, reportable } from '@ld/pixel-pitch-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { clearGameCache } from '../../cms/game/load'
import { act, found, HOUR, newClub } from './game-helpers'
import { boot, guest } from './harness'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 20, 12)

let payload: Payload
let alice: Session
let bob: Session
let now = T0

const read = (session: Session, path: string, body: unknown) => session.post(`/api/game/${path}`, body, { headers: { 'x-debug-now': String(now) } })
const page = async (session: Session, body: unknown = {}) => (await read(session, 'reports', body)).json as { reports: ReportSummary[], page: number, hasMore: boolean }
const one = async (session: Session, id: string) => read(session, 'reports/one', { id })

async function rowsOf(clubOwner: number) {
  return payload.find({ collection: 'match-reports', where: { owner: { equals: clubOwner } }, sort: '-playedAt', pagination: false, depth: 0, overrideAccess: true })
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, T0)
  await found(bob, T0, 'Bob FC')
})

afterAll(async () => {
  await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG } }, overrideAccess: true })
  clearGameCache()
})

describe('saved match reports', () => {
  it('saves the debut with both sides as they lined up and a replay for every chance', async () => {
    const response = await one(alice, 'debut')
    expect(response.status).toBe(200)
    const { report } = response.json as { report: MatchReport }
    expect(report).toMatchObject({ id: 'debut', competition: 'debut', revision: 1 })
    expect(report.ours).toMatchObject({ name: newClub.name, crest: newClub.crest, kit: { primary: newClub.kitPrimary, secondary: newClub.kitSecondary } })
    expect(report.ours.players).toHaveLength(5)
    expect(report.ours.players.every(player => player.playerId && player.rating && player.sprite)).toBe(true)
    expect(report.ours.players.map(player => player.shirt).sort()).toEqual([1, 2, 3, 4, 5])
    const chances = report.moments.filter(moment => moment.play)
    expect(chances.length).toBeGreaterThan(0)
    expect(chances.every(moment => moment.replay?.finish === moment.kind)).toBe(true)
  })

  it('saves every league match a catch-up plays, told exactly as the app tells it', async () => {
    now = T0 + HOUR
    const synced = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    expect(synced.fixtures.length).toBeGreaterThan(0)
    const list = await page(alice, { filter: 'league' })
    expect(list.reports.map(entry => entry.id)).toEqual(synced.fixtures.map(fixture => `league:${fixture.no}`).reverse())
    for (const fixture of synced.fixtures) {
      const { report } = (await one(alice, `league:${fixture.no}`)).json as { report: MatchReport }
      expect(report.score).toEqual([fixture.goalsFor, fixture.goalsAgainst])
      const told = commentate({ clubName: newClub.name, fixture: reportable(fixture), config, seed: commentarySeed(fixture) })
      expect(report.moments.map(moment => moment.outcome ?? moment.setup)).toEqual(told.map(moment => moment.outcome ?? moment.setup))
    }
    // The debut is a match of its own kind, and `all` lists both.
    expect((await page(alice, { filter: 'friendlies' })).reports.map(entry => entry.id)).toEqual(['debut'])
    expect((await page(alice)).reports.at(-1)!.id).toBe('debut')
  })

  it('answers only the caller\'s own matches', async () => {
    expect((await one(bob, 'league:0')).status).toBe(404)
    expect((await page(bob, { filter: 'league' })).reports).toEqual([])
    expect((await read(alice, 'reports', { filter: 'everything' })).status).toBe(400)
  })

  it('rewrites the report as its next revision when a Big Chance changes the result', async () => {
    const game = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    const club = await payload.findByID({ collection: 'clubs', id: game.club.id, depth: 0, overrideAccess: true })
    const stored = await payload.find({ collection: 'fixtures', where: { and: [{ owner: { equals: club.owner } }, { no: { equals: 0 } }] }, limit: 1, depth: 0, overrideAccess: true })
    const fixture = stored.docs[0] as unknown as FixtureResult
    const before = ((await one(alice, 'league:0')).json as { report: MatchReport }).report
    const chance: Chance = { fixtureNo: 0, kind: 'penalty', minute: 30, tier: fixture.tier, live: false, expiresAt: null, goalsFor: fixture.goalsFor, goalsAgainst: fixture.goalsAgainst, result: fixture.result }
    await payload.update({ collection: 'clubs', id: game.club.id, data: { state: { ...game.club.state, chances: [chance] } as never }, overrideAccess: true })
    const started = await act(alice, 'chance/start', { fixtureNo: 0 }, { at: now })
    const ticket = (started.json as GameResponse).club.state.ticket!
    const finished = await act(alice, 'chance/finish', { taps: perfectTaps('pens', ticket.seed, playConfig(config, ticket)) }, { at: now + 60_000 })
    expect(finished.status).toBe(200)

    const after = ((await one(alice, 'league:0')).json as { report: MatchReport }).report
    // The new score, then what the manager did: two revisions.
    expect(after).toMatchObject({ id: 'league:0', revision: 3, score: [fixture.goalsFor + 1, fixture.goalsAgainst] })
    const penalty = after.moments.find(moment => moment.play?.played === 'penalty')!
    expect(penalty.replay).toMatchObject({ family: 'penalty', finish: 'goal', played: 'penalty' })
    expect(after.live).toEqual([{ kind: 'penalty', minute: 30, outcome: 'scored', attempts: 1, shot: { across: expect.any(Number), up: expect.any(Number) }, keeper: expect.any(Number) }])
    expect(Math.abs(after.live![0].shot!.across)).toBeLessThanOrEqual(1)
    // The team that played is the team on the day, not changed by the revision.
    expect(after.ours).toEqual(before.ours)

    // A moment let go is kept too, beside it, and changes nothing else.
    const latest = (await act(alice, 'sync', {}, { at: now + 120_000 })).json as GameResponse
    const run: Chance = { ...chance, kind: 'dribble', minute: 61 }
    await payload.update({ collection: 'clubs', id: game.club.id, data: { state: { ...latest.club.state, chances: [run] } as never }, overrideAccess: true })
    expect((await act(alice, 'chance/skip', { fixtureNo: 0 }, { at: now + 180_000 })).status).toBe(200)
    const skipped = ((await one(alice, 'league:0')).json as { report: MatchReport }).report
    expect(skipped).toMatchObject({ revision: 4, score: after.score })
    expect(skipped.live).toEqual([after.live![0], { kind: 'dribble', minute: 61, outcome: 'let-go', attempts: 0 }])
  })

  it('keeps the newest reports up to the limit, and favourites besides', async () => {
    const owner = (await payload.find({ collection: 'match-reports', where: { reportId: { equals: 'debut' } }, depth: 0, overrideAccess: true })).docs
    const aliceOwner = Number((owner.find(row => (row.report as unknown as MatchReport).ours.name === newClub.name)!.owner as number))
    const rows = await rowsOf(aliceOwner)
    const favourite = rows.docs.at(-1)!
    await payload.update({ collection: 'match-reports', id: favourite.id, data: { favourite: true }, overrideAccess: true })
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG, matchday: { ...DEFAULT_CONFIG.matchday, history: { keep: 2, favourites: 10 } } } }, overrideAccess: true })
    clearGameCache()

    now += 6 * HOUR
    const synced = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    expect(synced.fixtures.length).toBeGreaterThan(0)
    const kept = await rowsOf(aliceOwner)
    const newest = synced.fixtures.slice(-2).map(fixture => `league:${fixture.no}`).reverse()
    expect(kept.docs.map(row => row.reportId)).toEqual([...newest, favourite.reportId])
    expect((await page(alice, { filter: 'favourites' })).reports.map(entry => entry.id)).toEqual([favourite.reportId])
  })

  it('pins a match as a favourite and back, only the caller\'s own, up to the limit', async () => {
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG, matchday: { ...DEFAULT_CONFIG.matchday, history: { keep: 60, favourites: 2 } } } }, overrideAccess: true })
    clearGameCache()
    const ids = (await page(alice)).reports.filter(entry => !entry.favourite).map(entry => entry.id)
    expect(ids.length).toBeGreaterThan(1)
    const pin = (session: Session, id: string, favourite: boolean) => act(session, 'reports/favourite', { id, favourite }, { at: now })

    // Bob cannot pin Alice's match: to him it does not exist.
    expect((await pin(bob, ids[0], true)).status).toBe(404)
    const first = await pin(alice, ids[0], true)
    expect(first.status).toBe(200)
    expect(first.json).toEqual({ id: ids[0], favourite: true, favourites: 2, limit: 2 })
    // Pinning it again changes nothing; a third favourite is refused while two are kept.
    expect((await pin(alice, ids[0], true)).json).toMatchObject({ favourite: true, favourites: 2 })
    const full = await pin(alice, ids[1], true)
    expect(full.status).toBe(409)
    expect(full.json).toMatchObject({ errors: [expect.objectContaining({ data: { code: 'favourites-full' } })] })
    expect((await one(alice, ids[1])).json).toMatchObject({ favourite: false })

    expect((await pin(alice, ids[0], false)).json).toMatchObject({ favourite: false, favourites: 1 })
    expect((await pin(alice, ids[1], true)).json).toMatchObject({ favourite: true, favourites: 2 })
    const summary = (await page(alice, { filter: 'favourites' })).reports.find(entry => entry.id === ids[1])
    expect(summary?.favourite).toBe(true)
    expect(summary?.key === null || /^\d+′ /.test(summary!.key.label)).toBe(true)
  })

  it('reads with no Idempotency-Key and refuses a report id that is not one', async () => {
    expect((await alice.post('/api/game/reports/one', { id: '' }, { headers: { 'idempotency-key': randomUUID() } })).status).toBe(400)
  })
  it('prunes an old favourite immediately on removal', async () => {
    const oldest = (await page(alice, { filter: 'favourites' })).reports.at(-1)!
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG, matchday: { ...DEFAULT_CONFIG.matchday, history: { keep: 1, favourites: 10 } } } }, overrideAccess: true })
    clearGameCache()
    const response = await act(alice, 'reports/favourite', { id: oldest.id, favourite: false }, { at: now })
    expect(response.status).toBe(200)
    expect((await one(alice, oldest.id)).status).toBe(404)
  })
})
