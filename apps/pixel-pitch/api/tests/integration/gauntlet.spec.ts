import type { ClubState, GameResponse, GauntletMatch, GauntletRun, GauntletView } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import { crewWeekStart, DEFAULT_CONFIG, gauntletMomentConfig, gauntletReward, gauntletStartRung, gauntletWeek, perfectTaps } from '@ld/pixel-pitch-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { clearGameCache } from '../../cms/game/load'
import { act, DAY, found, HOUR, savedReport } from './game-helpers'
import { boot, guest } from './harness'

// The Gauntlet: closed until switched on, a match can only be finished once its time has passed, a rung pays once a
// week however often a finish is sent, a ladder's rule is checked by the server, another player's run cannot be read,
// the tables show only public parts, and a new week starts part-way up with the skipped rungs paid.

const config = { ...DEFAULT_CONFIG, gauntlet: { ...DEFAULT_CONFIG.gauntlet, enabled: true } }
/** A Monday in 2027 that no other spec plays in. */
const WEEK = gauntletWeek(Date.UTC(2027, 4, 5, 12), config)
const MONDAY = crewWeekStart(WEEK, config) + 12 * HOUR
const MATCH = config.gauntlet.matchSeconds * 1000

let payload: Payload
let alice: Session
let bob: Session
let carol: Session

function gauntlet(session: Session, path: string, body: unknown, at: number, key = randomUUID()) {
  return session.post(`/api/game/gauntlet${path}`, body, { headers: { 'idempotency-key': key, 'x-debug-now': String(at) } })
}
const sync = async (session: Session, at: number) => (await act(session, 'sync', {}, { at })).json as GameResponse
async function setState(session: Session, at: number, patch: (state: ClubState) => Partial<ClubState>) {
  const current = await sync(session, at)
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, ...patch(current.club.state) } as never }, overrideAccess: true })
}
const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code
/** The club's league line-up, which meets the Mixed ladder's rule (there is none). */
async function sideOf(session: Session, at: number) {
  const { state } = (await sync(session, at)).club
  return { formation: state.formation, lineup: state.lineup }
}
/** Coins the Gauntlet paid a club for one rung, from the ledger. */
async function paidFor(session: Session, week: number, rung: number) {
  const rows = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: session.user!.id } }, { reason: { equals: 'gauntlet' } }, { ref: { equals: `week ${week} mixed rung ${rung}` } }, { currency: { equals: 'coins' } }] }, depth: 0, limit: 100, overrideAccess: true })
  return rows.docs.map(doc => doc.amount)
}
/** A finish that names its match and the week it kicked off in, as the app sends it. */
const finishBody = (match: GauntletMatch, taps: unknown) => ({ ladder: 'mixed', matchId: match.id, week: match.week, taps })
const perfect = (match: GauntletMatch) => perfectTaps(match.moment.cabinet, match.moment.seed, gauntletMomentConfig(match.moment, config))
const coinsOf = (rung: number) => gauntletReward(rung, config).filter(reward => reward.kind === 'coins').reduce((sum, reward) => sum + reward.amount, 0)
const runRow = async (session: Session, week: number, ladder = 'mixed') => (await payload.find({ collection: 'gauntlet-runs', where: { and: [{ owner: { equals: session.user!.id } }, { week: { equals: week } }, { ladder: { equals: ladder } }] }, depth: 0, overrideAccess: true })).docs[0]

/** Kicks off and finishes matches on Mixed (scoring every moment) until one is won; returns the clock after it. */
async function winOne(session: Session, from: number): Promise<{ at: number, finished: { run: GauntletRun, cleared: number | null, rewards: unknown[] } & GameResponse }> {
  let at = from
  for (let attempt = 0; attempt < 12; attempt++) {
    const kicked = await gauntlet(session, '/kickoff', { ladder: 'mixed', ...(await sideOf(session, at)) }, at)
    expect(kicked.status, JSON.stringify(kicked.json)).toBe(200)
    const match = kicked.json.match as GauntletMatch
    at += MATCH + 1000
    const taps = perfectTaps(match.moment.cabinet, match.moment.seed, gauntletMomentConfig(match.moment, config))
    const finished = await gauntlet(session, '/finish', finishBody(match, taps), at)
    expect(finished.status, JSON.stringify(finished.json)).toBe(200)
    at += 1000
    if (finished.json.cleared !== null)
      return { at, finished: finished.json }
  }
  throw new Error('No win in twelve matches at rung 1.')
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, MONDAY - 5 * DAY, 'Alice Athletic')
  await found(bob, MONDAY - 5 * DAY, 'Bob Rovers')
  carol = await guest()
  await found(carol, MONDAY - 5 * DAY, 'Carol City')
})

afterAll(async () => {
  await payload.updateGlobal({ slug: 'game-config', data: { config: { ...DEFAULT_CONFIG } }, overrideAccess: true })
  clearGameCache()
})

describe('the Gauntlet', () => {
  it('is closed while switched off, and below its league once on', async () => {
    // Switched off in the live config: shut, even in a league high enough.
    await payload.updateGlobal({ slug: 'game-config', data: { config: { ...config, gauntlet: { ...config.gauntlet, enabled: false } } }, overrideAccess: true })
    clearGameCache()
    await setState(alice, MONDAY - DAY, state => ({ league: { ...state.league, tier: config.gauntlet.openTier } }))
    const off = await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, MONDAY)) }, MONDAY)
    expect(codeOf(off)).toBe('gauntlet-locked')
    expect((await gauntlet(alice, '', {}, MONDAY)).json.open).toBe(false)

    await payload.updateGlobal({ slug: 'game-config', data: { config }, overrideAccess: true })
    clearGameCache()
    // Below `openTier` (the catch-up since founding can promote a new club: put both in the bottom league).
    for (const session of [alice, bob])
      await setState(session, MONDAY - DAY, state => ({ league: { ...state.league, tier: 1 } }))
    expect(codeOf(await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, MONDAY)) }, MONDAY))).toBe('gauntlet-locked')
    for (const session of [alice, bob])
      await setState(session, MONDAY - DAY, state => ({ league: { ...state.league, tier: config.gauntlet.openTier } }))
    expect((await gauntlet(alice, '', {}, MONDAY)).json.open).toBe(true)
  })

  it('refuses an unknown ladder and a line-up that is not the club\'s', async () => {
    expect((await gauntlet(alice, '/kickoff', { ladder: 'cups', ...(await sideOf(alice, MONDAY)) }, MONDAY)).status).toBe(400)
    const theirs = await sideOf(bob, MONDAY)
    expect(codeOf(await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...theirs }, MONDAY))).toBe('not-owned')
  })

  it('refuses a Nations line-up with players from more than one nation', async () => {
    const side = await sideOf(alice, MONDAY)
    const ids = (await sync(alice, MONDAY)).cards.filter(card => side.lineup.includes(card.id)).map(card => card.playerId)
    const players = await payload.find({ collection: 'players', where: { catalogueId: { in: ids } }, depth: 0, overrideAccess: true })
    const nations = new Set(players.docs.map(doc => doc.nation))
    expect(nations.size).toBeGreaterThan(1)
    expect(codeOf(await gauntlet(alice, '/kickoff', { ladder: 'nations', ...side }, MONDAY))).toBe('gauntlet-rule')
  })

  it('plays a match only once its time has passed, one at a time', async () => {
    const at = MONDAY + HOUR
    const kicked = await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, at)) }, at)
    expect(kicked.status, JSON.stringify(kicked.json)).toBe(200)
    expect(kicked.json.run).toMatchObject({ week: WEEK, ladder: 'mixed', rung: 1, start: 1 })
    expect(kicked.json.match.endsAt - kicked.json.match.kickoffAt).toBe(MATCH)
    // Another match while this one plays, and a finish before it has played, are both refused.
    expect(codeOf(await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, at)) }, at + 1000))).toBe('gauntlet-playing')
    expect(codeOf(await gauntlet(alice, '/finish', finishBody(kicked.json.match, null), at + 10_000))).toBe('too-fast')
    // Left alone, it is settled at its base result (moment missed) by the next kick-off.
    const next = await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, at)) }, at + MATCH + 1000)
    expect(next.status, JSON.stringify(next.json)).toBe(200)
    expect(next.json.settled).toMatchObject({ rung: 1, scored: false, goalsFor: kicked.json.match.goalsFor, goalsAgainst: kicked.json.match.goalsAgainst })
    expect(next.json.run.played).toBe(1)
    // The match left alone has its report, at its base result.
    expect(await savedReport(payload, alice, `gauntlet:${kicked.json.match.id}`)).toMatchObject({ competition: 'gauntlet', score: [kicked.json.match.goalsFor, kicked.json.match.goalsAgainst] })
    const done = await gauntlet(alice, '/finish', finishBody(next.json.match, null), at + 2 * MATCH + 2000)
    expect(done.status).toBe(200)
  })

  it('pays a rung once a week, however often the finish is sent', async () => {
    const row = await runRow(alice, WEEK)
    const rung = row.rung
    let at = MONDAY + 2 * HOUR
    // Win the rung the run is on.
    for (let attempt = 0; ; attempt++) {
      expect(attempt).toBeLessThan(12)
      const kicked = await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, at)) }, at)
      const match = kicked.json.match as GauntletMatch
      at += MATCH + 1000
      const key = randomUUID()
      const taps = perfectTaps(match.moment.cabinet, match.moment.seed, gauntletMomentConfig(match.moment, config))
      const finished = await gauntlet(alice, '/finish', finishBody(match, taps), at, key)
      expect(finished.status, JSON.stringify(finished.json)).toBe(200)
      if (finished.json.cleared === null)
        continue
      expect(finished.json.cleared).toBe(match.rung)
      expect(await savedReport(payload, alice, `gauntlet:${match.id}`)).toMatchObject({ advanced: true, score: [finished.json.goalsFor, finished.json.goalsAgainst], ours: { rating: match.strength } })
      expect(finished.json.run.rung).toBe(match.rung + 1)
      // The same request again (a retry) is answered as before; a new finish finds no match.
      const retried = await gauntlet(alice, '/finish', finishBody(match, taps), at + 1000, key)
      expect(retried.json.club.state.coins).toBe(finished.json.club.state.coins)
      expect(codeOf(await gauntlet(alice, '/finish', finishBody(match, taps), at + 2000))).toBe('gauntlet-match-settled')
      break
    }
    expect(await paidFor(alice, WEEK, rung)).toEqual([coinsOf(rung)])
  })

  it('keeps a club\'s run to itself', async () => {
    const row = await runRow(alice, WEEK)
    expect([403, 404]).toContain((await bob.get(`/api/gauntlet-runs/${row.id}`)).status)
    const listed = await bob.get(`/api/gauntlet-runs?depth=0&where[owner][equals]=${alice.user!.id}`)
    expect(listed.json.docs ?? []).toHaveLength(0)
    expect((await alice.patch(`/api/gauntlet-runs/${row.id}`, { rung: 99 })).status).toBeGreaterThanOrEqual(400)
    expect((await runRow(alice, WEEK)).rung).toBe(row.rung)
  })

  it('shows the tables with public parts only, best first', async () => {
    await winOne(bob, MONDAY + 3 * HOUR)
    const view = (await gauntlet(bob, '', {}, MONDAY + 5 * HOUR)).json as GauntletView
    expect(view).toMatchObject({ week: WEEK, open: true })
    const mixed = view.ladders.find(entry => entry.ladder === 'mixed')!
    const names = mixed.board.map(row => row.clubName)
    expect(names).toEqual(expect.arrayContaining(['Alice Athletic', 'Bob Rovers']))
    expect(mixed.board.find(row => row.you)!.clubName).toBe('Bob Rovers')
    expect(JSON.stringify(mixed.board)).not.toMatch(/owner|match|seed/)
    expect(mixed.board.map(row => row.best)).toEqual([...mixed.board.map(row => row.best)].sort((a, b) => b - a))
    expect(mixed.crew).toBeNull()
    expect(mixed.rank).toBe(mixed.board.find(row => row.you)!.rank)
    expect(view.resetsAt).toBe(crewWeekStart(WEEK + 1, config))
  })

  it('starts the next week part-way up, pays the rungs it skips, and gives the podium badge', async () => {
    // Alice's best last week, set high enough for a head start.
    const row = await runRow(alice, WEEK)
    await payload.update({ collection: 'gauntlet-runs', id: row.id, data: { rung: 11, best: 10, clearedAt: MONDAY }, overrideAccess: true })
    const next = crewWeekStart(WEEK + 1, config) + HOUR
    expect((await gauntlet(alice, '', {}, next)).json.ladders.find((entry: { ladder: string }) => entry.ladder === 'mixed')).toMatchObject({ run: null, lastWeekBest: 10 })
    const kicked = await gauntlet(alice, '/kickoff', { ladder: 'mixed', ...(await sideOf(alice, next)) }, next)
    expect(kicked.status, JSON.stringify(kicked.json)).toBe(200)
    const start = gauntletStartRung(10, config)
    expect(start).toBeGreaterThan(1)
    expect(kicked.json.run).toMatchObject({ week: WEEK + 1, rung: start, start })
    for (let rung = 1; rung < start; rung++)
      expect(await paidFor(alice, WEEK + 1, rung)).toEqual([coinsOf(rung)])
    expect(await paidFor(alice, WEEK + 1, start)).toEqual([])
    expect(kicked.json.club.state.badges).toContain(config.gauntlet.podium.badge)
  })
})

/** Carol's run this week on Mixed after a kick-off: the match it started. */
async function kickMixed(session: Session, at: number) {
  const kicked = await gauntlet(session, '/kickoff', { ladder: 'mixed', ...(await sideOf(session, at)) }, at)
  expect(kicked.status, JSON.stringify(kicked.json)).toBe(200)
  return kicked.json.match as GauntletMatch
}

describe('a Gauntlet finish that names its match', () => {
  beforeAll(async () => {
    await setState(carol, MONDAY + 5 * HOUR, state => ({ league: { ...state.league, tier: config.gauntlet.openTier } }))
  })

  it('answers a retry after a lost answer with the saved result, paid once', async () => {
    const at = MONDAY + 6 * HOUR
    const match = await kickMixed(carol, at)
    expect(match).toMatchObject({ week: WEEK, rung: 1 })
    expect(typeof match.id).toBe('string')
    const key = randomUUID()
    // The answer to this one is lost on the way back: the app sends the same request again, with the same key.
    const lost = await gauntlet(carol, '/finish', finishBody(match, perfect(match)), at + MATCH + 1000, key)
    expect(lost.status, JSON.stringify(lost.json)).toBe(200)
    const retried = await gauntlet(carol, '/finish', finishBody(match, perfect(match)), at + MATCH + 5000, key)
    expect(retried.status).toBe(200)
    expect(retried.json).toMatchObject({ matchId: match.id, result: lost.json.result, goalsFor: lost.json.goalsFor, cleared: lost.json.cleared })
    expect(retried.json.club.state.coins).toBe(lost.json.club.state.coins)
    // Sent again with a new key (the app lost its key too): refused, and the saved run has the result to show.
    expect(codeOf(await gauntlet(carol, '/finish', finishBody(match, perfect(match)), at + MATCH + 9000))).toBe('gauntlet-match-settled')
    const view = (await gauntlet(carol, '', {}, at + MATCH + 10_000)).json as GauntletView
    const run = view.ladders.find(entry => entry.ladder === 'mixed')!.run!
    expect(run.last).toMatchObject({ matchId: match.id, result: lost.json.result, goalsFor: lost.json.goalsFor, goalsAgainst: lost.json.goalsAgainst })
    expect(run).toMatchObject({ played: 1, match: null })
    expect(await paidFor(carol, WEEK, 1)).toEqual(lost.json.cleared === 1 ? [coinsOf(1)] : [])
  })

  it('refuses a finish sent late, after the ladder moved on, and leaves the later match alone', async () => {
    const at = MONDAY + 7 * HOUR
    const first = await kickMixed(carol, at)
    const before = await runRow(carol, WEEK)
    // Another device kicks off once the first match's time is up: the first is settled at its base result.
    const second = await kickMixed(carol, at + MATCH + 1000)
    expect(second.id).not.toBe(first.id)
    const moved = await runRow(carol, WEEK)
    expect(moved.played).toBe(before.played + 1)
    // The first device's finish arrives now, a perfect moment with it: refused, the second match untouched.
    const late = await gauntlet(carol, '/finish', finishBody(first, perfect(first)), at + MATCH + 20_000)
    expect(codeOf(late)).toBe('gauntlet-match-settled')
    const after = await runRow(carol, WEEK)
    expect(after.played).toBe(moved.played)
    expect(after.match).toEqual(moved.match)
    expect((after.last as { matchId: string }).matchId).toBe(first.id)
    // One result for the first match: it was paid once at most, at its base result.
    const rung = first.rung
    expect((await paidFor(carol, WEEK, rung)).length).toBeLessThanOrEqual(1)
    // The second match finishes as usual, by its own id.
    const done = await gauntlet(carol, '/finish', finishBody(second, null), at + 2 * MATCH + 2000)
    expect(done.status, JSON.stringify(done.json)).toBe(200)
    expect(done.json.matchId).toBe(second.id)
  })

  it('plays one match at a time across the ladders, even when two kick-offs arrive together', async () => {
    const at = MONDAY + 9 * HOUR
    // Five from one nation, so Nations is open to Carol as well as Mixed.
    const nation = (await payload.find({ collection: 'players', where: { nation: { equals: 0 } }, limit: 5, depth: 0, overrideAccess: true })).docs
    expect(nation).toHaveLength(5)
    const cards = await Promise.all(nation.map(player => payload.create({ collection: 'cards', data: { owner: Number(carol.user!.id), playerId: player.catalogueId, stars: 1, trained: 0, copies: 0, source: 'pack' }, overrideAccess: true })))
    const { state } = (await sync(carol, at)).club
    const nations = { ladder: 'nations', formation: state.formation, lineup: cards.map(card => String(card.id)) }
    const [mixed, other] = await Promise.all([
      gauntlet(carol, '/kickoff', { ladder: 'mixed', formation: state.formation, lineup: state.lineup }, at),
      gauntlet(carol, '/kickoff', nations, at),
    ])
    const answers = [mixed, other]
    expect(answers.map(answer => answer.status).sort()).toEqual([200, 400])
    expect(codeOf(answers.find(answer => answer.status === 400)!)).toBe('gauntlet-playing-elsewhere')
    const playing = (await payload.find({ collection: 'gauntlet-runs', where: { and: [{ owner: { equals: carol.user!.id } }, { week: { equals: WEEK } }] }, depth: 0, overrideAccess: true })).docs.filter(row => row.match !== null && row.match !== undefined)
    expect(playing).toHaveLength(1)
    // Once that match's time is up, the other ladder may kick off.
    const winner = answers.find(answer => answer.status === 200)!.json.run.ladder as string
    const later = winner === 'mixed' ? nations : { ladder: 'mixed', formation: state.formation, lineup: state.lineup }
    const next = await gauntlet(carol, '/kickoff', later, at + MATCH + 1000)
    expect(next.status, JSON.stringify(next.json)).toBe(200)
  })

  it('settles last week\'s match left at full time before the new week starts, so it counts towards the head start', async () => {
    const at = crewWeekStart(WEEK + 1, config) - 10_000
    const match = await kickMixed(carol, at)
    expect(match.week).toBe(WEEK)
    const monday = crewWeekStart(WEEK + 1, config) + MATCH
    // After the reset, the new week's view still shows last week's match in play, for the app to watch or settle.
    const before = ((await gauntlet(carol, '', {}, monday - 1000)).json as GauntletView).ladders.find(entry => entry.ladder === 'mixed')!
    expect(before).toMatchObject({ run: null, lastWeekRun: { week: WEEK, match: { id: match.id } } })
    const kicked = await gauntlet(carol, '/kickoff', { ladder: 'mixed', ...(await sideOf(carol, monday)) }, monday)
    expect(kicked.status, JSON.stringify(kicked.json)).toBe(200)
    const last = await runRow(carol, WEEK)
    expect(last.match).toBeNull()
    expect((last.last as { matchId: string }).matchId).toBe(match.id)
    expect(kicked.json.run).toMatchObject({ week: WEEK + 1, start: gauntletStartRung(last.best, config) })
    // The first device's finish, after the reset: refused, and last week's run in the view has the result to show.
    expect(codeOf(await gauntlet(carol, '/finish', finishBody(match, perfect(match)), monday + 2000))).toBe('gauntlet-match-settled')
    const after = ((await gauntlet(carol, '', {}, monday + 3000)).json as GauntletView).ladders.find(entry => entry.ladder === 'mixed')!
    expect(after.lastWeekRun).toMatchObject({ week: WEEK, match: null, last: { matchId: match.id } })
  })
})

describe('an app from before match ids', () => {
  it('is told to update, and leaves its match for the updated app to finish by its id', async () => {
    const at = crewWeekStart(WEEK + 1, config) + 2 * HOUR
    const match = await kickMixed(carol, at)
    const old = await gauntlet(carol, '/finish', { ladder: 'mixed', taps: perfect(match) }, at + MATCH + 1000)
    expect(old.status).toBe(426)
    expect(codeOf(old)).toBe('gauntlet-update-app')
    expect((await runRow(carol, WEEK + 1)).match).toMatchObject({ id: match.id })
    // Half the new shape is refused too, without touching the run.
    expect((await gauntlet(carol, '/finish', { ladder: 'mixed', matchId: match.id, taps: null }, at + MATCH + 2000)).status).toBe(400)
    // Updated, the app finishes the same match by its id, once.
    const done = await gauntlet(carol, '/finish', finishBody(match, null), at + MATCH + 3000)
    expect(done.status, JSON.stringify(done.json)).toBe(200)
    expect(done.json).toMatchObject({ matchId: match.id, scored: false })
  })
})
