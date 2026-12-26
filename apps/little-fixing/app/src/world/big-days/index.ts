import type { RoomId } from '@ld/little-fixing-core'
import type { Place } from '../places/types'
import type { Dressing } from './on-the-day'
import { clocksForward } from './clocks-forward'
import { eggHunt } from './egg-hunt'
import { longTable } from './long-table'
import { mendingMorning } from './mending-morning'
import { pancakeRace } from './pancake-race'
import { wakingTheTrees } from './waking-the-trees'

/** What each big day puts out, by its id. One file a day, made with `onTheDay` and the kit in `art/kit/big-days.ts`. */
export const DRESSINGS: Record<string, Dressing> = {
  // May
  'mending-morning': mendingMorning,
  // June
  'long-table': longTable,
  // July
  // August
  // September
  // October
  // November
  // December
  // January
  'waking-the-trees': wakingTheTrees,
  // February
  'pancake-race': pancakeRace,
  // March
  'clocks-forward': clocksForward,
  // April
  'egg-hunt': eggHunt,
}

/** The same places, with what the big days put out in them. */
export function withBigDaySprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  return Object.fromEntries(Object.entries(places).map(([id, place]) => {
    const own = Object.values(DRESSINGS).flatMap(dressing => dressing[id as RoomId] ?? [])
    return [id, own.length > 0 ? { ...place, sprites: [...place.sprites, ...own] } : place]
  })) as Record<RoomId, Place>
}
