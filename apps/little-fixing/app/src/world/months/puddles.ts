import type { Room, Tile } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { MonthThing } from './things'
import { rooms } from '@ld/little-fixing-core'
import { paintPuddle } from '../art/months/air'
import { scatter } from '../art/paint'
import { takeTurns } from '../places/types'

/** Where the rain lies once it has landed. The high street has always had its own. */

const MOST = 7
const TILE = 16
/** Tiles there have to be between one and the next. */
const APART = 5
/** The first row out from under the station’s glass. */
const OPEN_FROM: Partial<Record<Room['id'], number>> = { station: 8 }

const isOpen = ({ map }: Room, x: number, y: number) => (map[y]?.[x] ?? '#') !== '#'

/** The same dips every time it rains: open ground, two tiles across, and nowhere near one another. */
function dipsIn(room: Room): Tile[] {
  const level = room.map.flatMap((row, y) => [...row].map((_, x) => ({ x, y })))
    .filter(({ x, y }) => y >= (OPEN_FROM[room.id] ?? 0) && isOpen(room, x, y) && isOpen(room, x + 1, y))
    .sort((one, other) => scatter(one.x, one.y, 941) - scatter(other.x, other.y, 941))
  return level.reduce<Tile[]>((dips, tile) => dips.length < MOST && dips.every(({ x, y }) => Math.hypot(x - tile.x, y - tile.y) >= APART) ? [...dips, tile] : dips, [])
}

export function puddlesIn(id: Room['id'], { weather, where }: Pick<Dress, 'weather' | 'where'>): MonthThing[] {
  if (weather !== 'rain' || where === 'indoors' || id === 'street')
    return []
  return dipsIn(rooms[id]).map(({ x, y }, one): MonthThing => {
    const [wide, tall] = one % 2 === 0 ? [28, 10] : [22, 8]
    return {
      sheet: `puddle-${wide}`,
      looks: frame => paintPuddle(wide, tall, Number(frame)),
      now: ({ now, isCalm }) => String(takeTurns({ now: now + one * 0.31, isCalm }, 4, 0.22)),
      on: 'floor',
      layer: 'floor',
      x: x * TILE + 2,
      feet: y * TILE + 14,
    }
  })
}
