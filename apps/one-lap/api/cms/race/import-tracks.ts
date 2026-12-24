import type { Track } from '@ld/one-lap-core'
import type { Payload } from 'payload'
import { problemsWith, raceDay } from '@ld/one-lap-core'
import { flat, pairs } from './pairs'
import { server } from './shared'

export interface Imported { added: number, changed: number, same: number }

/**
 * Loads tracks into the database: one for each day, by day. Safe to run again. It checks each one after the database
 * has had it, because that is the one people will drive, and it never changes a track whose day has come: every lap and
 * ghost on it would stop matching.
 */
export async function importTracks(payload: Payload, tracks: ReadonlyArray<Pick<Track, 'day' | 'name' | 'points'>>, now: number): Promise<Imported> {
  const done: Imported = { added: 0, changed: 0, same: 0 }
  for (const { day, name, points } of tracks) {
    const found = await payload.find({ collection: 'tracks', where: { day: { equals: day } }, limit: 1, ...server })
    const held = found.docs[0]
    if (held && held.name === name && String(held.points) === String(flat(points))) {
      done.same++
      continue
    }
    if (held && day <= raceDay(now))
      throw new Error(`${held.name} (${day}) has already been raced. It cannot change.`)
    const data = { day, name, points: flat(points) }
    const saved = held
      ? await payload.update({ collection: 'tracks', id: held.id, data, ...server })
      : await payload.create({ collection: 'tracks', data, ...server })
    const problems = problemsWith(day, pairs(saved.points))
    if (problems.length > 0)
      throw new Error(`${name} (${day}): ${problems.join(' ')}`)
    done[held ? 'changed' : 'added']++
  }
  return done
}
