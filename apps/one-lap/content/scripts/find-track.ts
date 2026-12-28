import type { Point, Track, TrackId } from '@ld/one-lap-core'
import { writeFileSync } from 'node:fs'
import { differenceBetween, feelOf, KINDS, makeTrack, problemsWith, quickLapsOf, roundPoints, TOO_ALIKE } from '@ld/one-lap-core'

/** Seeds tried for one track before it gives up. */
export const TRIES = 400

/** A track with everything but its name. */
export type Found = Omit<Track, 'name'> & { seed: number, points: Point[] }

/** The track a number makes, and what is wrong with it. Null for a number that makes none. */
export function trackFrom(seed: number, id: TrackId): { track: Found, problems: string[] } | null {
  const made = makeTrack(seed, KINDS[feelOf(id)])
  const points = made && roundPoints(made.points)
  const quick = points && quickLapsOf({ points })
  if (!quick)
    return null
  const track = { id, seed, points, quick }
  return { track, problems: problemsWith(track) }
}

/** The first number from `first` whose track passes, is not like any of `near` and is fine by `suits`. */
export function findTrack(id: TrackId, first: number, near: readonly Pick<Track, 'points'>[], suits: (track: Found) => boolean = () => true): Found {
  for (let seed = first; seed < first + TRIES; seed++) {
    const found = trackFrom(seed, id)
    if (found && found.problems.length === 0 && !near.some(other => differenceBetween(found.track.points, other.points) < TOO_ALIKE) && suits(found.track))
      return found.track
  }
  throw new Error(`No track for ${id} in ${TRIES} tries.`)
}

export const inContent = (path: string) => new URL(`../${path}`, import.meta.url)

/** One track to a line, so a change to one shows as one. */
export function saveTracks(file: string, tracks: readonly object[]) {
  writeFileSync(inContent(file), `[\n${tracks.map(track => JSON.stringify(track)).join(',\n')}\n]\n`)
}
