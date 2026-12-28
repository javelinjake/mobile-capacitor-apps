import type { Room, RoomId } from '@ld/little-fixing-core'
import type { Tub } from '../art/small-things'
import type { Place, Sprite } from './types'
import { rooms, smallThing, smallThings, smallThingToday } from '@ld/little-fixing-core'
import { icon } from '../art/icons'
import { paintIce, paintTub } from '../art/small-things'
import { takeTurns } from './types'

/** The small things from January to March, on the day: what has blown about, what is out ready for a patch, and ice. Where they are is in `core/src/rules/small-things.json`. */

const TILE = 16
/** In March there is something else to cover than ice. */
const TUBS: Partial<Record<string, Tub>> = { 'line-shed': 'paint', 'line-beach': 'paint', 'line-garden': 'seeds', 'line-hill': 'polish' }

/** Those that are things of their own in the room. */
function lyingIn({ things }: Room): Sprite[] {
  return things.flatMap(({ id, at: [tile], use, when }): Sprite[] => {
    if (use.kind !== 'small' || !tile)
      return []
    const thing = smallThing(use.thing)!
    const [x, feet] = [tile.x * TILE, (tile.y + 1) * TILE]
    if (thing.kind === 'blown')
      return [{ name: id, sheet: `small-${thing.id}`, x: x + 1, feet: feet - 1, looks: { there: () => icon(thing.item) }, now: ({ save }) => when!(save) ? 'there' : null, at: moment => ({ x: takeTurns(moment, 6, 0.4) === use.spot ? 1 : 0, y: 0 }) }]
    return [{ name: id, x: x - 1, feet, looks: { there: () => paintTub(TUBS[thing.id] ?? 'grit') }, now: ({ save }) => when!(save) ? 'there' : null }]
  })
}

/** Ice on whatever has frozen, until it has not. */
function frozenIn({ things }: Room): Sprite[] {
  return smallThings.flatMap((thing): Sprite[] => {
    const frozen = thing.kind === 'warm' ? things.find(({ use }) => use.kind === 'part' && use.part === thing.part) : undefined
    const tile = frozen?.at[0]
    return tile ? [{ name: `ice-${thing.id}`, sheet: 'small-ice', x: tile.x * TILE + 1, feet: (tile.y + 1) * TILE + 1, looks: { ice: paintIce }, now: ({ save }) => smallThingToday(save)?.id === thing.id ? 'ice' : null, at: () => ({ x: 0, y: -7 }) }] : []
  })
}

/** The same places, with those in them. */
export function withSmallThingSprites(places: Record<RoomId, Place>): Record<RoomId, Place> {
  return Object.fromEntries(Object.entries(places).map(([id, place]) => {
    const own = [...lyingIn(rooms[id as RoomId]), ...frozenIn(rooms[id as RoomId])]
    return [id, own.length > 0 ? { ...place, sprites: [...place.sprites, ...own] } : place]
  })) as Record<RoomId, Place>
}
