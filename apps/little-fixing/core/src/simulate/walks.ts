import type { AreaId, BenchId, PlaceId, Save, Seller, Village, VillageId } from '../rules/types'
import { bigDays } from '../rules/big-days'
import { find, isDone } from '../rules/items'
import { canGo } from '../rules/jobs'
import { TILES_A_SECOND } from '../rules/walk'
import distances from './distances.json'

/** How far it is from anywhere to anywhere, and how long that takes on foot, on the bike or by tram. */

/** Where the tram stops, once its lever is mended. */
export type Stop = 'street' | 'harbour' | 'pier' | 'station'
export const STOPS: Stop[] = ['street', 'harbour', 'pier', 'station']

/**
 * Somewhere to walk to by name. A `halt-` is where the railcar stops, a `kerb-` is where something is left out, a `big-` is
 * where a big day is, and `board` is the notice board. `part-` is the broken thing itself, and `ask-` is whoever wants it
 * mended.
 */
export type Spot = 'bed' | 'mat' | 'other-light' | 'workbench' | 'skip' | 'board' | `kerb-${string}` | 'step' | 'stall' | `stall-${VillageId | 'street'}` | 'beach' | 'tubs' | `halt-${AreaId}` | PlaceId | Seller | `bench-${BenchId}` | `stop-${Stop}` | `part-${string}` | `ask-${string}` | `big-${string}`

/** Tiles walked, out of doors and in. The bike stays outside. */
export interface Tiles {
  outside: number
  inside: number
}

/** The shortest way between two spots, through the places that are open. */
export type Walk = (from: Spot, to: Spot, open: readonly AreaId[]) => Tiles

const NOWHERE: Tiles = { outside: 0, inside: 0 }

/**
 * Never works the same walk out twice: a thousand games ask for the same few hundred over and over. Kept by which places
 * are open, and again by the save's own list of them, which is quicker to look up.
 */
export function remembered(measure: Walk): Walk {
  const byPlaces = new Map<string, Map<string, Tiles>>()
  const byList = new WeakMap<readonly AreaId[], Map<string, Tiles>>()
  function walksWith(open: readonly AreaId[]): Map<string, Tiles> {
    const places = open.toSorted().join(' ')
    const walks = byPlaces.get(places) ?? new Map<string, Tiles>()
    byPlaces.set(places, walks)
    byList.set(open, walks)
    return walks
  }
  return (from, to, open) => {
    if (from === to)
      return NOWHERE
    const walks = byList.get(open) ?? walksWith(open)
    const key = `${from} ${to}`
    const tiles = walks.get(key) ?? measure(from, to, open)
    walks.set(key, tiles)
    return tiles
  }
}

export const BIKE_TILES_A_SECOND = 9.2
export const TRAM_SECONDS = 9
/** Nobody gets to walk in a straight line: benches, boats and flower beds add this much. */
const WINDING = 1.2

type Point = [x: number, y: number]

interface Building {
  name: string
  door: Point
  /** Tiles from the door to whatever is in it. */
  inside: number
  holds: Spot[]
}

interface Ground {
  /** Width and height, from the spec. */
  size: Point
  /** Under a roof from end to end. */
  isInside?: boolean
  /** Where you leave for the next place. */
  ways: Partial<Record<AreaId, Point>>
  spots: Partial<Record<Spot, Point>>
  buildings: Building[]
}
const grounds = distances as unknown as Record<AreaId, Ground>
const AREAS = Object.keys(grounds) as AreaId[]
const buildingOf = (area: AreaId, spot: Spot) => grounds[area].buildings.find(({ holds }) => holds.includes(spot))

/** Whether the table has a spot in it at all. */
export const isSpot = (area: AreaId, spot: string) => grounds[area] !== undefined && (Object.hasOwn(grounds[area].spots, spot) || buildingOf(area, spot as Spot) !== undefined)

/** Which of the nine places a spot is in, or which village down the line. */
export function areaOf(village: Village, spot: Spot): AreaId {
  const area = AREAS.find(candidate => grounds[candidate].spots[spot] || buildingOf(candidate, spot))
  if (area)
    return area
  const bigDay = bigDays.find(({ id }) => spot === `big-${id}`)
  if (bigDay)
    return bigDay.area
  const part = find(village, spot.slice(spot.indexOf('-') + 1))
  return spot.startsWith('ask-') ? part.askAt ?? part.area : part.area
}

const apart = ([x1, y1]: Point, [x2, y2]: Point) => Math.abs(x1 - x2) + Math.abs(y1 - y2)
const middle = (area: AreaId): Point => [grounds[area].size[0] / 2, grounds[area].size[1] / 2]
/** Tiles from any one thing to any other in a place of this size, on average, before anything is in the way. */
const anyTwo = ([width, height]: Point) => (width + height) / 3
/** The same, going round whatever is there. */
export const anyTwoThings = (size: Point) => anyTwo(size) * WINDING
const leg = (area: AreaId, tiles: number): Tiles => grounds[area].isInside ? { outside: 0, inside: tiles } : { outside: tiles, inside: 0 }
const length = ({ outside, inside }: Tiles) => outside + inside

/** Tries every way round that does not go through the same place twice. There are only nine. */
function shortest(here: AreaId, at: Point, there: AreaId, goal: Point, open: readonly AreaId[], been: readonly AreaId[] = []): Tiles {
  if (here === there)
    return leg(here, apart(at, goal))
  let best: Tiles = { outside: Number.POSITIVE_INFINITY, inside: 0 }
  for (const [next, way] of Object.entries(grounds[here].ways) as [AreaId, Point][]) {
    if (been.includes(next) || !open.includes(next))
      continue
    const now = leg(here, apart(at, way) + 1)
    const then = shortest(next, grounds[next].ways[here]!, there, goal, open, [...been, here])
    if (length(now) + length(then) < length(best))
      best = { outside: now.outside + then.outside, inside: now.inside + then.inside }
  }
  return best
}

/**
 * Distances worked out from the size of each place in the spec, until the maps are drawn. Counters, printers and
 * workbenches have a tile of their own, and so does the door of anything in a building. Anybody and anything else could
 * be anywhere in its place, so it counts as the middle.
 */
export function roughWalks(village: Village): Walk {
  return remembered((from, to, open) => {
    const [here, there] = [areaOf(village, from), areaOf(village, to)]
    const [leaves, enters] = [buildingOf(here, from), buildingOf(there, to)]
    // Across one room.
    if (leaves && leaves === enters)
      return { outside: 0, inside: leaves.inside / 2 }
    const start = leaves?.door ?? grounds[here].spots[from]
    const goal = enters?.door ?? grounds[there].spots[to]
    const { outside, inside } = here === there && !(start && goal)
      ? leg(here, anyTwo(grounds[here].size))
      : shortest(here, start ?? middle(here), there, goal ?? middle(there), open)
    return { outside: outside * WINDING, inside: inside * WINDING + (leaves?.inside ?? 0) + (enters?.inside ?? 0) }
  })
}

/** Real seconds to get there, by whichever is quicker. The tram only once it runs, and only for somebody who takes it. */
export function secondsTo(village: Village, save: Save, walk: Walk, takesTram: boolean, from: Spot, to: Spot): number {
  const speed = save.gear.includes('bike') ? BIKE_TILES_A_SECOND : TILES_A_SECOND
  const seconds = (a: Spot, b: Spot) => {
    const { outside, inside } = walk(a, b, save.open)
    return outside / speed + inside / TILES_A_SECOND
  }
  let best = seconds(from, to)
  if (!takesTram || best <= TRAM_SECONDS || !save.hasTicket || !isDone(village, save, 'tram-lever'))
    return best
  const stops = STOPS.filter(stop => canGo(save, stop))
  for (const on of stops) {
    for (const off of stops) {
      if (on !== off)
        best = Math.min(best, seconds(from, `stop-${on}`) + TRAM_SECONDS + seconds(`stop-${off}`, to))
    }
  }
  return best
}
