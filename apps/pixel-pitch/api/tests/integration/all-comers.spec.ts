import type { ClubState, GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { randomUUID } from 'node:crypto'
import { allComersReward, allComersRule, allComersTieKey, allComersWeek, crewWeekStart, DEFAULT_CONFIG } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, DAY, found, HOUR, savedReport } from './game-helpers'
import { boot, guest } from './harness'

// The All-Comers Cup: the fee is charged once, another player's entry cannot be read, the board shows only public
// parts, a tie meets the nearest entry and leaves it alone, and three defeats (or seven wins) end a run.

const config = DEFAULT_CONFIG
/** A Monday in 2027, a week no other spec plays in. */
const WEEK = allComersWeek(Date.UTC(2027, 2, 3, 12), config)
const MONDAY = crewWeekStart(WEEK, config) + 12 * HOUR

let payload: Payload
let alice: Session
let bob: Session

function cup(session: Session, path: string, body: unknown, at: number) {
  return session.post(`/api/cup/all-comers${path}`, body, { headers: { 'idempotency-key': randomUUID(), 'x-debug-now': String(at) } })
}
const sync = async (session: Session, at: number) => (await act(session, 'sync', {}, { at })).json as GameResponse
async function setState(session: Session, at: number, patch: (state: ClubState) => Partial<ClubState>) {
  const current = await sync(session, at)
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, ...patch(current.club.state) } as never }, overrideAccess: true })
}
/** Every footballer in the catalogue's first album teams, so any week's rule can be met. */
async function bigSquad(session: Session, at: number) {
  const current = await sync(session, at)
  const players = await payload.find({ collection: 'players', sort: 'catalogueId', limit: 60, depth: 0, overrideAccess: true })
  const owned = new Set((await payload.find({ collection: 'cards', where: { owner: { equals: session.user!.id } }, depth: 0, overrideAccess: true })).docs.map(card => card.playerId))
  for (const player of players.docs.filter(doc => !owned.has(doc.catalogueId)))
    await payload.create({ collection: 'cards', data: { owner: session.user!.id, playerId: player.catalogueId, stars: 1, trained: 0, copies: 0, source: 'pack' } as never, overrideAccess: true })
  return current
}
const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code
const entryOf = async (session: Session) => (await payload.find({ collection: 'cup-entries', where: { and: [{ owner: { equals: session.user!.id } }, { week: { equals: WEEK } }] }, depth: 0, overrideAccess: true })).docs[0]

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, MONDAY - 5 * DAY, 'Alice Athletic')
  await found(bob, MONDAY - 5 * DAY, 'Bob Rovers')
  for (const session of [alice, bob]) {
    await bigSquad(session, MONDAY - DAY)
    await setState(session, MONDAY - DAY, state => ({ coins: 50_000, league: { ...state.league, tier: 3 } }))
  }
})

describe('the All-Comers Cup', () => {
  it('is closed below Park League 1', async () => {
    const carol = await guest()
    await found(carol, MONDAY - DAY, 'Carol City')
    const refused = await cup(carol, '/enter', {}, MONDAY)
    expect(refused.status).toBe(400)
    expect(JSON.stringify(refused.json)).toContain('opens in Park League 1')
  })

  it('charges the fee once, with a line-up inside the week\'s rule', async () => {
    const before = (await sync(alice, MONDAY)).club.state.coins
    const entered = await cup(alice, '/enter', {}, MONDAY)
    expect(entered.status, JSON.stringify(entered.json)).toBe(200)
    expect(entered.json.club.state.coins).toBe(before - config.cups.allComers.fee)
    expect(entered.json.club.state.allComers).toMatchObject({ week: WEEK })
    expect((await cup(alice, '/enter', {}, MONDAY + 1000)).status).toBe(400)
    const fees = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: alice.user!.id } }, { reason: { equals: 'all-comers' } }] }, depth: 0, overrideAccess: true })
    expect(fees.docs.map(doc => doc.amount)).toEqual([-config.cups.allComers.fee])
    expect(await entryOf(alice)).toMatchObject({ week: WEEK, wins: 0, losses: 0, clubName: 'Alice Athletic' })
  })

  it('keeps a club\'s entry its own, and shows only public parts on the board', async () => {
    expect((await cup(bob, '/enter', {}, MONDAY)).status).toBe(200)
    const list = await bob.get('/api/cup-entries?depth=0')
    const docs = (list.json?.docs ?? []) as Array<{ owner: number }>
    expect(docs.every(doc => doc.owner === bob.user!.id)).toBe(true)
    const aliceEntry = await entryOf(alice)
    expect([403, 404]).toContain((await bob.get(`/api/cup-entries/${aliceEntry.id}`)).status)
    expect((await bob.patch(`/api/cup-entries/${(await entryOf(bob)).id}`, { wins: 7 })).status).toBe(403)

    const view = await cup(bob, '', {}, MONDAY + HOUR)
    expect(view.status).toBe(200)
    expect(view.json.board.length).toBeGreaterThanOrEqual(2)
    for (const row of view.json.board)
      expect(Object.keys(row).sort()).toEqual(['clubName', 'crest', 'kitPrimary', 'kitSecondary', 'losses', 'rank', 'wins', 'you'])
    expect(view.json.board.filter((row: { you: boolean }) => row.you)).toHaveLength(1)
    // Bob entered after Alice: his first tie is drawn against her, and he sees only her public side.
    expect(view.json.next).toMatchObject({ round: 1, opponent: { name: 'Alice Athletic', club: { crest: expect.any(Number) } } })
    expect(Object.keys(view.json.next.opponent).sort()).toEqual(['club', 'formation', 'name', 'names', 'rating'])
    expect(JSON.stringify(view.json.next)).not.toContain('owner')
    expect(JSON.stringify(view.json.next)).not.toContain('entryId')
  })

  it('only saves a cup line-up that meets the rule, and will not sell its players', async () => {
    const state = (await sync(alice, MONDAY + HOUR)).club.state
    const lineup = state.allComers!.lineup
    const broken = await cup(alice, '/lineup', { formation: state.allComers!.formation, lineup: [lineup[0], null, lineup[2], lineup[3], lineup[4]] }, MONDAY + HOUR)
    expect(broken.status).toBe(400)
    const saved = await cup(alice, '/lineup', { formation: state.allComers!.formation, lineup: [...lineup].reverse() }, MONDAY + HOUR)
    expect(saved.status).toBe(200)
    const bench = lineup.find(id => id && !state.lineup.includes(id))
    if (bench) {
      const sale = await act(alice, 'sell', { cardId: bench }, { at: MONDAY + HOUR })
      expect(sale.status).toBe(400)
      expect(JSON.stringify(sale.json)).toContain('All-Comers')
    }
  })

  it('meets the nearest entry, leaves it alone, and never meets it twice', async () => {
    const bobBefore = await entryOf(bob)
    const first = await cup(alice, '/play', {}, MONDAY + 2 * HOUR)
    expect(first.status, JSON.stringify(first.json)).toBe(200)
    expect(first.json.opponent).toMatchObject({ name: 'Bob Rovers', club: { crest: expect.any(Number) } })
    expect(JSON.stringify(first.json.opponent)).not.toContain('owner')
    expect(first.json.run.ties).toHaveLength(1)
    // Its report has Bob's club as it looks, and nothing of Bob's but that.
    const report = await savedReport(payload, alice, allComersTieKey(WEEK, 1))
    expect(report).toMatchObject({ competition: 'all-comers', advanced: first.json.tie.result === 'win', theirs: { name: 'Bob Rovers', crest: first.json.opponent.club.crest } })
    expect(await savedReport(payload, bob, allComersTieKey(WEEK, 1))).toBeNull()
    const bobAfter = await entryOf(bob)
    expect({ wins: bobAfter.wins, losses: bobAfter.losses, ties: bobAfter.ties }).toEqual({ wins: bobBefore.wins, losses: bobBefore.losses, ties: bobBefore.ties })

    // The next tie is drawn as soon as this one is played (Bob is met, so a made-up side), and played as drawn.
    const drawn = (await cup(alice, '', {}, MONDAY + 2 * HOUR + 1000)).json.next
    expect(drawn).toMatchObject({ round: 2 })
    expect(drawn.opponent.name).not.toBe('Bob Rovers')
    const second = await cup(alice, '/play', {}, MONDAY + 3 * HOUR)
    expect(second.status).toBe(200)
    expect(second.json.opponent).toMatchObject({ name: drawn.opponent.name, rating: drawn.opponent.rating, formation: drawn.opponent.formation })
    // Two a day.
    expect((await cup(alice, '/play', {}, MONDAY + 4 * HOUR)).status).toBe(400)
  })

  it('ends a run at three defeats, and pays its wins once', async () => {
    const entry = await entryOf(alice)
    await payload.update({ collection: 'cup-entries', id: entry.id, data: { wins: 2, losses: 3 }, overrideAccess: true })
    const over = await cup(alice, '/play', {}, MONDAY + DAY)
    expect(over.status).toBe(400)
    expect(JSON.stringify(over.json)).toContain('over this week')
    const before = (await sync(alice, MONDAY + DAY)).club.state.coins
    const claimed = await cup(alice, '/claim', { week: WEEK }, MONDAY + DAY)
    expect(claimed.status).toBe(200)
    expect(claimed.json.rewards).toEqual(allComersReward(2, config))
    expect(claimed.json.club.state.coins).toBe(before + allComersReward(2, config).find(reward => reward.kind === 'coins')!.amount)
    expect((await cup(alice, '/claim', { week: WEEK }, MONDAY + DAY + 1000)).status).toBe(400)
  })

  it('lets the line-up go when the week ends', async () => {
    const state = (await sync(alice, MONDAY + 8 * DAY)).club.state
    expect(state.allComers).toBeNull()
  })
})

describe('a cup team that no longer meets the week\'s rule', () => {
  // Two weeks on, an "Under 70" week, which no other spec plays in.
  const CAPPED = WEEK + 2
  const CAPPED_MONDAY = crewWeekStart(CAPPED, config) + 12 * HOUR

  it('is refused at the next tie with the rule\'s code, when a card has been trained over the cap since entry', async () => {
    expect(allComersRule(CAPPED, config).maxRating).toBe(70)
    const dave = await guest()
    await found(dave, CAPPED_MONDAY - 5 * DAY, 'Dave United')
    await bigSquad(dave, CAPPED_MONDAY - DAY)
    await setState(dave, CAPPED_MONDAY - DAY, state => ({ coins: 50_000, league: { ...state.league, tier: 3 } }))
    const entered = await cup(dave, '/enter', {}, CAPPED_MONDAY)
    expect(entered.status, JSON.stringify(entered.json)).toBe(200)
    const lineup = (entered.json as GameResponse).club.state.allComers!.lineup

    // Trained after the line-up was saved (the cup team can still be trained): now well over 70.
    const card = await payload.findByID({ collection: 'cards', id: Number(lineup[0]), depth: 0, overrideAccess: true })
    await payload.update({ collection: 'cards', id: card.id, data: { trained: card.trained + 40 }, overrideAccess: true })

    const refused = await cup(dave, '/play', {}, CAPPED_MONDAY + HOUR)
    expect(refused.status).toBe(400)
    expect(codeOf(refused)).toBe('cup-rule')
    expect(refused.json.errors[0].message).toMatch(/no longer meets this week's rule/)
    const entry = (await payload.find({ collection: 'cup-entries', where: { and: [{ owner: { equals: dave.user!.id } }, { week: { equals: CAPPED } }] }, depth: 0, overrideAccess: true })).docs[0]
    expect(entry).toMatchObject({ wins: 0, losses: 0 })
  })
})
