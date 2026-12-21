import type { ChanceResult, FixtureResult, GameResponse, Ticket } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import { randomUUID } from 'node:crypto'
import { DEFAULT_CONFIG, scorePenalties } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, perfectPenaltyTaps, tuned } from './game-helpers'
import { boot, guest, Session } from './harness'

// A new player's first minutes on the server: the first match finishes level with their penalty to win it (one free
// retake, and never a league point), and the welcome gift for saving the club pays once, to an account, never a guest.

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 16, 12)
let payload: Payload

const codeOf = (response: { json: { errors?: Array<{ data?: { code?: string } }> } }) => response.json.errors?.[0]?.data?.code

async function debutRow(owner: number): Promise<FixtureResult> {
  const found = await payload.find({ collection: 'fixtures', where: { and: [{ owner: { equals: owner } }, { no: { equals: -1 } }] }, limit: 1, depth: 0, overrideAccess: true })
  return found.docs[0] as unknown as FixtureResult
}

/** A penalty that does not go in: the first tap time that scores nothing. */
function missedPenalty(ticket: Ticket): number[] {
  for (let ms = 150; ms < 20_000; ms += 10) {
    if (scorePenalties(ticket.seed, [ms], tuned(ticket)).total === 0)
      return [ms]
  }
  throw new Error('No miss found.')
}

async function account(name: string): Promise<Session> {
  const email = `${name.toLowerCase()}.${randomUUID().slice(0, 6)}@example.com`
  const password = 'a long enough password'
  await new Session().post('/api/auth/sign-up/email', { email, password, name })
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]
  await payload.update({ collection: 'users', id: user.id, data: { emailVerified: true }, overrideAccess: true })
  const session = new Session()
  const signIn = await session.post('/api/auth/sign-in/email', { email, password })
  session.user = { id: Number(signIn.json.user.id), email }
  return session
}

beforeAll(async () => {
  payload = await boot()
})

describe('the first match', () => {
  it('finishes level, with the player\'s penalty to win it, worth coins and never a league point', async () => {
    const player = await guest()
    const created = await found(player, T0)
    const debut = created.fixtures.find(fixture => fixture.no === -1)!
    expect(debut).toMatchObject({ result: 'draw', points: 0 })
    expect(created.club.state.live).toMatchObject({ fixtureNo: -1, kind: 'penalty', minute: config.onboarding.debutChanceMinute })

    const started = await act(player, 'chance/start', { fixtureNo: -1 }, { at: T0 + 60_000 })
    expect(started.status, JSON.stringify(started.json)).toBe(200)
    const ticket = (started.json as GameResponse).club.state.ticket as Ticket
    const scored = await act(player, 'chance/finish', { taps: perfectPenaltyTaps(ticket) }, { at: T0 + 90_000 })
    expect(scored.status, JSON.stringify(scored.json)).toBe(200)
    const result = scored.json as GameResponse & ChanceResult
    expect(result).toMatchObject({ scored: true, before: 'draw', after: 'win', points: 0, coins: config.league.winCoins - config.league.drawCoins })
    expect(result.club.state.league.points).toBe(created.club.state.league.points)
    expect(await debutRow(player.user!.id)).toMatchObject({ result: 'win', goalsFor: debut.goalsFor + 1, points: 0, coins: config.league.winCoins })
  })

  it('gives one free retake after a miss, and no other friendly takes a moment', async () => {
    const player = await guest()
    await found(player, T0)
    const first = (await act(player, 'chance/start', { fixtureNo: -1 }, { at: T0 + 60_000 })).json.club.state.ticket as Ticket
    const missed = await act(player, 'chance/finish', { taps: missedPenalty(first) }, { at: T0 + 90_000 })
    expect(missed.json).toMatchObject({ scored: false, again: true })
    expect((missed.json as GameResponse).club.state.live).toMatchObject({ fixtureNo: -1, retried: true })
    const again = await act(player, 'chance/start', { fixtureNo: -1 }, { at: T0 + 120_000 })
    expect(again.status, JSON.stringify(again.json)).toBe(200)
    expect((again.json as GameResponse).club.state.ticket!.id).not.toBe(first.id)
    expect((await act(player, 'chance/start', { fixtureNo: -2 }, { at: T0 + 120_000 })).status).toBe(400)
  })
})

describe('the welcome gift for saving the club', () => {
  it('is refused to a guest, and paid once to an account', async () => {
    const visitor = await guest()
    await found(visitor, T0)
    expect(codeOf(await act(visitor, 'account-bonus/claim', {}, { at: T0 }))).toBe('account-bonus-guest')

    const player = await account('Gifted')
    const created = await found(player, T0)
    const claimed = await act(player, 'account-bonus/claim', {}, { at: T0 + 60_000 })
    expect(claimed.status, JSON.stringify(claimed.json)).toBe(200)
    const state = (claimed.json as GameResponse).club.state
    expect(state.accountBonusClaimed).toBe(true)
    expect(state.idle.gems).toBe(created.club.state.idle.gems + 100)
    expect(state.starPacks).toBe(created.club.state.starPacks + 1)
    expect(codeOf(await act(player, 'account-bonus/claim', {}, { at: T0 + 120_000 }))).toBe('account-bonus-claimed')
  })
})
