import type { Track, TrackId } from '@ld/one-lap-core'
import type { Payload } from 'payload'
import { isDeepStrictEqual } from 'node:util'
import { levelById, problemsWith, raceDay } from '@ld/one-lap-core'
import { flat } from './pairs'
import { server } from './shared'
import { keptQuick, trackFrom } from './tracks'

export interface Imported { added: number, changed: number, same: number }

/** A day's track is raced from the moment its day comes. A level is open from the start, so it is raced once somebody has. */
async function isRaced(payload: Payload, id: TrackId, now: number): Promise<boolean> {
  if (!levelById(id))
    return id <= raceDay(now)
  return (await payload.count({ collection: 'laps', where: { track: { equals: id } }, overrideAccess: true })).totalDocs > 0
}

/**
 * Loads tracks into the database: one for each day, and the levels. Safe to run again. It checks each one after the
 * database has had it, because that is the one people will drive, and it never changes a track that has been raced: every
 * lap, star and ghost on it would stop matching.
 */
export async function importTracks(payload: Payload, tracks: readonly Track[], now: number): Promise<Imported> {
  const done: Imported = { added: 0, changed: 0, same: 0 }
  for (const { id, name, points, quick } of tracks) {
    const found = await payload.find({ collection: 'tracks', where: { key: { equals: id } }, limit: 1, ...server })
    const held = found.docs[0]
    const data = { key: id, name, points: flat(points), quick: keptQuick(quick) }
    if (held && isDeepStrictEqual({ name: held.name, points: held.points, quick: held.quick }, { name, points: data.points, quick: data.quick })) {
      done.same++
      continue
    }
    if (held && await isRaced(payload, id, now))
      throw new Error(`${held.name} (${id}) has already been raced. It cannot change.`)
    const saved = held
      ? await payload.update({ collection: 'tracks', id: held.id, data, ...server })
      : await payload.create({ collection: 'tracks', data, ...server })
    const problems = problemsWith(trackFrom(saved))
    if (problems.length > 0)
      throw new Error(`${name} (${id}): ${problems.join(' ')}`)
    done[held ? 'changed' : 'added']++
  }
  return done
}
