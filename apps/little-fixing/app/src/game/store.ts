import type { RoomId, Standing, Village } from '@ld/little-fixing-core'
import type { SnapshotDecode, SnapshotStorage } from '@ld/offline'
import type { Kept } from './kept'
import { decodeSave, isFollowed, isFree, newSave, rooms } from '@ld/little-fixing-core'
import { createSnapshotStore } from '@ld/offline'

/** Your bed, on the first morning. */
const START = { room: 'bedroom', entrance: 'start' } as const

/** A new game. `seed` settles every surprise in it. */
export function newGame(seed: number): Kept {
  return { save: newSave(seed), here: { room: START.room, ...rooms[START.room].entrances[START.entrance]! }, following: null, played: 0 }
}

/**
 * Your village on this phone: two copies in turn with a checksum, so one cut short leaves the last good one. A village
 * from a newer version of the game is never written over.
 */
export function createGameStore(village: Village, storage: SnapshotStorage) {
  return createSnapshotStore<Kept>({ storage, key: 'village', decode: raw => readKept(village, raw) })
}

/** What was written down, by today's rules. */
export function readKept(village: Village, raw: unknown): SnapshotDecode<Kept> {
  const found = (raw ?? {}) as Partial<Record<keyof Kept, unknown>>
  const read = decodeSave(village, found.save)
  if (!read.ok)
    return read
  const { value: save } = read
  return {
    ok: true,
    value: {
      save,
      here: whereYouWere(save, found.here),
      following: typeof found.following === 'string' && isFollowed(village, save, found.following) ? found.following : null,
      played: typeof found.played === 'number' && found.played >= 0 ? found.played : 0,
    },
  }
}

/** Where you stopped, or beside your bed if the map has changed since and there is something there now. */
function whereYouWere(save: Kept['save'], found: unknown): Kept['here'] {
  const { room, at, facing } = (found ?? {}) as Partial<{ room: RoomId } & Standing>
  const place = room && Object.hasOwn(rooms, room) ? rooms[room] : null
  // On the tram, or the railcar, there is nothing to get off on to.
  const isSpot = place && place.id !== 'tram' && place.id !== 'railcar' && at && Number.isInteger(at.x) && Number.isInteger(at.y) && isFree(place, save, at, [])
  if (isSpot && facing && ['up', 'down', 'left', 'right'].includes(facing))
    return { room: place.id, at: { x: at.x, y: at.y }, facing }
  return { room: START.room, ...rooms[START.room].entrances[START.entrance]! }
}
