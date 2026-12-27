import type { Standing, Thing } from '../places/types'
import type { AreaId, PlaceId, Save, Village } from '../rules/types'
import type { Tile } from '../rules/walk'
import type { Spot, Tiles, Walk } from './walks'
import { beside, doorsOf, isFree } from '../places/looking'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { everyPart, find } from '../rules/items'
import { villages } from '../rules/villages'
import { waysFrom } from '../rules/walk'
import { scenes } from '../story/scenes'
import { remembered } from './walks'

/**
 * The same walks, measured on the maps as they are drawn, the way a tap finds its way. A walk to something that is on no
 * map is the rough one.
 */

type RoomId = keyof typeof rooms
interface Place {
  room: RoomId
  /** What you walk up to. */
  at: readonly Tile[]
}

const WORK_ROOM: Record<PlaceId, RoomId> = { 'box-room': 'bedroom', 'garage': 'garage', 'shop': 'shop', 'works-1': 'works', 'works-2': 'works', 'works-3': 'works' }
const ROOMS = Object.keys(rooms) as RoomId[]
const isWork = (spot: Spot): spot is PlaceId => spot in WORK_ROOM

function isSpot(spot: Spot, room: RoomId, { id, use }: Thing): boolean {
  switch (use.kind) {
    case 'bed': return spot === 'bed'
    case 'stall': return spot === (use.village ? `stall-${use.village}` : 'stall')
    case 'railcar': return spot === `halt-${room}`
    case 'shelf': return isWork(spot) && WORK_ROOM[spot] === room
    case 'counter': return spot === use.seller
    case 'delivery': return spot === 'step'
    case 'washed-up': return spot === 'beach'
    case 'sorting': return spot === 'tubs'
    case 'bench': return spot === `bench-${use.bench}`
    case 'tram-stop': return spot === `stop-${room}`
    case 'board':
    case 'workbench':
    case 'mat': return spot === use.kind
    case 'light': return spot === 'other-light'
    case 'kerb': return spot === id
    case 'part': return spot === `part-${use.part}`
    case 'big-day': return spot === `big-${use.day}`
    default: return false
  }
}

/** Where somebody is at noon, on the day everything before this part has been mended. Down the line comes after home. */
function askerOf(village: Village, end: Save, id: string): Place | null {
  const part = find(village, id)
  if (scenes.some(({ asks }) => asks === id))
    return null
  const before = Object.fromEntries(everyPart(village).filter(({ set, number }) => set === part.set ? number < part.number : part.set !== undefined && set === undefined).map(({ id: other }) => [other, end.fitted[other]!]))
  const save: Save = { ...end, minute: 12 * 60, fitted: before, seen: scenes.map(scene => scene.id) }
  const place = whereIs(village, save, part.who)
  return place && { room: place.room, at: [place.at] }
}

/** Where a spot is on the maps, or null when nobody has drawn it. */
export function placeOn(village: Village, end: Save, spot: Spot): Place | null {
  if (spot.startsWith('ask-')) {
    const id = spot.slice('ask-'.length)
    return askerOf(village, end, id) ?? placeOn(village, end, `part-${id}`)
  }
  for (const room of ROOMS) {
    const thing = rooms[room].things.find(candidate => isSpot(spot, room, candidate))
    if (thing)
      return { room, at: thing.at }
  }
  return null
}

/** `end` is a village with everything mended, so nothing that has a gate is in the way. */
export function mapWalks(village: Village, end: Save, rough: Walk): Walk {
  const places = new Map<Spot, Place | null>()
  const reaches = new Map<string, ReturnType<typeof waysFrom>>()

  function placeOf(spot: Spot): Place | null {
    if (!places.has(spot))
      places.set(spot, placeOn(village, end, spot))
    return places.get(spot)!
  }

  function waysAcross(room: RoomId, from: Tile) {
    const key = `${room} ${from.x} ${from.y}`
    const ways = reaches.get(key) ?? waysFrom(rooms[room], tile => isFree(rooms[room], end, tile, []), from)
    reaches.set(key, ways)
    return ways
  }

  /** The tile you stand on beside something, coming in by the first way in that reaches it. */
  function standBy({ room, at }: Place): Tile | null {
    for (const { at: way } of Object.values<Standing>(rooms[room].entrances)) {
      const path = beside(waysAcross(room, way), at)?.path
      if (path)
        return path.at(-1) ?? way
    }
    return null
  }

  /** Tiles from here to beside something in the same room, or null when there is no way. */
  function across(room: RoomId, from: Tile, at: readonly Tile[]): number | null {
    const path = beside(waysAcross(room, from), at)?.path
    return path ? path.length : null
  }

  function measure(from: Spot, to: Spot, open: readonly AreaId[]): Tiles {
    const save: Save = { ...end, open: [...open] }
    const goal = placeOf(to)
    const start = placeOf(from)
    const leaves = start && standBy(start)
    if (!goal || !leaves)
      return rough(from, to, open)
    const queue = [{ room: start.room, at: leaves, outside: 0, inside: 0 }]
    const been = new Set<string>()
    let best: Tiles | null = null
    while (queue.length > 0) {
      queue.sort((a, b) => a.outside + a.inside - b.outside - b.inside)
      const { room, at, outside, inside } = queue.shift()!
      const key = `${room} ${at.x} ${at.y}`
      if (best && best.outside + best.inside <= outside + inside)
        return best
      if (been.has(key))
        continue
      been.add(key)
      const further = (tiles: number): Tiles => rooms[room].outside ? { outside: outside + tiles, inside } : { outside, inside: inside + tiles }
      const arrives = room === goal.room ? across(room, at, goal.at) : null
      if (arrives !== null) {
        const total = further(arrives)
        if (!best || total.outside + total.inside < best.outside + best.inside)
          best = total
      }
      for (const door of doorsOf(rooms[room], save)) {
        const way = across(room, at, door.at)
        const next = rooms[door.to.room].entrances[door.to.entrance]
        if (way !== null && next && !door.shut?.(save))
          queue.push({ room: door.to.room, at: next.at, ...further(way + 1) })
      }
    }
    return best ?? rough(from, to, open)
  }

  return remembered(measure)
}

/** A village with everything mended and everywhere open, long after there is a railcar, to measure walks in. */
export function atTheEnd(village: Village, start: Save): Save {
  return {
    ...start,
    day: 100,
    place: 'works-3',
    rewards: villages.map(({ gives }) => gives.reward),
    open: village.areas.map(({ id }) => id),
    hasTicket: true,
    fitted: Object.fromEntries(everyPart(village).map(({ id, plastic, pieces = 1 }) => [id, { day: 1, plastic, pieces }])),
  }
}
