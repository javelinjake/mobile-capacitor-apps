import type { ClubState, GameResponse, KeeperTap, Ticket } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import { crewWeek, cupDay, cupOpponent, cupTieKey, DEFAULT_CONFIG, perfectTaps, shootoutConfig } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, DAY, found, HOUR, savedReport } from './game-helpers'
import { boot, guest } from './harness'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 11, 12)

let payload: Payload
let alice: Session
let bob: Session

function cup(session: Session, path: string, body: unknown, at: number) {
  return session.post(`/api/cup/${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(at) } })
}
const sync = async (session: Session, at: number) => (await act(session, 'sync', {}, { at })).json as GameResponse

async function setState(session: Session, at: number, patch: (current: ClubState) => Partial<ClubState>) {
  const current = await sync(session, at)
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, ...patch(current.club.state) } as never }, overrideAccess: true })
}

/** A Floodlit Trophy run starting today, its first tie ended level and waiting for the shoot-out. */
function levelTie(at: number) {
  return (state: ClubState): Partial<ClubState> => ({
    ticket: null,
    league: { ...state.league, tier: 4 },
    cups: { ...state.cups, run: { cup: 'floodlit-trophy', week: crewWeek(at, config), startDay: cupDay(at, config), tier: 4, status: 'playing', ties: [], shootout: { goalsFor: 1, goalsAgainst: 1, started: false } } },
  })
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, T0)
  await found(bob, T0, 'Bob FC')
})

describe('level cups', () => {
  it('enters a new club in the Park Shield on its first day, and plays today\'s tie once', async () => {
    // Founding the club was the sync that first saw it, so the next one enters the cup.
    const entered = (await sync(alice, T0 + HOUR)).club.state.cups.run
    expect(entered).toMatchObject({ cup: 'park-shield', startDay: cupDay(T0, config), status: 'playing', ties: [] })

    const played = await cup(alice, 'play-tie', {}, T0 + HOUR)
    expect(played.status).toBe(200)
    expect(played.json.round).toBe(1)
    expect(played.json.outcome.goalsFor).toBeGreaterThanOrEqual(0)
    // Its report is saved as it was played: through, out, or waiting for its shoot-out.
    const report = await savedReport(payload, alice, cupTieKey(entered!, 1))
    expect(report).toMatchObject({ competition: 'cup', revision: 1, score: [played.json.outcome.goalsFor, played.json.outcome.goalsAgainst], advanced: played.json.tie ? played.json.tie.result === 'win' : null })
    expect(report!.theirs.name).toBe(played.json.opponent.name)
    const again = await cup(alice, 'play-tie', {}, T0 + HOUR + 1000)
    expect(again.status).toBe(400)
    expect(JSON.stringify(again.json)).toMatch(/tomorrow|not in a cup|penalties/)
  })

  it('plays a missed day itself', async () => {
    const back = (await sync(alice, T0 + 3 * DAY)).club.state.cups.run!
    // Round 1 was played on the day; round 2 (yesterday) by the catch-up, unless the club went out first.
    if (back.ties[0].result === 'win' || back.shootout)
      expect(back.ties.slice(1).every(tie => tie.auto)).toBe(true)
    expect(back.ties.length + (back.shootout ? 1 : 0)).toBeGreaterThanOrEqual(back.status === 'out' ? 1 : 2)
    // Every tie has its report, the catch-up's too; a tie left level is decided on ratings as its next revision.
    for (const tie of back.ties) {
      const report = await savedReport(payload, alice, cupTieKey(back, tie.round))
      expect(report, `round ${tie.round}`).toMatchObject({ advanced: tie.result === 'win', score: [tie.goalsFor, tie.goalsAgainst] })
      if (tie.shootout === 'ratings')
        expect(report).toMatchObject({ decidedBy: 'ratings' })
    }
  })

  it('takes a shoot-out once, replayed by the server, and pays the round', async () => {
    const at = T0 + 7 * DAY
    await setState(bob, at, levelTie(at))
    const started = await cup(bob, 'shootout/start', {}, at)
    expect(started.status).toBe(200)
    const ticket = started.json.ticket as Ticket
    expect(ticket.kind).toBe('shootout')

    const tuned = shootoutConfig(config, ticket)
    const taps = { penalties: perfectTaps('pens', ticket.seed, tuned), saves: perfectTaps('keeper', ticket.seed, tuned) as Array<KeeperTap | null> }
    const before = (await sync(bob, at + 1000)).club.state.coins
    const done = await cup(bob, 'shootout/finish', taps, at + 3 * 60_000)
    expect(done.status).toBe(200)
    expect(done.json.tie).toMatchObject({ round: 1, goalsFor: 1, goalsAgainst: 1, shootout: { for: 5, against: 0 }, result: 'win' })
    expect(done.json.club.state.coins).toBe(before + 800)
    // A tie put level by hand was never played, so it has no report to decide.
    expect(await savedReport(payload, bob, cupTieKey(done.json.club.state.cups.run, 1))).toBeNull()

    // Not again: the tie is settled, and the ticket gone.
    expect((await cup(bob, 'shootout/finish', taps, at + 4 * 60_000)).status).toBe(400)
    expect((await cup(bob, 'shootout/start', {}, at + 4 * 60_000)).status).toBe(400)
    const row = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: bob.user!.id } }, { reason: { equals: 'cup' } }] }, depth: 0, overrideAccess: true })
    expect(row.docs.at(-1)).toMatchObject({ currency: 'coins', amount: 800, ref: 'floodlit-trophy:1' })
  })

  it('settles a shoot-out started and left on ratings, never a second go', async () => {
    const at = T0 + 14 * DAY
    await setState(bob, at, levelTie(at))
    expect((await cup(bob, 'shootout/start', {}, at)).status).toBe(200)
    // The play is lost (another game started over it): the shoot-out cannot be started again.
    await setState(bob, at, () => ({ ticket: null }))
    const again = await cup(bob, 'shootout/start', {}, at + 1000)
    expect(again.status).toBe(400)
    expect(JSON.stringify(again.json)).toContain('settled on ratings')
    const skipped = await cup(bob, 'shootout/skip', {}, at + 2000)
    expect(skipped.status).toBe(200)
    expect(skipped.json.tie).toMatchObject({ round: 1, shootout: 'ratings' })
  })

  it('finishes a cup entered before a promotion against the sides it entered for', async () => {
    const at = T0 + 21 * DAY
    await setState(bob, at, state => ({ ...levelTie(at)(state), league: { ...state.league, tier: 4 } }))
    await setState(bob, at, state => ({ league: { ...state.league, tier: 7 }, cups: { ...state.cups, run: { ...state.cups.run!, shootout: null } } }))
    const run = (await sync(bob, at + HOUR)).club.state.cups.run!
    expect(run).toMatchObject({ cup: 'floodlit-trophy', tier: 4, status: 'playing' })
    const played = await cup(bob, 'play-tie', {}, at + HOUR)
    expect(played.status).toBe(200)
    expect(played.json.opponent.rating).toBe(cupOpponent(run, 1, config).rating)
  })

  it('refuses bad taps', async () => {
    expect((await cup(bob, 'shootout/finish', { penalties: 'x', saves: [] }, T0 + 22 * DAY)).status).toBe(400)
  })
})
