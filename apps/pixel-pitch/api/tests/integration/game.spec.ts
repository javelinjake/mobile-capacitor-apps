import type { OwnedCard } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { GameResponse } from '../../cms/game/mutate-club'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import process from 'node:process'
import { ApiError, createApiClient } from '@ld/api-client'
import { DEBUT_NO, DEFAULT_CONFIG, fixtureReportId, generateCatalogue, sellValue, syncClub, withTeams } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { clearGameCache } from '../../cms/game/load'
import { rollSecret } from '../../cms/game/mutate-club'
import { boot, call, guest, inProcessFetch } from './harness'

const HOUR = 60 * 60 * 1000
const config = DEFAULT_CONFIG
// With each player's album team on them, as the server loads it: chemistry depends on it.
const catalogue = withTeams(generateCatalogue(config), config)
const players = (id: string) => catalogue.find(player => player.id === id)

let payload: Payload
let alice: Session
let bob: Session
let aliceClub: GameResponse
let T0: number

function act(session: Session, path: string, body: unknown = {}, options: { key?: string, at?: number } = {}) {
  return session.post(`/api/game/${path}`, body, {
    headers: {
      'idempotency-key': options.key ?? randomUUID(),
      ...(options.at === undefined ? {} : { 'x-debug-now': String(options.at) }),
    },
  })
}

const newClub = { name: 'Harbour Town', crest: 3, kitPrimary: '#e2483d', kitSecondary: '#f4f4f4' }

beforeAll(async () => {
  payload = await boot()
  clearGameCache()
  alice = await guest()
  bob = await guest('bearer')
  T0 = Date.UTC(2026, 10, 9, 12)
  const created = await act(alice, 'club', newClub, { at: T0 })
  expect(created.status).toBe(201)
  aliceClub = created.json
})

describe('creating a club', () => {
  it('signs a starter squad of five with one Pro, fields them and plays the debut level, with its penalty to come', () => {
    expect(aliceClub.club).toMatchObject({ name: 'Harbour Town', crest: 3, version: 1 })
    expect(aliceClub.cards).toHaveLength(5)
    expect(aliceClub.cards.filter(card => players(card.playerId)?.rarity === 'pro')).toHaveLength(1)
    expect(aliceClub.club.state.lineup.filter(Boolean).sort()).toEqual(aliceClub.cards.map(card => card.id).sort())
    expect(aliceClub.fixtures).toHaveLength(1)
    expect(aliceClub.fixtures[0]).toMatchObject({ no: -1, result: 'draw', coins: config.league.drawCoins })
    expect(aliceClub.club.state.coins).toBe(config.league.drawCoins)
    expect(aliceClub.club.state.live).toMatchObject({ fixtureNo: -1, kind: 'penalty' })
    expect(aliceClub.club.state.idle.gems).toBe(config.daily.gems)
    // The quick opening: the first league match is minutes away, not hours, and a new club starts with packs.
    expect(aliceClub.club.state.league.nextKickoffAt).toBe(T0 + config.league.firstMatchMinutes * 60_000)
    expect(config.league.firstMatchMinutes * 60_000).toBeLessThan(HOUR)
    expect(aliceClub.club.state.idle.shelfPacks).toBe(config.onboarding.starterShelfPacks)
  })

  it('only once per player', async () => {
    const again = await act(alice, 'club', newClub, { at: T0 })
    expect(again.status).toBe(409)
  })

  it('checks the name, crest and kit', async () => {
    const carol = await guest()
    expect((await act(carol, 'club', { ...newClub, name: 'x' })).status).toBe(400)
    expect((await act(carol, 'club', { ...newClub, crest: 99 })).status).toBe(400)
    expect((await act(carol, 'club', { ...newClub, kitPrimary: 'red' })).status).toBe(400)
  })

  it('answers 404 to any other action until the club exists', async () => {
    const response = await act(bob, 'sync')
    expect(response.status).toBe(404)
    expect(JSON.stringify(response.json)).toContain('no-club')
  })
})

describe('privacy and who writes', () => {
  it('lets a player read only their own club, cards, fixtures and ledger', async () => {
    await act(bob, 'club', { ...newClub, name: 'Bob FC' }, { at: T0 })
    for (const slug of ['clubs', 'cards', 'fixtures', 'ledger']) {
      const mine = await bob.get(`/api/${slug}?limit=100&depth=0`)
      expect(mine.status).toBe(200)
      expect(mine.json.docs.every((doc: { owner: number }) => doc.owner === bob.user!.id)).toBe(true)
      expect(mine.json.docs.length).toBeGreaterThan(0)
    }
  })

  it('never lets a client write game data directly, even its own', async () => {
    const club = aliceClub.club
    expect((await alice.patch(`/api/clubs/${club.id}`, { state: { ...club.state, coins: 1_000_000 } })).status).toBe(403)
    expect((await alice.post('/api/cards', { owner: alice.user!.id, playerId: 'p001', stars: 5, trained: 0, source: 'pack' })).status).toBe(403)
    expect((await alice.delete(`/api/cards/${aliceClub.cards[0].id}`)).status).toBe(403)
    expect((await alice.post('/api/ledger', { owner: alice.user!.id, currency: 'coins', amount: 5, balance: 5, reason: 'gift' })).status).toBe(403)
  })

  it('refuses a lineup with someone else\'s card', async () => {
    const response = await act(bob, 'lineup', { formation: '2-2', lineup: [aliceClub.cards[0].id, null, null, null, null] }, { at: T0 })
    expect(response.status).toBe(400)
    expect(JSON.stringify(response.json)).toContain('not-owned')
  })
})

describe('syncing', () => {
  it('plays the matches that fell due, exactly as the rules say, and records them', async () => {
    const at = T0 + 10 * HOUR
    const response = await act(alice, 'sync', {}, { at })
    expect(response.status).toBe(200)
    const synced: GameResponse = response.json

    // The server's matches are seeded with a secret of its own, for the version of the club it read.
    const secret = rollSecret(payload.secret, aliceClub.club)
    // The Park Shield starts on this sync, against the real clubs the server looked for (none here, so all null).
    const run = synced.club.state.cups.run
    const cupSides = run?.sides ? { cup: run.cup, tier: run.tier, sides: run.sides } : undefined
    const expected = syncClub({ state: aliceClub.club.state, cards: aliceClub.cards, players, clubId: aliceClub.club.id, config, now: at, secret, cupSides })
    expect(synced.fixtures).toEqual(expected.fixtures)
    // The rules, plus what the saved reports add (the reports are the api's, not the rules'): the careers they credit,
    // the club's recent results and goals, and the reports kept for chances still to be played.
    const { careers, highlights, pendingReports, ...rules } = synced.club.state
    const { careers: before, highlights: _highlights, pendingReports: _pending, ...expectedRules } = expected.state
    expect(rules).toEqual(expectedRules)
    const league = expected.fixtures.filter(fixture => fixture.no >= 0).map(fixture => `league:${fixture.no}`)
    expect(highlights?.recent.map(row => row.id)).toEqual(league.slice(-config.matchday.history.keep))
    const { chances, live, ticket } = synced.club.state
    const open = [...chances, live, ticket?.kind === 'chance' ? ticket.chance : null].flatMap(chance => (chance ? [fixtureReportId(chance.fixtureNo, DEBUT_NO).id] : []))
    expect(Object.keys(pendingReports ?? {}).sort()).toEqual([...new Set(open)].sort())
    const apps = (all: typeof careers) => Object.values(all).reduce((sum, career) => sum + career.stats.apps, 0)
    expect(apps(careers) - apps(before)).toBe(expected.fixtures.length * aliceClub.club.state.lineup.filter(Boolean).length)
    // The quick opening's matches minutes apart, then one every three hours.
    const played = expected.fixtures.length
    expect(played).toBe(config.league.openingGapsMinutes.length + 3)
    expect(synced.events.find(event => event.type === 'matches')).toMatchObject({ played })

    const stored = await alice.get('/api/fixtures?limit=100&sort=no')
    expect(stored.json.docs.map((fixture: { no: number }) => fixture.no)).toEqual([-1, ...Array.from({ length: played }, (_, no) => no)])
    // Each match keeps both squads' names, so its written report reads the same whenever it is opened.
    for (const [index, fixture] of stored.json.docs.entries()) {
      expect(fixture.squads.ours).toHaveLength(5)
      expect(fixture.squads.theirs).toHaveLength(5)
      expect(fixture.formation).toBe(index === 0 ? aliceClub.fixtures[0].formation : expected.fixtures[index - 1].formation)
    }
    aliceClub = synced
  })

  it('replays the first answer for a repeated key instead of syncing twice', async () => {
    const at = T0 + 13 * HOUR
    const first = await act(alice, 'sync', {}, { key: 'sync-once', at })
    const second = await act(alice, 'sync', {}, { key: 'sync-once', at: at + 24 * HOUR })
    expect(second.headers.get('idempotent-replay')).toBe('true')
    expect(second.json).toEqual(first.json)
    aliceClub = first.json
  })

  it('keeps the ledger in step with the coins', async () => {
    const ledger = await alice.get('/api/ledger?limit=1000')
    const coins = ledger.json.docs.filter((row: { currency: string }) => row.currency === 'coins').reduce((sum: number, row: { amount: number }) => sum + row.amount, 0)
    expect(coins).toBe(aliceClub.club.state.coins)
  })

  it('plays at most the catch-up limit after a long absence', async () => {
    const response = await act(alice, 'sync', {}, { at: T0 + 20 * 24 * HOUR })
    expect(response.json.fixtures).toHaveLength(config.league.maxCatchUpMatches)
    expect(response.json.events.find((event: { type: string }) => event.type === 'matches').skipped).toBeGreaterThan(0)
    aliceClub = response.json
  })

  it('ignores X-Debug-Now when time travel is off', async () => {
    const before = process.env.ALLOW_TIME_TRAVEL
    process.env.ALLOW_TIME_TRAVEL = '0'
    try {
      const response = await act(alice, 'sync', {}, { at: T0 + 400 * 24 * HOUR })
      expect(response.status).toBe(200)
      expect(Math.abs(response.json.now - Date.now())).toBeLessThan(60_000)
      // The league runs on the real clock, not 400 days on. (Whether a match is due by now depends on today's date:
      // the club's clock is T0 plus the 20 days synced above.)
      expect(response.json.club.state.league.nextKickoffAt).toBeLessThan(Math.max(Date.now(), T0 + 20 * 24 * HOUR) + config.league.matchIntervalHours * HOUR + 60_000)
      if (Date.now() < T0 + 20 * 24 * HOUR)
        expect(response.json.fixtures).toHaveLength(0)
    }
    finally {
      process.env.ALLOW_TIME_TRAVEL = before
    }
  })
})

describe('changing the squad', () => {
  const at = () => aliceClub.club.state.league.nextKickoffAt - HOUR

  it('saves a lineup and refuses a duplicate', async () => {
    const ids = aliceClub.club.state.lineup
    const saved = await act(alice, 'lineup', { formation: '1-1-2', lineup: [ids[0], ids[1], null, ids[3], ids[4]] }, { at: at() })
    expect(saved.status).toBe(200)
    expect(saved.json.club.state).toMatchObject({ formation: '1-1-2', lineup: [ids[0], ids[1], null, ids[3], ids[4]] })
    aliceClub = saved.json

    const duplicate = await act(alice, 'lineup', { formation: '2-2', lineup: [ids[0], ids[0], null, null, null] }, { at: at() })
    expect(duplicate.status).toBe(400)
  })

  it('sells a bench player for coins', async () => {
    const bench = aliceClub.cards.find(card => !aliceClub.club.state.lineup.includes(card.id))!
    const coins = aliceClub.club.state.coins
    const sold = await act(alice, 'sell', { cardId: bench.id }, { at: at() })
    expect(sold.status).toBe(200)
    expect(sold.json.club.state.coins).toBe(coins + sellValue(bench, players(bench.playerId)!, config))
    expect(sold.json.cards.map((card: OwnedCard) => card.id)).not.toContain(bench.id)
    aliceClub = sold.json
  })

  it('trains a card with coins', async () => {
    const card = aliceClub.cards[0]
    const trained = await act(alice, 'train', { cardId: card.id }, { at: at() })
    expect(trained.status).toBe(200)
    expect(trained.json.cards.find((entry: OwnedCard) => entry.id === card.id).trained).toBe(1)
    expect(trained.json.club.state.coins).toBeLessThan(aliceClub.club.state.coins)
    aliceClub = trained.json
  })

  it('folds duplicate cards from before copies stacked into one card, once, and merges the copies into a star', async () => {
    // A squad saved by the old rules could hold several cards of one footballer: plant three more of the first.
    const card = aliceClub.cards[0]
    for (let copy = 0; copy < 3; copy++)
      await payload.create({ collection: 'cards', data: { owner: alice.user!.id, playerId: card.playerId, stars: 1, trained: 0, copies: 0, source: 'pack' }, overrideAccess: true })
    const rows = async () => (await payload.find({ collection: 'cards', where: { and: [{ owner: { equals: alice.user!.id } }, { playerId: { equals: card.playerId } }] }, depth: 0, overrideAccess: true })).docs
    expect(await rows()).toHaveLength(4)

    // The next call folds them into the card that was there, as three spare copies, and deletes the rows.
    const synced = (await act(alice, 'sync', {}, { at: at() })).json as GameResponse
    const mine = synced.cards.filter(entry => entry.playerId === card.playerId)
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ id: card.id, stars: card.stars, copies: 3 })
    expect((await rows()).map(row => [String(row.id), row.copies])).toEqual([[card.id, 3]])
    // Nothing changes on the next call.
    const again = (await act(alice, 'sync', {}, { at: at() })).json as GameResponse
    expect(again.cards).toEqual(synced.cards)

    // Two copies merge into the next star on the same card, with one copy left over.
    const merged = await act(alice, 'upgrade', { cardId: card.id }, { at: at() })
    expect(merged.status).toBe(200)
    expect(merged.json.cards.find((entry: OwnedCard) => entry.id === card.id)).toMatchObject({ stars: card.stars + 1, copies: 1 })
    expect((await rows())[0].copies).toBe(1)
    expect((await act(alice, 'upgrade', { cardId: card.id }, { at: at() })).status).toBe(400)
    aliceClub = merged.json
  })

  it('sells several bench cards at once, paying for their spare copies, and refuses a starter among them', async () => {
    const bench = aliceClub.cards.filter(entry => !aliceClub.club.state.lineup.includes(entry.id))
    const starter = aliceClub.club.state.lineup.find((id): id is string => id !== null)!
    if (bench.length > 0) {
      const refused = await act(alice, 'sell-many', { cardIds: [bench[0].id, starter] }, { at: at() })
      expect(refused.status).toBe(400)
      expect(JSON.stringify(refused.json)).toContain('in-lineup')
      // A locked player is never sold: the whole sale is refused, and only its owner can lock or unlock it.
      expect((await act(alice, 'lock', { cardId: bench[0].id, locked: true }, { at: at() })).json.club.state.locked).toEqual([bench[0].id])
      const locked = await act(alice, 'sell-many', { cardIds: bench.map(entry => entry.id) }, { at: at() })
      expect(locked.status).toBe(400)
      expect(JSON.stringify(locked.json)).toContain('locked')
      expect((await act(bob, 'lock', { cardId: bench[0].id, locked: false }, { at: at() })).status).toBe(400)
      expect((await act(alice, 'lock', { cardId: bench[0].id, locked: false }, { at: at() })).json.club.state.locked).toEqual([])
      const sold = await act(alice, 'sell-many', { cardIds: bench.map(entry => entry.id) }, { at: at() })
      expect(sold.status).toBe(200)
      const paid = bench.reduce((sum, entry) => sum + sellValue(entry, players(entry.playerId)!, config), 0)
      expect(sold.json.club.state.coins).toBeGreaterThanOrEqual(aliceClub.club.state.coins + paid)
      expect(sold.json.cards).toHaveLength(aliceClub.cards.length - bench.length)
      aliceClub = sold.json
    }
    expect((await act(alice, 'sell-many', { cardIds: [] }, { at: at() })).status).toBe(400)
  })

  it('keeps the league table with the club, and rebuilds it exactly for a club saved before it was', async () => {
    const before = (await act(alice, 'sync', {}, { at: at() })).json as GameResponse
    const { table, ...league } = before.club.state.league
    expect(table!.rivals).toHaveLength(config.league.teams - 1)
    const played = table!.club.won + table!.club.drawn + table!.club.lost
    expect(table!.rivals.every(record => record.won + record.drawn + record.lost === played)).toBe(true)
    // Saved by the old version: no table in the state.
    await payload.update({ collection: 'clubs', id: before.club.id, data: { state: { ...before.club.state, league } as never }, overrideAccess: true })
    const after = (await act(alice, 'sync', {}, { at: at() })).json as GameResponse
    expect(after.club.state.league.table).toEqual(table)
    aliceClub = after
  })

  it('applies simultaneous changes one after the other, never losing one', async () => {
    const before = (await alice.get(`/api/clubs/${aliceClub.club.id}`)).json.version as number
    const ids = aliceClub.club.state.lineup
    const results = await Promise.all(['2-2', '3-1', '1-2-1', '2-1-1'].map(formation => act(alice, 'lineup', { formation, lineup: ids }, { at: at() })))
    expect(results.map(result => result.status)).toEqual([200, 200, 200, 200])
    // Each answer saw the one before it: four distinct versions, and the club ends four versions on.
    expect(new Set(results.map(result => result.json.club.version)).size).toBe(4)
    const after = (await alice.get(`/api/clubs/${aliceClub.club.id}`)).json
    expect(after.version).toBe(before + 4)
    const last = results.find(result => result.json.club.version === before + 4)!
    expect(after.state.formation).toBe(last.json.club.state.formation)
  })
})

describe('game config', () => {
  it('is public to read and refuses an invalid save', async () => {
    expect((await call('GET', '/api/globals/game-config')).status).toBe(200)
    await expect(payload.updateGlobal({ slug: 'game-config', data: { config: { ...config, version: 1, packs: { ...config.packs, oddsByLeague: [[50, 50, 50, 0, 0]] } } }, overrideAccess: true })).rejects.toThrow(/not valid/)
  })

  it('bumps the version on every save, and results carry it', async () => {
    const saved = await payload.updateGlobal({ slug: 'game-config', data: { config: { ...config } }, overrideAccess: true })
    expect((saved.config as unknown as { version: number }).version).toBe(config.version + 1)
    clearGameCache()
    const response = await act(alice, 'sync', {}, { at: aliceClub.club.state.league.nextKickoffAt })
    expect(response.json.configVersion).toBe(config.version + 1)
    const latest = await alice.get('/api/fixtures?limit=1&sort=-no')
    expect(latest.json.docs[0].configVersion).toBe(config.version + 1)
  })
})

describe('the app\'s api client', () => {
  it('creates a club and syncs through the real client, and gets a readable refusal', async () => {
    const client = createApiClient({ baseUrl: '', mode: 'cookie', fetch: inProcessFetch() })
    await client.auth.signInAnonymously()
    const created = await client.action<GameResponse>('/game/club', { ...newClub, name: 'Client FC' })
    expect(created.cards).toHaveLength(5)
    const synced = await client.action<GameResponse>('/game/sync')
    expect(synced.club.id).toBe(created.club.id)
    const refused = await client.action('/game/club', { ...newClub, name: 'Again' }).catch((error: unknown) => error)
    expect(refused).toBeInstanceOf(ApiError)
    expect((refused as ApiError).status).toBe(409)
    expect((refused as ApiError).message).toContain('already have a club')
  })
})

describe('friendlies', () => {
  it('plays one now, saves it as a friendly with no league points, pays coins, and stops at the day\'s limit', async () => {
    const carol = await guest()
    const at = Date.UTC(2026, 10, 20, 9)
    const club = (await act(carol, 'club', { ...newClub, name: 'Carol FC' }, { at })).json as GameResponse
    let coins = club.club.state.coins
    const paid: number[] = []
    for (let match = 0; match < config.friendly.maxPerDay; match++) {
      const response = await act(carol, 'friendly', {}, { at: at + 1000 + match })
      expect(response.status).toBe(200)
      const fixture = response.json.fixture
      expect(fixture).toMatchObject({ no: -2 - match, points: 0, kickoffAt: at + 1000 + match })
      expect(response.json.fixtures.at(-1)).toEqual(fixture)
      expect(response.json.club.state.coins - coins).toBe(fixture.coins)
      expect(response.json.club.state.league.points).toBe(0)
      coins = response.json.club.state.coins
      paid.push(fixture.coins)
    }
    expect(paid.slice(0, config.friendly.paidPerDay).every(amount => amount > 0)).toBe(true)
    expect((await act(carol, 'friendly', {}, { at: at + 5000 })).status).toBe(400)

    const saved = await carol.get('/api/fixtures?limit=100&depth=0&sort=-kickoffAt')
    const kinds = saved.json.docs.map((doc: { kind: string }) => doc.kind)
    expect(kinds.filter((kind: string) => kind === 'friendly')).toHaveLength(config.friendly.maxPerDay)
    expect(kinds.at(-1)).toBe('debut')
  })

  it('replays the first answer for a repeated key instead of playing twice', async () => {
    const dave = await guest()
    const at = Date.UTC(2026, 10, 21, 9)
    await act(dave, 'club', { ...newClub, name: 'Dave FC' }, { at })
    const first = await act(dave, 'friendly', {}, { key: 'friendly-once', at: at + 1000 })
    const again = await act(dave, 'friendly', {}, { key: 'friendly-once', at: at + 2000 })
    expect(again.json.fixture).toEqual(first.json.fixture)
    expect(again.json.club.state.friendlies.played).toBe(1)
  })
})

describe('the rolls a player cannot see coming', () => {
  it('seeds matches with the server\'s secret, so the public rules alone cannot tell what the next one will be', () => {
    const club = { id: 1, version: 7 }
    // A new secret with each save, and none of them the club id the app knows.
    expect(rollSecret(payload.secret, club)).not.toBe(rollSecret(payload.secret, { ...club, version: 8 }))
    expect(rollSecret(payload.secret, club)).not.toBe(rollSecret('another-secret', club))
    expect(rollSecret(payload.secret, club)).toMatch(/^[0-9a-f]{64}$/)
  })
})
