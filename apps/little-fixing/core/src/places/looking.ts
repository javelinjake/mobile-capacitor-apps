import type { Save } from '../rules/types'
import type { Direction, Tile } from '../rules/walk'
import type { Door, Room, RoomId, ThingId } from './types'
import { ahead, facing, findPath } from '../rules/walk'

const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y

/** The gate is a way through once the high street is open. */
export function gateIsOpen(save: Save): boolean {
  return save.open.includes('street')
}

/**
 * Bex is in your room, until you are carrying the handle: then she comes out to watch. Once the gate is mended she is
 * downstairs, putting the kettle on. Asked only as you walk into a place, so nobody vanishes in front of you.
 */
export function whereIsBex(save: Save): RoomId {
  if (save.carrying.some(print => print.part === 'gate-handle'))
    return 'garden'
  return gateIsOpen(save) ? 'kitchen' : 'room'
}

/** What is on a tile, or null. */
export function thingOn(room: Room, tile: Tile, bexIsHere: boolean): ThingId | null {
  if (bexIsHere && same(tile, room.bex))
    return 'bex'
  return room.things.find(thing => thing.at.some(at => same(at, tile)))?.id ?? null
}

export function doorOn(room: Room, tile: Tile): Door | null {
  return room.doors.find(door => same(door.at, tile)) ?? null
}

/** Whether a tile can be walked on. A shut gate and a person cannot. */
export function isFree(room: Room, save: Save, tile: Tile, bexIsHere: boolean): boolean {
  if (room.blocked[tile.y]?.[tile.x] !== '.')
    return false
  if (thingOn(room, tile, bexIsHere) === 'bex')
    return false
  return thingOn(room, tile, false) !== 'gate' || gateIsOpen(save)
}

export interface Walk {
  path: Tile[]
  /** Turn this way at the end. */
  turn: Direction | null
  /** Then press A, or step through the door you are facing. */
  then: 'press' | 'step' | null
}

/**
 * Where a tap takes you. A thing or a person: the nearest tile beside it, turned to face it, and A is pressed for you.
 * A door: through it. Bare ground: there. Somewhere you cannot stand: as near as you can get.
 */
export function walkTo(room: Room, save: Save, from: Tile, tapped: Tile, bexIsHere: boolean): Walk {
  const free = (tile: Tile) => isFree(room, save, tile, bexIsHere)
  const door = room.doors.find(candidate => same(candidate.at, tapped) || candidate.tap?.some(at => same(at, tapped)))
  if (door) {
    const walk = nearestBeside(room, free, from, [door.at])
    return walk ? { ...walk, then: 'step' } : nearestTo(room, free, from, door.at)
  }

  const id = thingOn(room, tapped, bexIsHere) ?? (tapsBex(room, tapped, bexIsHere) ? 'bex' : tallThingOn(room, tapped))
  // An open gate is just the way through, until its handle cracks and Bex wants a new one.
  if (id && !(id === 'gate' && gateIsOpen(save) && !save.asked.includes('gate-handle'))) {
    const at = id === 'bex' ? [room.bex] : room.things.filter(thing => thing.id === id).flatMap(thing => thing.at)
    const walk = nearestBeside(room, free, from, at)
    if (walk)
      return { ...walk, then: 'press' }
  }
  return nearestTo(room, free, from, tapped)
}

/** A person is a tile and a half tall, so their head is on the tile above. */
function tapsBex(room: Room, tapped: Tile, bexIsHere: boolean): boolean {
  return bexIsHere && same(tapped, ahead(room.bex, 'up'))
}

function tallThingOn(room: Room, tapped: Tile): ThingId | null {
  return room.things.find(thing => thing.tap?.some(at => same(at, tapped)))?.id ?? null
}

/** The shortest walk to a tile beside any of these, turned to face it. */
function nearestBeside(room: Room, free: (tile: Tile) => boolean, from: Tile, at: Tile[]): Omit<Walk, 'then'> | null {
  let best: Omit<Walk, 'then'> | null = null
  for (const tile of at) {
    for (const direction of ['up', 'down', 'left', 'right'] as const) {
      const beside = ahead(tile, direction)
      const path = same(beside, from) ? [] : free(beside) ? findPath(room, free, from, beside) : null
      if (path && (!best || path.length < best.path.length))
        best = { path, turn: facing(beside, tile) }
    }
  }
  return best
}

/** The way to a tile, or to the reachable one nearest to it. */
function nearestTo(room: Room, free: (tile: Tile) => boolean, from: Tile, to: Tile): Walk {
  const away = (tile: Tile) => Math.abs(tile.x - to.x) + Math.abs(tile.y - to.y)
  const candidates: Tile[] = [from]
  for (let y = 0; y < room.height; y++) {
    for (let x = 0; x < room.width; x++)
      candidates.push({ x, y })
  }
  candidates.sort((a, b) => away(a) - away(b))
  for (const tile of candidates) {
    if (same(tile, from))
      return { path: [], turn: facing(from, to), then: null }
    const path = free(tile) ? findPath(room, free, from, tile) : null
    if (path)
      return { path, turn: null, then: null }
  }
  return { path: [], turn: null, then: null }
}
