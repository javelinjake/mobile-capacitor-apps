import type { Payload } from 'payload'
import { allTracks } from '@ld/one-lap-content'
import { problemsWith } from '@ld/one-lap-core'
import { beforeAll, describe, expect, it } from 'vitest'
import { importTracks } from '../../cms/race/import-tracks'
import { pairs } from '../../cms/race/pairs'
import { boot } from './harness'

const BEFORE = Date.parse('2026-11-01T12:00:00Z')

let payload: Payload

beforeAll(async () => {
  payload = await boot()
})

describe('loading a season', () => {
  it('puts in every track, checked as the database gives it back, and a second run changes nothing', async () => {
    expect(await importTracks(payload, allTracks(), BEFORE)).toEqual({ added: 90, changed: 0, same: 0 })
    expect(await importTracks(payload, allTracks(), Date.parse('2026-12-24T12:00:00Z'))).toEqual({ added: 0, changed: 0, same: 90 })

    const { docs } = await payload.find({ collection: 'tracks', limit: 100, sort: 'day', overrideAccess: true })
    expect(docs.map(doc => ({ day: doc.day, name: doc.name, points: pairs(doc.points) }))).toEqual(allTracks().map(({ day, name, points }) => ({ day, name, points })))
    // The importer has checked all of them. Once more here, on a few, so this does not rest on it.
    for (const doc of docs.filter((_, i) => i % 18 === 0))
      expect(problemsWith(doc.day, pairs(doc.points)), doc.name).toEqual([])
  })

  it('changes a track that is still to come, and never one already raced', async () => {
    const now = Date.parse('2026-12-24T12:00:00Z')
    const [today, tomorrow] = ['2026-12-24', '2026-12-25'].map(day => allTracks().find(track => track.day === day)!) as [ReturnType<typeof allTracks>[number], ReturnType<typeof allTracks>[number]]
    expect(await importTracks(payload, [{ ...tomorrow, name: 'Boxing Day Bends' }], now)).toEqual({ added: 0, changed: 1, same: 0 })
    // An administrator fixing a spelling leaves the road as it was.
    const { id } = (await payload.find({ collection: 'tracks', where: { day: { equals: tomorrow.day } }, overrideAccess: true })).docs[0]!
    expect(pairs((await payload.update({ collection: 'tracks', id, data: { name: 'Boxing Day' }, overrideAccess: true })).points)).toEqual(tomorrow.points)
    await expect(importTracks(payload, [{ ...today, name: 'Something Else' }], now)).rejects.toThrow('has already been raced')
  })

  it('refuses one that cannot be driven', async () => {
    const [track] = allTracks()
    await expect(importTracks(payload, [{ day: '2027-03-05', name: 'Straight Line', points: track!.points.map(([x]) => [x, 100]) }], BEFORE)).rejects.toThrow('Straight Line')
  })
})
