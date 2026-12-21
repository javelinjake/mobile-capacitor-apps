import type { ClubState, GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { crewWeek, crewWeekStart, cupRating, DEFAULT_CONFIG, evenSnapshot } from '@ld/pixel-pitch-core'
import { sql } from '@payloadcms/db-postgres'
import { beforeAll, describe, expect, it } from 'vitest'
import { findCupSides } from '../../cms/cup/opponents'
import { act, DAY, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

// Real clubs in level cups: another player's club, as its newest line-up, is met in a cup round; that player's club
// is not touched, and nothing says who owns it.

const config = DEFAULT_CONFIG
/** Noon on a Monday, UK time: a six-round Grand Cup starts only on a Monday. */
const MONDAY = crewWeekStart(crewWeek(Date.UTC(2026, 11, 7, 12), config), config) + 12 * HOUR
/** The Grand League, where no other spec's clubs are. */
const GRAND = 12

let payload: Payload
let alice: Session
let bob: Session

const sync = async (session: Session, at: number) => (await act(session, 'sync', {}, { at })).json as GameResponse
async function moveTo(session: Session, at: number, patch: (state: ClubState) => Partial<ClubState>) {
  const current = await sync(session, at)
  const state = { ...current.club.state, ...patch(current.club.state) }
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: state as never, tier: state.league.tier }, overrideAccess: true })
  return current.club.id
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, MONDAY - 3 * DAY, 'Alice Athletic')
  await found(bob, MONDAY - 3 * DAY, 'Bob Rovers')
})

describe('real clubs in level cups', () => {
  it('meets another player\'s club as its newest line-up, and leaves that club alone', async () => {
    // Bob in the Grand League with a line-up rated for its first round.
    const bobClub = await moveTo(bob, MONDAY - DAY, state => ({ league: { ...state.league, tier: GRAND } }))
    const target = cupRating(GRAND, 1, config)
    await payload.update({ collection: 'lineup-snapshots', where: { owner: { equals: bob.user!.id } }, data: { score: target }, overrideAccess: true })
    const bobBefore = await payload.findByID({ collection: 'clubs', id: bobClub, depth: 0, overrideAccess: true })

    // Alice goes up there too, and enters the Grand Cup on Monday.
    await moveTo(alice, MONDAY - DAY, state => ({ league: { ...state.league, tier: GRAND }, cups: { ...state.cups, run: null } }))
    const answer = await act(alice, 'sync', {}, { at: MONDAY })
    const run = (answer.json as GameResponse).club.state.cups.run!
    expect(run).toMatchObject({ cup: 'grand-cup', tier: GRAND })
    expect(run.sides?.[0]).toMatchObject({ name: 'Bob Rovers', rating: target })
    // Only the club's look and line-up: nothing that says who owns it.
    expect(Object.keys(run.sides![0]!).sort()).toEqual(['crest', 'kitPrimary', 'kitSecondary', 'lineup', 'name', 'rating'])
    expect(JSON.stringify(run.sides)).not.toContain(`"owner"`)

    const played = await alice.post('/api/cup/play-tie', {}, { headers: { 'idempotency-key': crypto.randomUUID(), 'x-debug-now': String(MONDAY + HOUR) } })
    expect(played.status).toBe(200)
    expect(played.json.opponent).toMatchObject({ name: 'Bob Rovers', club: { crest: expect.any(Number) } })
    const bobAfter = await payload.findByID({ collection: 'clubs', id: bobClub, depth: 0, overrideAccess: true })
    expect(bobAfter.version).toBe(bobBefore.version)
    expect(bobAfter.state).toEqual(bobBefore.state)
  })

  it('does not look again once the club is in this week\'s cup', async () => {
    const state = (await sync(alice, MONDAY + 2 * HOUR)).club.state
    const sides = await findCupSides({ payload } as never, { ownerId: alice.user!.id, clubId: 0, state, now: MONDAY + 2 * HOUR, config, serverSecret: 'x' })
    expect(sides).toBeUndefined()
  })
})

describe('the search at launch scale', () => {
  it('finds a cup\'s sides among 20,000 clubs at a level quickly', async () => {
    const db = (payload.db as unknown as { drizzle: { execute: (query: ReturnType<typeof sql>) => Promise<{ rows: Array<{ id: number }> }> } }).drizzle
    const CLUBS = 20_000
    const lineup = evenSnapshot('2-2', 80)
    for (let start = 0; start < CLUBS; start += 1000) {
      const count = Math.min(1000, CLUBS - start)
      const users = await db.execute(sql`INSERT INTO "users" ("email") VALUES ${sql.join(Array.from({ length: count }, (_, index) => sql`(${`load-cup-${start + index}@example.com`})`), sql`, `)} RETURNING "id"`)
      const ids = users.rows.map(row => row.id)
      await db.execute(sql`INSERT INTO "clubs" ("owner_id", "name", "crest", "kit_primary", "kit_secondary", "state", "version", "tier") VALUES ${sql.join(ids.map((id, index) => sql`(${id}, ${`Load ${start + index}`}, 0, '#000000', '#ffffff', '{}'::jsonb, 1, ${7 + ((start + index) % 5)})`), sql`, `)}`)
      const snapshot = (id: number, index: number, age: number) => sql`(${id}, ${new Date(MONDAY - age).toISOString()}, '2-2', ${JSON.stringify(lineup.players)}::jsonb, ${JSON.stringify(lineup.names)}::jsonb, 0, ${60 + ((start + index) % 400) / 10})`
      await db.execute(sql`INSERT INTO "lineup_snapshots" ("owner_id", "at", "formation", "players", "names", "bonus", "score") VALUES ${sql.join(ids.flatMap((id, index) => [snapshot(id, index, DAY), snapshot(id, index, 3 * DAY)]), sql`, `)}`)
    }
    const state = { ...(await sync(alice, MONDAY + 3 * HOUR)).club.state }
    const stadium = { ...state, league: { ...state.league, tier: 8 }, cups: { ...state.cups, run: null } }
    const started = Date.now()
    const sides = await findCupSides({ payload } as never, { ownerId: alice.user!.id, clubId: 1, state: stadium, now: MONDAY + 3 * HOUR, config, serverSecret: 'x' })
    const took = Date.now() - started
    expect(sides?.sides).toHaveLength(5)
    expect(sides!.sides.every(side => side !== null)).toBe(true)
    expect(took).toBeLessThan(1500)
  }, 120_000)
})
