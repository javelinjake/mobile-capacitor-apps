import type { GameResponse } from '@ld/pixel-pitch-core'
import type { Session } from './harness'
import { beforeAll, describe, expect, it } from 'vitest'
import { act, found, HOUR } from './game-helpers'
import { boot, guest } from './harness'

const T0 = Date.UTC(2026, 10, 12, 12)

let alice: Session
let bob: Session

beforeAll(async () => {
  await boot()
  alice = await guest()
  bob = await guest('bearer')
  await found(alice, T0)
  await found(bob, T0, 'Bob FC')
})

describe('club news', () => {
  it('keeps the matches played while away on the club until the player says they have seen them', async () => {
    // The quick opening plays its first matches in the first hour; back two hours later, they are news.
    const back = (await act(alice, 'sync', {}, { at: T0 + 2 * HOUR })).json as GameResponse
    const news = back.club.state.news!
    expect(news.matches!.played).toBeGreaterThan(0)

    // Any other answer still carries it: it is no longer lost when a later answer replaces the one that had it.
    const later = (await act(alice, 'sync', {}, { at: T0 + 2 * HOUR + 60_000 })).json as GameResponse
    expect(later.club.state.news).toEqual(news)

    // Seen with an old `at`, it stays; with its own, it goes. A repeated request answers the same.
    const stale = await act(alice, 'news/seen', { at: news.at - 1 }, { at: T0 + 2 * HOUR + 120_000 })
    expect(stale.status).toBe(200)
    expect((stale.json as GameResponse).club.state.news).toEqual(news)
    const seen = await act(alice, 'news/seen', { at: news.at }, { key: 'news-seen-1', at: T0 + 2 * HOUR + 180_000 })
    expect(seen.status).toBe(200)
    expect((seen.json as GameResponse).club.state.news).toBeNull()
    const again = await act(alice, 'news/seen', { at: news.at }, { key: 'news-seen-1', at: T0 + 2 * HOUR + 180_000 })
    expect(again.json).toEqual(seen.json)
  })

  it('only clears the caller\'s own news', async () => {
    const bobs = (await act(bob, 'sync', {}, { at: T0 + 2 * HOUR })).json as GameResponse
    const news = bobs.club.state.news!
    const alices = (await act(alice, 'sync', {}, { at: T0 + 2 * HOUR + 240_000 })).json as GameResponse
    // Alice sending Bob's `at` changes nothing of Bob's.
    await act(alice, 'news/seen', { at: news.at }, { at: T0 + 2 * HOUR + 300_000 })
    expect(((await act(bob, 'sync', {}, { at: T0 + 2 * HOUR + 300_000 })).json as GameResponse).club.state.news).toEqual(news)
    expect(alices.club.id).not.toBe(bobs.club.id)
  })

  it('refuses a request without `at`', async () => {
    expect((await act(alice, 'news/seen', {}, { at: T0 + 3 * HOUR })).status).toBe(400)
  })
})
