import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { dayIndex, DEFAULT_CONFIG, FOOTBALLERS, PACK_CHANGED, packOffer, transferOffer, transferPrice } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, DAY, decideShown, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 10, 12)

let payload: Payload
let alice: Session
let bob: Session
let club: GameResponse
/** Clock for Alice's calls: each test moves it on, as time would. */
let now = T0

/** Puts packs back on Alice's shelf: it holds three, and these tests open more than that. */
async function stockShelf() {
  const current = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
  await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, idle: { ...current.club.state.idle, shelfPacks: config.shelf.capacity } } as never }, overrideAccess: true })
}

/** The players the app would show for the next bought pack of this kind, from the club as the server has it now. */
async function shown(session: Session, kind: 'buy' | 'pro' | 'arcade', position?: 'GK' | 'DEF' | 'MID' | 'FWD') {
  const current = (await act(session, 'sync', {}, { at: now })).json as GameResponse
  return packOffer(current.club.id, current.club.state, kind, dayIndex(now, config), FOOTBALLERS, config, position).map(player => player.id)
}
const buy = async (session: Session) => act(session, 'packs/buy', { shown: await shown(session, 'buy') }, { at: now })

const decide = (session: Session, decisions: string[], key?: string) => decideShown(session, decisions, { at: now, key })

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest('bearer')
  club = await found(alice, T0)
  await found(bob, T0, 'Bob FC')
})

describe('the pack shelf', () => {
  it('fills one pack every four hours and holds three', async () => {
    now = T0 + 9 * HOUR
    const synced = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    // A new club starts with a few packs, and the shelf adds one every four hours, up to what it holds.
    expect(synced.club.state.idle.shelfPacks).toBe(Math.min(config.shelf.capacity, config.onboarding.starterShelfPacks + Math.floor((9 * HOUR) / (config.shelf.intervalMinutes * 60_000))))

    // Long enough to fill a shelf several times over, and too soon for a promotion, whose packs go on top of a full one.
    now = T0 + 20 * HOUR
    const full = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    expect(full.club.state.league.tier).toBe(1)
    expect(full.club.state.idle.shelfPacks).toBe(config.shelf.capacity)
    club = full
  })
})

describe('opening a pack', () => {
  it('takes a pack off the shelf and holds three players from the catalogue', async () => {
    const response = await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    expect(response.status).toBe(200)
    const opened: GameResponse = response.json
    expect(opened.club.state.idle.shelfPacks).toBe(config.shelf.capacity - 1)
    expect(opened.club.state.pendingPack).toMatchObject({ no: 1, source: 'shelf' })
    const ids = opened.club.state.pendingPack!.playerIds
    expect(ids).toHaveLength(3)
    const found = await payload.find({ collection: 'players', where: { catalogueId: { in: ids } }, limit: 10, depth: 0, overrideAccess: true })
    expect(found.totalDocs).toBe(3)
    club = opened
  })

  it('keeps the pack pending across syncs and refuses a second open', async () => {
    const synced = (await act(alice, 'sync', {}, { at: now + 1000 })).json as GameResponse
    expect(synced.club.state.pendingPack).toEqual(club.club.state.pendingPack)
    const second = await act(alice, 'packs/open', { source: 'shelf' }, { at: now + 1000 })
    expect(second.status).toBe(400)
    expect(JSON.stringify(second.json)).toContain('pending-pack')
  })

  it('replays the same answer for a repeated key, so a retry never opens two', async () => {
    const decided = await decide(alice, ['sell', 'sell', 'sell'], 'settle-first')
    expect(decided.status).toBe(200)
    const first = await act(alice, 'packs/open', { source: 'shelf' }, { at: now, key: 'open-once' })
    const again = await act(alice, 'packs/open', { source: 'shelf' }, { at: now, key: 'open-once' })
    expect(again.headers.get('idempotent-replay')).toBe('true')
    expect(again.json).toEqual(first.json)
    expect(first.json.club.state.packsOpened).toBe(2)
    await decide(alice, ['sell', 'sell', 'sell'])
  })

  it('opens exactly one pack when two requests arrive together', async () => {
    const results = await Promise.all([1, 2, 3].map(() => act(alice, 'packs/open', { source: 'shelf' }, { at: now })))
    expect(results.filter(result => result.status === 200)).toHaveLength(1)
    expect(results.filter(result => result.status === 400)).toHaveLength(2)
    await decide(alice, ['sell', 'sell', 'sell'])
  })

  it('rolls the same players for the same pack number, whatever the time', async () => {
    await stockShelf()
    const one = await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    const ids = one.json.club.state.pendingPack.playerIds
    const stored = await alice.get('/api/clubs?depth=0')
    expect(stored.json.docs[0].state.pendingPack.playerIds).toEqual(ids)
    await decide(alice, ['sell', 'sell', 'sell'])
  })
})

describe('signing and selling', () => {
  it('makes cards of the players signed and pays coins for the rest, with a ledger row for each sale', async () => {
    await stockShelf()
    const opened = (await act(alice, 'packs/open', { source: 'shelf' }, { at: now })).json as GameResponse
    const [first, second, third] = opened.club.state.pendingPack!.playerIds
    const before = opened.club.state.coins
    const cardsBefore = opened.cards.length

    const response = await decide(alice, ['sign', 'sell', 'sign'])
    expect(response.status).toBe(200)
    const settled: GameResponse & { signed: number, sold: number, coins: number } = response.json
    expect(settled.club.state.pendingPack).toBeNull()
    expect(settled.signed).toBe(2)
    expect(settled.sold).toBe(1)
    expect(settled.cards).toHaveLength(cardsBefore + 2)
    const added = settled.cards.slice(-2)
    expect(added.map(card => card.playerId)).toEqual([first, third])
    expect(added.every(card => /^\d+$/.test(card.id) && card.stars === 1)).toBe(true)
    expect(settled.club.state.coins).toBe(before + settled.coins)

    const row = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: alice.user!.id } }, { reason: { equals: 'sell' } }, { ref: { equals: second } }] }, depth: 0, overrideAccess: true })
    expect(row.docs.at(-1)?.amount).toBe(settled.coins)
    club = settled
  })

  it('keeps the album of everyone pulled, and refuses a new player when the bench is full', async () => {
    await stockShelf()
    expect(club.club.state.album.collected.length).toBeGreaterThan(3)
    const opened = await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    expect(opened.status).toBe(200)
    const pack = opened.json as GameResponse
    const pending = pack.club.state.pendingPack!.playerIds
    // Fill the bench with planted cards of other footballers, as a very long game would.
    const owned = new Set(pack.cards.map(card => card.playerId))
    const others = Array.from({ length: 200 }, (_, index) => `p${String(index + 1).padStart(3, '0')}`).filter(id => !owned.has(id) && !pending.includes(id))
    const onBench = pack.cards.filter(card => !pack.club.state.lineup.includes(card.id)).length
    for (const playerId of others.slice(0, config.cards.benchSize - onBench))
      await payload.create({ collection: 'cards', data: { owner: alice.user!.id, playerId, stars: 1, trained: 0, copies: 0, source: 'pack' }, overrideAccess: true })
    // A footballer the club does not have needs a place, and there is none.
    const newcomer = pending.findIndex(id => !owned.has(id))
    expect(newcomer).toBeGreaterThanOrEqual(0)
    const full = await decide(alice, pending.map((_, index) => (index === newcomer ? 'sign' : 'sell')))
    expect(full.status).toBe(400)
    expect(JSON.stringify(full.json)).toContain('bench-full')
    expect((await decide(alice, ['sell', 'sell', 'sell'])).status).toBe(200)
  })

  it('refuses a decision with nothing pending, and one with the wrong choices', async () => {
    await stockShelf()
    expect((await decide(alice, ['sign', 'sign', 'sign'])).status).toBe(400)
    await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    expect((await decide(alice, ['sign'])).status).toBe(400)
    expect((await decide(alice, ['sign', 'keep', 'sell'])).status).toBe(400)
    expect((await act(alice, 'packs/decide', { decisions: 'sign' }, { at: now })).status).toBe(400)
    await decide(alice, ['sell', 'sell', 'sell'])
  })
})

describe('a decision made for one pack', () => {
  /** Everything a pack decision could change, to check that a refused one changed none of it. */
  async function snapshot(session: Session) {
    const current = (await act(session, 'sync', {}, { at: now })).json as GameResponse
    const ledger = await payload.count({ collection: 'ledger', where: { owner: { equals: session.user!.id } }, overrideAccess: true })
    return { pending: current.club.state.pendingPack, cards: current.cards, coins: current.club.state.coins, album: current.club.state.album, ledger: ledger.totalDocs }
  }

  it('is refused, changing nothing, once that pack was decided and another opened on a second device', async () => {
    await stockShelf()
    const phone = (await act(alice, 'packs/open', { source: 'shelf' }, { at: now })).json as GameResponse
    const packA = phone.club.state.pendingPack!
    // The tablet decides pack A and opens pack B.
    expect((await decide(alice, ['sell', 'sell', 'sell'])).status).toBe(200)
    expect((await act(alice, 'packs/open', { source: 'shelf' }, { at: now })).status).toBe(200)
    const before = await snapshot(alice)
    expect(before.pending!.no).toBe(packA.no + 1)

    // The phone, still showing pack A, signs all three.
    const stale = await act(alice, 'packs/decide', { packNo: packA.no, playerIds: packA.playerIds, decisions: ['sign', 'sign', 'sign'] }, { at: now })
    expect(stale.status).toBe(400)
    expect(JSON.stringify(stale.json)).toContain(PACK_CHANGED)
    expect(await snapshot(alice)).toEqual(before)

    // Pack B's players with pack A's number, or in another order: refused too.
    const packB = before.pending!
    expect((await act(alice, 'packs/decide', { packNo: packA.no, playerIds: packB.playerIds, decisions: ['sell', 'sell', 'sell'] }, { at: now })).status).toBe(400)
    const reordered = [...packB.playerIds].reverse()
    if (reordered.join() !== packB.playerIds.join())
      expect((await act(alice, 'packs/decide', { packNo: packB.no, playerIds: reordered, decisions: ['sell', 'sell', 'sell'] }, { at: now })).status).toBe(400)
    expect(await snapshot(alice)).toEqual(before)

    // The choices made looking at pack B go through.
    expect((await act(alice, 'packs/decide', { packNo: packB.no, playerIds: packB.playerIds, decisions: ['sell', 'sell', 'sell'] }, { at: now })).status).toBe(200)
  })

  it('is refused without the pack it was made for, as an out-of-date app sends it', async () => {
    await stockShelf()
    await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    const before = await snapshot(alice)
    const old = await act(alice, 'packs/decide', { decisions: ['sell', 'sell', 'sell'] }, { at: now })
    expect(old.status).toBe(400)
    expect(JSON.stringify(old.json)).toContain('update-app')
    expect((await act(alice, 'packs/decide', { packNo: before.pending!.no, decisions: ['sell', 'sell', 'sell'] }, { at: now })).status).toBe(400)
    expect(await snapshot(alice)).toEqual(before)
    await decide(alice, ['sell', 'sell', 'sell'])
  })

  it('replays its answer for a retried key after the response was lost, without touching the next pack', async () => {
    await stockShelf()
    const opened = (await act(alice, 'packs/open', { source: 'shelf' }, { at: now })).json as GameResponse
    const pack = opened.club.state.pendingPack!
    const body = { packNo: pack.no, playerIds: pack.playerIds, decisions: ['sell', 'sell', 'sell'] }
    const first = await act(alice, 'packs/decide', body, { at: now, key: 'decide-lost-response' })
    expect(first.status).toBe(200)
    await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    const before = await snapshot(alice)
    const retry = await act(alice, 'packs/decide', body, { at: now, key: 'decide-lost-response' })
    expect(retry.headers.get('idempotent-replay')).toBe('true')
    expect(await snapshot(alice)).toEqual(before)
    await decide(alice, ['sell', 'sell', 'sell'])
  })
})

describe('buying packs', () => {
  const setCoins = async (coins: number) => {
    const current = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, coins } as never }, overrideAccess: true })
  }

  it('costs 2,000 coins, opens at once, and stops at 3 a day', async () => {
    now += 2 * DAY
    await setCoins(20_000)
    let coins = 20_000
    for (let bought = 1; bought <= config.shelf.extraPacksPerDay; bought++) {
      const response = await buy(alice)
      expect(response.status).toBe(200)
      coins -= config.shelf.extraPackCoins
      expect(response.json.club.state.coins).toBe(coins)
      expect(response.json.club.state.pendingPack.source).toBe('buy')
      // Selling all three brings some coins back; follow the balance the server reports.
      const settled = await decide(alice, ['sell', 'sell', 'sell'])
      coins = settled.json.club.state.coins
    }
    const fourth = await buy(alice)
    expect(fourth.status).toBe(400)
    expect(JSON.stringify(fourth.json)).toContain('daily-limit')
  })

  it('sells only the players the app showed, and refuses an offer that has moved on', async () => {
    now += DAY
    await setCoins(20_000)
    const offer = await shown(alice, 'buy')
    const missing = await act(alice, 'packs/buy', {}, { at: now })
    expect(missing.status).toBe(400)
    const bought = await act(alice, 'packs/buy', { shown: offer }, { at: now })
    expect(bought.status).toBe(200)
    expect(bought.json.club.state.pendingPack.playerIds).toEqual(offer)
    await decide(alice, ['sell', 'sell', 'sell'])
    // A phone still showing that offer the next day, when the offer has moved on, is refused.
    now += DAY
    const old = await act(alice, 'packs/buy', { shown: offer }, { at: now })
    expect(old.status).toBe(400)
    expect(JSON.stringify(old.json)).toContain('offer-changed')
  })

  it('starts again the next day', async () => {
    now += DAY
    expect((await buy(alice)).status).toBe(200)
    await decide(alice, ['sell', 'sell', 'sell'])
  })

  it('refuses without the coins', async () => {
    now += DAY
    await setCoins(100)
    const response = await buy(alice)
    expect(response.status).toBe(400)
    expect(JSON.stringify(response.json)).toContain('coins')
  })

  it('writes a ledger row for each purchase', async () => {
    const rows = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: alice.user!.id } }, { reason: { equals: 'buy-pack' } }] }, limit: 20, depth: 0, overrideAccess: true })
    // The day's limit, the next day's buy and the one bought from what the app showed.
    expect(rows.totalDocs).toBe(config.shelf.extraPacksPerDay + 2)
    expect(rows.docs.every(row => row.amount === -config.shelf.extraPackCoins && row.currency === 'coins')).toBe(true)
  })
})

describe('arcade packs', () => {
  it('cost tokens and refuse without them', async () => {
    now += HOUR
    expect((await act(alice, 'packs/arcade', { position: 'GK', shown: await shown(alice, 'arcade', 'GK') }, { at: now })).status).toBe(400)

    const current = (await act(alice, 'sync', {}, { at: now })).json as GameResponse
    await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, tokens: 700 } as never }, overrideAccess: true })
    const bought = await act(alice, 'packs/arcade', { position: 'GK', shown: await shown(alice, 'arcade', 'GK') }, { at: now })
    expect(bought.status).toBe(200)
    expect(bought.json.club.state.tokens).toBe(700 - config.cabinets.arcadePackTokens)
    expect(bought.json.club.state.pendingPack.source).toBe('arcade')
    expect((await act(alice, 'packs/arcade', { position: 'WING', shown: [] }, { at: now })).status).toBe(400)

    const settled = await decide(alice, ['sell', 'sell', 'sell'])
    expect(settled.status).toBe(200)
    const row = await payload.find({ collection: 'ledger', where: { and: [{ owner: { equals: alice.user!.id } }, { reason: { equals: 'arcade-pack' } }] }, depth: 0, overrideAccess: true })
    expect(row.docs.at(-1)).toMatchObject({ currency: 'tokens', amount: -config.cabinets.arcadePackTokens, ref: 'GK' })
  })
})

describe('coins: the Pro pack and the transfer list', () => {
  it('sells one Pro pack a day, with a Pro or better in it, and two players a day from the club\'s own list', async () => {
    now += DAY
    // A new club, with room on its bench.
    const carol = await guest()
    await found(carol, now)
    const current = (await act(carol, 'sync', {}, { at: now })).json as GameResponse
    await payload.update({ collection: 'clubs', id: current.club.id, data: { state: { ...current.club.state, coins: 500_000 } as never }, overrideAccess: true })

    const pro = await act(carol, 'packs/pro', { shown: await shown(carol, 'pro') }, { at: now })
    expect(pro.status, JSON.stringify(pro.json)).toBe(200)
    expect(pro.json.club.state.pendingPack.source).toBe('pro')
    const rarities = pro.json.club.state.pendingPack.playerIds.map((id: string) => FOOTBALLERS.find(player => player.id === id)!.rarity)
    expect(rarities.some((rarity: string) => ['pro', 'star', 'legend'].includes(rarity))).toBe(true)
    const settled = await decide(carol, ['sell', 'sell', 'sell'])
    expect(settled.status).toBe(200)
    expect((await act(carol, 'packs/pro', { shown: await shown(carol, 'pro') }, { at: now })).status).toBe(400)

    const offer = transferOffer(current.club.id, dayIndex(now, config), FOOTBALLERS, config)
    const pros = offer.filter(player => player.rarity === 'pro')
    const first = await act(carol, 'transfer/buy', { playerId: pros[0].id }, { at: now })
    expect(first.status, JSON.stringify(first.json)).toBe(200)
    expect(first.json.club.state.coins).toBe(settled.json.club.state.coins - transferPrice(pros[0], config))
    expect(first.json.cards.some((card: { playerId: string }) => card.playerId === pros[0].id)).toBe(true)
    expect((await act(carol, 'transfer/buy', { playerId: pros[0].id }, { at: now })).status).toBe(400)
    // Bob's list is not Alice's: a player only on hers is refused to him.
    const bobs = (await act(bob, 'sync', {}, { at: now })).json as GameResponse
    const only = offer.find(player => !transferOffer(bobs.club.id, dayIndex(now, config), FOOTBALLERS, config).some(entry => entry.id === player.id))
    if (only)
      expect((await act(bob, 'transfer/buy', { playerId: only.id }, { at: now })).status).toBe(400)
  })
})

describe('privacy', () => {
  it('lets one player settle only their own pack', async () => {
    now += HOUR
    const opened = await act(bob, 'packs/open', { source: 'shelf' }, { at: now })
    expect(opened.status).toBe(200)
    const bobsPack = opened.json.club.state.pendingPack

    // Alice has nothing pending, and nothing she sends reaches Bob's pack.
    const attempt = await act(alice, 'packs/decide', { packNo: bobsPack.no, playerIds: bobsPack.playerIds, decisions: ['sell', 'sell', 'sell'] }, { at: now })
    expect(attempt.status).toBe(400)
    const bobAgain = (await act(bob, 'sync', {}, { at: now })).json as GameResponse
    expect(bobAgain.club.state.pendingPack).toEqual(bobsPack)

    const seen = await bob.get('/api/cards?depth=0&limit=100')
    expect(seen.json.docs.every((card: { owner: number }) => card.owner === bob.user!.id)).toBe(true)
    expect((await bob.patch(`/api/clubs/${bobAgain.club.id}`, { state: { ...bobAgain.club.state, pendingPack: null } })).status).toBe(403)
  })
})
