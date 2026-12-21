import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Payload } from 'payload'
import type { Session } from './harness'
import { Buffer } from 'node:buffer'
import { sign } from 'node:crypto'
import process from 'node:process'
import { DEFAULT_CONFIG, seasonOf } from '@ld/pixel-pitch-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, decideShown, found, HOUR } from './game-helpers'
import { boot, call, guest } from './harness'

const config = DEFAULT_CONFIG
const T0 = Date.UTC(2026, 10, 14, 12)
let now = T0
let payload: Payload
let alice: Session
let bob: Session
let transaction = 0

/** A rewarded-ad callback as AdMob sends it, signed with this run's test key, arriving at `at` on the server clock. */
function callback(fields: { userId: string, note: string, transactionId?: string, adUnit?: string }, options: { at?: number, tamper?: boolean } = {}) {
  const params = new URLSearchParams({
    ad_network: '5450213213286189855',
    // ADMOB_AD_UNITS in vitest.integration.config.ts.
    ad_unit: fields.adUnit ?? '1111111111',
    custom_data: fields.note,
    reward_amount: '1',
    reward_item: 'reward',
    timestamp: String(Date.now()),
    transaction_id: fields.transactionId ?? `tx-${++transaction}`,
    user_id: fields.userId,
  })
  const message = params.toString()
  const signature = sign('sha256', Buffer.from(message), { key: process.env.ADMOB_SSV_TEST_PRIVATE_KEY!, dsaEncoding: 'der' }).toString('base64url')
  const query = `${options.tamper ? message.replace('reward_amount=1', 'reward_amount=9') : message}&signature=${signature}&key_id=test`
  return call('GET', `/api/ads/admob-ssv?${query}`, { origin: null, headers: { 'x-debug-now': String(options.at ?? now) } })
}

const state = async (session: Session) => ((await act(session, 'sync', {}, { at: now })).json as GameResponse).club.state
async function ask(session: Session, reward: string) {
  const answer = await act(session, 'ad/start', { reward }, { at: now })
  return answer.json as { userId: string, note: string }
}

beforeAll(async () => {
  payload = await boot()
  alice = await guest()
  bob = await guest()
  await found(alice, T0)
  await found(bob, T0, 'Bob Rovers')
  // Ads are offered only once the club has played a league match.
  now = T0 + HOUR
  await state(alice)
  await state(bob)
})

describe('rewarded ads', () => {
  it('pays a reward once Google says the ad was watched, and only once', async () => {
    const before = (await state(alice)).idle.shelfPacks
    // Open a pack so the shelf has room for one more.
    await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    await decideShown(alice, ['sell', 'sell', 'sell'], { at: now })
    const asked = await ask(alice, 'pack')
    expect(asked.userId).toBe(String(alice.user!.id))

    const paid = await callback({ userId: asked.userId, note: asked.note, transactionId: 'tx-once' })
    expect(paid.status).toBe(200)
    expect(paid.json.result).toBe('applied')
    expect((await state(alice)).idle.shelfPacks).toBe(before)
    // Google retries: the same ad view is not paid twice.
    const replay = await callback({ userId: asked.userId, note: asked.note, transactionId: 'tx-once' })
    expect(replay.json).toMatchObject({ ok: true, duplicate: true })
    expect((await state(alice)).idle.shelfPacks).toBe(before)
    const events = await payload.find({ collection: 'ad-reward-events', where: { transactionId: { equals: 'tx-once' } }, overrideAccess: true })
    expect(events.docs).toHaveLength(1)
  })

  it('refuses a callback that is not signed by Google, and pays nothing for it', async () => {
    expect((await callback({ userId: String(alice.user!.id), note: 'pack.1.x' }, { tamper: true })).status).toBe(403)
    expect((await call('GET', '/api/ads/admob-ssv?user_id=1&custom_data=pack', { origin: null })).status).toBe(403)
  })

  it('pays nothing for an ad watched in someone else\'s app, even one Google signed', async () => {
    await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    await decideShown(alice, ['sell', 'sell', 'sell'], { at: now })
    const asked = await ask(alice, 'pack')
    const before = (await state(alice)).idle.shelfPacks
    const elsewhere = await callback({ userId: asked.userId, note: asked.note, adUnit: '9999999999' })
    expect(elsewhere.status).toBe(200)
    expect(elsewhere.json.result).toBe('bad-unit')
    expect((await state(alice)).idle.shelfPacks).toBe(before)
  })

  it('pays only the club that asked: a note signed for one player cannot pay another', async () => {
    await act(bob, 'packs/open', { source: 'shelf' }, { at: now })
    await decideShown(bob, ['sell', 'sell', 'sell'], { at: now })
    await act(alice, 'packs/open', { source: 'shelf' }, { at: now })
    await decideShown(alice, ['sell', 'sell', 'sell'], { at: now })
    const asked = await ask(alice, 'pack')
    expect(asked.note).toMatch(/^pack\.\d+\./)
    const bobBefore = (await state(bob)).idle.shelfPacks
    const stolen = await callback({ userId: String(bob.user!.id), note: asked.note })
    expect(stolen.json.result).toBe('bad-note')
    expect((await state(bob)).idle.shelfPacks).toBe(bobBefore)
  })

  it('refuses an old note and a reward over the daily cap, without Google retrying', async () => {
    const asked = await ask(bob, 'pack')
    const old = await callback({ userId: asked.userId, note: asked.note }, { at: now + 2 * HOUR })
    expect(old.status).toBe(200)
    expect(old.json.result).toBe('stale')

    // Two packs a day: the first is paid, the second too, the third is refused.
    for (let paid = 0; paid < config.ads.perDay.pack; paid++) {
      await act(bob, 'packs/open', { source: 'shelf' }, { at: now })
      await decideShown(bob, ['sell', 'sell', 'sell'], { at: now })
      const note = await ask(bob, 'pack')
      expect((await callback({ userId: note.userId, note: note.note })).json.result).toBe('applied')
    }
    expect((await act(bob, 'ad/start', { reward: 'pack' }, { at: now })).status).toBe(400)
  })

  it('gives League Pass holders the reward with no ad, but not the pack, and nobody else', async () => {
    // Alice has one pack reward left today, and a shelf with room from the test before.
    const refused = await act(alice, 'ad/reward', { reward: 'pack' }, { at: now })
    expect(refused.status).toBe(400)
    expect(JSON.stringify(refused.json)).toContain('ad-watch')

    const club = await payload.find({ collection: 'clubs', where: { owner: { equals: alice.user!.id } }, overrideAccess: true })
    const current = club.docs[0]
    const passSeason = seasonOf(now, config)
    const saved = current.state as { idle: object, ads: object }
    // A stadium collection just made, so the stadium reward is on offer too.
    const ads = { ...saved.ads, lastStadium: { coins: 120, at: now } }
    await payload.update({ collection: 'clubs', id: current.id, data: { state: { ...saved, ads, idle: { ...saved.idle, passSeason, hasPass: true } } as never }, overrideAccess: true })
    expect((await state(alice)).idle.hasPass).toBe(true)
    // A pack is random, so the Pass does not pay it: a Pass holder watches the ad for it, like everyone else.
    const pack = await act(alice, 'ad/reward', { reward: 'pack' }, { at: now })
    expect(pack.status).toBe(400)
    expect(JSON.stringify(pack.json)).toContain('ad-watch')
    const free = await act(alice, 'ad/reward', { reward: 'stadium' }, { at: now })
    expect(free.status, JSON.stringify(free.json)).toBe(200)
    expect(free.json.reward).toBe('stadium')
  })
})
