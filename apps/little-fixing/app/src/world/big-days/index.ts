import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from '../places/types'
import type { Dressing } from './on-the-day'
import { fete } from './fete'
import { longTable } from './long-table'
import { marrowShow } from './marrow-show'
import { mendingMorning } from './mending-morning'
import { regatta } from './regatta'

/** What each big day puts out, by its id. One file a day, made with `onTheDay` and the kit in `art/kit/big-days.ts`. */
export const DRESSINGS: Record<string, Dressing> = {
  // May
  'mending-morning': mendingMorning,
  // June
  'long-table': longTable,
  // July
  'fete': fete,
  // August
  'regatta': regatta,
  // September
  'marrow-show': marrowShow,
  // October
  // November
  // December
  // January
  // February
  // March
  // April
}

/** The same places, with what the big days put out in them. */
export function withBigDaySprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  return Object.fromEntries(Object.entries(places).map(([id, place]) => {
    const own = Object.values(DRESSINGS).flatMap(dressing => dressing[id as RoomId] ?? [])
    return [id, own.length > 0 ? { ...place, sprites: [...place.sprites, ...own] } : place]
  })) as Record<RoomId, Place>
}
