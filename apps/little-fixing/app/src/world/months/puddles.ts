import type { Room, Tile } from '@ld/little-fixing-core'
import type { Dress } from '../art/kit/months'
import type { MonthThing } from './things'
import { rooms } from '@ld/little-fixing-core'
import { isUnderTheSky } from '../air/weather'
import { paintPuddle } from '../art/months/air'
import { scatter } from '../art/paint'
import { takeTurns } from '../places/types'
import { ice } from './things'

/** Where the rain lies once it has landed, and what is left of it to freeze in February. The high street has always had its own, and it goes straight through sand. */

const DRY: Room['id'][] = ['street', 'tideline', 'sandbank']
const MOST = 7
/** The rest have dried up. */
const FROZEN = 4
const TILE = 16
/** Tiles there have to be between one and the next. */
const APART = 5
/** The first tile of the boards on the pier. A puddle does not lie half on the stones and half on them. */
const BOARDS_FROM: Partial<Record<Room['id'], number>> = { pier: 7 }

/** The same dips every time it rains: open ground, two tiles across, and nowhere near one another. */
function dipsIn(room: Room): Tile[] {
  const level = room.map.flatMap((row, y) => [...row].map((_, x) => ({ x, y })))
    .filter(({ x, y }) => isUnderTheSky(room, x, y) && isUnderTheSky(room, x + 1, y) && x + 1 !== BOARDS_FROM[room.id])
    .sort((one, other) => scatter(one.x, one.y, 941) - scatter(other.x, other.y, 941))
  return level.reduce<Tile[]>((dips, tile) => dips.length < MOST && dips.every(({ x, y }) => Math.hypot(x - tile.x, y - tile.y) >= APART) ? [...dips, tile] : dips, [])
}

const sizeOf = (which: number) => which % 2 === 0 ? [28, 10] as const : [22, 8] as const

function wet({ x, y }: Tile, which: number): MonthThing {
  const [wide, tall] = sizeOf(which)
  return {
    sheet: `puddle-${wide}`,
    looks: frame => paintPuddle(wide, tall, Number(frame)),
    now: ({ now, isCalm }) => String(takeTurns({ now: now + which * 0.31, isCalm }, 4, 0.22)),
    on: 'floor',
    layer: 'floor',
    x: x * TILE + 2,
    feet: y * TILE + 14,
  }
}

function frozen({ x, y }: Tile, which: number): MonthThing {
  const [wide, tall] = sizeOf(which)
  return ice(x * TILE + 2, y * TILE + 14 - tall, wide, tall)
}

export function puddlesIn(id: Room['id'], { month, weather, where }: Pick<Dress, 'month' | 'weather' | 'where'>): MonthThing[] {
  if (where === 'indoors' || DRY.includes(id))
    return []
  if (weather === 'rain')
    return dipsIn(rooms[id]).map(wet)
  return month === 'February' ? dipsIn(rooms[id]).slice(0, FROZEN).map(frozen) : []
}
