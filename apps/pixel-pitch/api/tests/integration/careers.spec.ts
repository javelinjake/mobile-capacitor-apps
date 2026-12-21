import type { Career, Chance, FixtureResult, GameResponse, MatchReport } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { DEFAULT_CONFIG, reportCareerParts } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, HOUR, perfectPenaltyTaps, savedReport } from './game-helpers'
import { boot, guest } from './harness'

const T0 = Date.UTC(2026, 10, 22, 12)

let payload: Payload
let carol: Session
let dave: Session

const total = (careers: Record<string, Career>, pick: (career: Career) => number) => Object.values(careers).reduce((sum, career) => sum + pick(career), 0)

beforeAll(async () => {
  payload = await boot()
  carol = await guest()
  dave = await guest('bearer')
  await found(carol, T0, 'Carol City')
  await found(dave, T0, 'Dave Rovers')
})

describe('player careers', () => {
  it('credits the starters of every saved match in the same write as the club, friendlies apart', async () => {
    const synced = (await act(carol, 'sync', {}, { at: T0 + 12 * HOUR })).json as GameResponse
    expect(synced.fixtures.length).toBeGreaterThan(0)
    const careers = synced.club.state.careers
    const reports = (await Promise.all(synced.fixtures.map(fixture => savedReport(payload, carol, `league:${fixture.no}`)))) as MatchReport[]
    const credited = reports.flatMap(report => [...reportCareerParts(report).values()])
    expect(total(careers, career => career.stats.apps)).toBe(credited.reduce((sum, part) => sum + part.stats.apps, 0))
    expect(total(careers, career => career.stats.goals)).toBe(credited.reduce((sum, part) => sum + part.stats.goals, 0))
    // The first match is a friendly: an appearance kept apart.
    expect(total(careers, career => career.friendly.apps)).toBeGreaterThan(0)
  })

  it('takes a revised match back before counting it again: one appearance, the late goal once', async () => {
    const game = (await act(carol, 'sync', {}, { at: T0 + 12 * HOUR })).json as GameResponse
    const club = await payload.findByID({ collection: 'clubs', id: game.club.id, depth: 0, overrideAccess: true })
    const stored = await payload.find({ collection: 'fixtures', where: { and: [{ owner: { equals: club.owner } }, { no: { equals: 0 } }] }, limit: 1, depth: 0, overrideAccess: true })
    const fixture = stored.docs[0] as unknown as FixtureResult
    const before = game.club.state.careers
    const told = (await savedReport(payload, carol, 'league:0'))!
    const chance: Chance = { fixtureNo: 0, kind: 'penalty', minute: 30, tier: fixture.tier, live: false, expiresAt: null, goalsFor: fixture.goalsFor, goalsAgainst: fixture.goalsAgainst, result: fixture.result }
    // Simulate rolling retention while the decision stays banked.
    const original = await payload.find({ collection: 'match-reports', where: { and: [{ owner: { equals: club.owner } }, { reportId: { equals: told.id } }] }, limit: 1, overrideAccess: true })
    await payload.delete({ collection: 'match-reports', id: original.docs[0]!.id, overrideAccess: true })
    await payload.update({ collection: 'clubs', id: game.club.id, data: { state: { ...game.club.state, pendingReports: { [told.id]: told }, chances: [chance] } as never }, overrideAccess: true })
    const ticket = ((await act(carol, 'chance/start', { fixtureNo: 0 }, { at: T0 + 12 * HOUR })).json as GameResponse).club.state.ticket!
    const finished = (await act(carol, 'chance/finish', { taps: perfectPenaltyTaps(ticket) }, { at: T0 + 12 * HOUR + 60_000 })).json as GameResponse
    expect(finished.club.state.pendingReports?.[told.id]).toBeUndefined()
    const after = finished.club.state.careers
    expect(total(after, career => career.stats.apps)).toBe(total(before, career => career.stats.apps))
    // Only the converted penalty changes scorer credit.
    const retold = (await savedReport(payload, carol, 'league:0'))!
    expect(retold.revision).toBeGreaterThan(told.revision)
    const was = reportCareerParts(told)
    const now = reportCareerParts(retold)
    for (const [playerId, part] of now)
      expect(after[playerId]!.stats.goals - (before[playerId]?.stats.goals ?? 0)).toBe(part.stats.goals - (was.get(playerId)?.stats.goals ?? 0))
    expect(total(after, career => career.stats.goals) - total(before, career => career.stats.goals)).toBe(1)
  })

  it('saves a side without changing the starting five and accepts one weekly choice', async () => {
    const user = await guest()
    const monday = T0 + 24 * HOUR
    await found(user, monday, 'Phoenix')
    const at = monday + 48 * HOUR
    const game = (await act(user, 'sync', {}, { at })).json as GameResponse
    const { formation, lineup } = game.club.state
    const saved = await act(user, 'lineup', { formation, lineup: [...lineup].reverse(), saveAs: 'Custom' }, { at })
    expect(saved.status).toBe(200)
    expect((saved.json as GameResponse).club.state.lineup).toEqual(lineup)
    expect((saved.json as GameResponse).club.state.savedSides?.Custom?.players).toHaveLength(5)
    const id = game.club.state.highlights!.nominees[0]!.id
    const choice = await act(user, 'goal-choice', { id }, { at })
    expect(choice.status).toBe(200)
    expect((choice.json as GameResponse).club.state.highlights?.winners[0]?.id).toBe(id)
    expect((await act(user, 'goal-choice', { id }, { at })).status).toBe(400)
  })

  it('wears only an earned shirt, on a footballer the caller owns', async () => {
    const game = (await act(carol, 'sync', {}, { at: T0 + 12 * HOUR })).json as GameResponse
    const playerId = game.cards[0]!.playerId
    const locked = await act(carol, 'shirt', { playerId, shirt: 'gold' }, { at: T0 + 12 * HOUR })
    expect(locked.status).toBe(400)
    expect(locked.json).toMatchObject({ errors: [expect.objectContaining({ data: { code: 'shirt-locked' } })] })
    expect((await act(carol, 'shirt', { playerId, shirt: 'sparkly' }, { at: T0 + 12 * HOUR })).status).toBe(400)
    const daves = ((await act(dave, 'sync', {}, { at: T0 + 12 * HOUR })).json as GameResponse).cards.map(card => card.playerId)
    const notHis = game.cards.find(card => !daves.includes(card.playerId))
    if (notHis)
      expect((await act(dave, 'shirt', { playerId: notHis.playerId, shirt: null }, { at: T0 + 12 * HOUR })).status).toBe(400)
    // Taking a shirt off is always allowed, and changes nothing else.
    const off = (await act(carol, 'shirt', { playerId, shirt: null }, { at: T0 + 12 * HOUR })).json as GameResponse
    expect(off.club.state.careers[playerId]?.shirt ?? null).toBeNull()
    expect(off.club.state.coins).toBe(game.club.state.coins)
  })

  it('leaves careers alone with the switch off', async () => {
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG, matchday: { ...DEFAULT_CONFIG.matchday, switches: { ...DEFAULT_CONFIG.matchday.switches, careers: false } } } }, overrideAccess: true })
    const { clearGameCache } = await import('../../cms/game/load')
    clearGameCache()
    const before = ((await act(dave, 'sync', {}, { at: T0 + 12 * HOUR })).json as GameResponse).club.state.careers
    const after = ((await act(dave, 'sync', {}, { at: T0 + 30 * HOUR })).json as GameResponse).club.state.careers
    expect(after).toEqual(before)
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG } }, overrideAccess: true })
    clearGameCache()
  })
})
