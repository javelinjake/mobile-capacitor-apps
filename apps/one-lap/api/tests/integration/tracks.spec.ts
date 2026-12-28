import type { Payload } from 'payload'
import { allTracks } from '@ld/one-lap-content'
import { problemsWith } from '@ld/one-lap-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { importTracks } from '../../cms/race/import-tracks'
import { trackFrom } from '../../cms/race/tracks'
import { boot, guest } from './harness'
import { sendLap, trackFor } from './race-helpers'

const BEFORE = Date.parse('2026-11-01T12:00:00Z')
const CHRISTMAS_EVE = Date.parse('2026-12-24T12:00:00Z')

let payload: Payload

beforeAll(async () => {
  payload = await boot()
})

describe('loading the tracks', () => {
  it('puts in every day and every level, checked as the database gives it back, and a second run changes nothing', async () => {
    expect(await importTracks(payload, allTracks(), BEFORE)).toEqual({ added: 140, changed: 0, same: 0 })
    expect(await importTracks(payload, allTracks(), CHRISTMAS_EVE)).toEqual({ added: 0, changed: 0, same: 140 })

    const { docs } = await payload.find({ collection: 'tracks', limit: 200, overrideAccess: true })
    const held = new Map(docs.map(doc => [doc.key, trackFrom(doc)]))
    expect(allTracks().map(({ id }) => held.get(id))).toEqual(allTracks().map(({ id, name, points, quick }) => ({ id, name, points, quick })))
    // The importer has checked all of them. Once more here, on a few, so this does not rest on it.
    for (const track of [...held.values()].filter((_, i) => i % 18 === 0))
      expect(problemsWith(track), track.name).toEqual([])
  })

  it('changes a track that is still to come, and never one already raced', async () => {
    const [today, tomorrow] = [trackFor('2026-12-24'), trackFor('2026-12-25')]
    expect(await importTracks(payload, [{ ...tomorrow, name: 'Boxing Day Bends' }], CHRISTMAS_EVE)).toEqual({ added: 0, changed: 1, same: 0 })
    // An administrator fixing a spelling leaves the road, and the lap its stars come from, as they were.
    const { id } = (await payload.find({ collection: 'tracks', where: { key: { equals: tomorrow.id } }, overrideAccess: true })).docs[0]!
    const { points, quick } = trackFrom(await payload.update({ collection: 'tracks', id, data: { name: 'Boxing Day' }, overrideAccess: true }))
    expect({ points, quick }).toEqual({ points: tomorrow.points, quick: tomorrow.quick })
    await expect(importTracks(payload, [{ ...today, name: 'Something Else' }], CHRISTMAS_EVE)).rejects.toThrow('has already been raced')
  })

  it('changes a level until somebody has driven it, and never after', async () => {
    const level = trackFor('village-1')
    expect(await importTracks(payload, [{ ...level, name: 'Vicarage Lane' }], CHRISTMAS_EVE)).toEqual({ added: 0, changed: 1, same: 0 })
    expect((await sendLap(await guest(), 'ordinary', { track: level.id })).status).toBe(200)
    await expect(importTracks(payload, [level], CHRISTMAS_EVE)).rejects.toThrow('has already been raced')
  })

  it('refuses one that cannot be driven, and one whose stars are for another road', async () => {
    const [track, other] = allTracks() as [ReturnType<typeof trackFor>, ReturnType<typeof trackFor>]
    await expect(importTracks(payload, [{ ...track, id: '2027-03-05', name: 'Straight Line', points: track.points.map(([x]) => [x, 100]) }], BEFORE)).rejects.toThrow('Straight Line')
    await expect(importTracks(payload, [{ ...track, id: '2027-03-06', name: 'Borrowed', quick: other.quick }], BEFORE)).rejects.toThrow('quick lap')
  })
})
