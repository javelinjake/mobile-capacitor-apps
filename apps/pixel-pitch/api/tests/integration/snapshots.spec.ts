import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'
import { clearGameCache } from '../../cms/game/load'
import { act, DAY, found, HOUR } from './game-helpers'
import { boot, call, guest } from './harness'

// Line-up snapshots: the crew games play every kick-off with the line-up in force at that moment, so the server keeps
// one each time a player's fielded side changes, and prunes the old ones without ever losing a player's newest.

const T0 = Date.UTC(2026, 11, 2, 12)
let payload: Payload

const snapshotsOf = async (owner: number) => (await payload.find({ collection: 'lineup-snapshots', where: { owner: { equals: owner } }, sort: 'at', overrideAccess: true })).docs

beforeAll(async () => {
  payload = await boot()
  clearGameCache()
})

describe('line-up snapshots', () => {
  it('are taken when the fielded side changes, and only then, at the server\'s time', async () => {
    const alice = await guest()
    const club = await found(alice, T0)
    // Founding the club fields its first five: the first snapshot. A sync that changes nothing adds none.
    await act(alice, 'sync', {}, { at: T0 + HOUR })
    const first = await snapshotsOf(alice.user!.id)
    expect(first).toHaveLength(1)
    expect(first[0]).toMatchObject({ at: new Date(T0).toISOString(), formation: club.club.state.formation })
    expect((first[0].players as unknown[]).filter(Boolean)).toHaveLength(5)
    expect(first[0].score).toBeGreaterThan(0)

    // Nothing changed: no new snapshot.
    await act(alice, 'sync', {}, { at: T0 + 2 * HOUR })
    expect(await snapshotsOf(alice.user!.id)).toHaveLength(1)

    // A new formation is a new side.
    const changed = await act(alice, 'lineup', { formation: '3-1', lineup: club.club.state.lineup }, { at: T0 + 3 * HOUR })
    expect(changed.status, JSON.stringify(changed.json)).toBe(200)
    const after = await snapshotsOf(alice.user!.id)
    expect(after).toHaveLength(2)
    expect(after[1]).toMatchObject({ at: new Date(T0 + 3 * HOUR).toISOString(), formation: '3-1' })
  })

  it('carry a starter\'s skill once it unlocks, and the skill makes a new snapshot', async () => {
    const frank = await guest()
    const club = await found(frank, T0)
    await act(frank, 'sync', {}, { at: T0 + HOUR })
    expect(await snapshotsOf(frank.user!.id)).toHaveLength(1)
    expect(JSON.stringify((await snapshotsOf(frank.user!.id))[0].players)).not.toContain('skill')
    // A starter's card at three stars (as merges would make it): their skill counts from the next save.
    const starter = club.club.state.lineup.find((id): id is string => id !== null)!
    await payload.update({ collection: 'cards', id: Number(starter), data: { stars: 3 }, overrideAccess: true })
    await act(frank, 'sync', {}, { at: T0 + 2 * HOUR })
    const after = await snapshotsOf(frank.user!.id)
    expect(after).toHaveLength(2)
    expect(JSON.stringify(after[1].players)).toMatch(/"skill":\{"id":"\w+","level":1\}/)
  })

  it('belong to their player alone', async () => {
    const [bob, carol] = await Promise.all([guest(), guest()])
    await found(bob, T0)
    await found(carol, T0)
    expect((await bob.get('/api/lineup-snapshots')).json.docs).toHaveLength(1)
    const theirs = (await carol.get('/api/lineup-snapshots')).json.docs
    expect(theirs.every((doc: { owner: { id?: number } | number }) => (typeof doc.owner === 'object' ? doc.owner.id : doc.owner) === carol.user!.id)).toBe(true)
    expect((await bob.post('/api/lineup-snapshots', { at: new Date(T0).toISOString(), formation: '2-2', players: [], names: [], bonus: 0, score: 99 })).status).toBeGreaterThanOrEqual(403)
  })

  it('are pruned by the daily cleanup after three weeks, keeping the one in force at the cutoff and every newer one', async () => {
    const [dave, erin] = await Promise.all([guest(), guest()])
    const now = Date.now()
    const make = (owner: number, daysAgo: number) => payload.create({ collection: 'lineup-snapshots', data: { owner, at: new Date(now - daysAgo * DAY).toISOString(), formation: '2-2', players: [], names: [], bonus: 0, score: 50 }, overrideAccess: true })
    for (const days of [40, 30, 1])
      await make(dave.user!.id, days)
    await make(erin.user!.id, 40)

    const response = await call('GET', '/api/cron/cleanup', { origin: null, headers: { authorization: 'Bearer test-cron-secret' } })
    expect(response.status).toBe(200)
    expect(response.json.removed.lineupSnapshots).toBeGreaterThanOrEqual(1)
    // 40 days ago is replaced by 30; 30 days ago was still on the pitch 21 days ago, so a kick-off then that nobody
    // has settled yet still finds it.
    expect((await snapshotsOf(dave.user!.id)).map(doc => Math.round((now - Date.parse(doc.at)) / DAY)).sort((a, b) => a - b)).toEqual([1, 30])
    // Erin has not changed her line-up in 40 days: her only snapshot is still the one in force.
    expect(await snapshotsOf(erin.user!.id)).toHaveLength(1)
  })
})
