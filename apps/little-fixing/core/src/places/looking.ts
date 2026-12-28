import type { Save, Who } from '../rules/types'
import type { Direction, Tile, Ways } from '../rules/walk'
import type { Door, Room, Thing } from './types'
import { isForJob } from '../rules/jobs'
import { ahead, facing, waysFrom } from '../rules/walk'
import { printerAt } from './stands'

/** What is on a tile, and where a tap takes you. */

const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' } as const

export const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y
const has = (tiles: readonly Tile[] | undefined, tile: Tile) => tiles?.some(at => same(at, tile)) ?? false

/** Somebody standing in the room with you. */
export interface Neighbour {
  who: Who
  at: Tile
}

/** Something you can press A on. A door only counts while it is shut: an open one you just walk through. */
export type Target = { thing: Thing } | { who: Who } | { door: Door }

/** Whether a gate in the way has been mended. It is still there to look at. */
function isCleared(save: Save, thing: Thing): boolean {
  return thing.clearedBy !== undefined && save.fitted[thing.clearedBy] !== undefined
}

/** A printer stands there once you have that many, and some things come and go with the story. */
export function isThere(save: Save, thing: Thing): boolean {
  if (thing.when && !thing.when(save))
    return false
  return thing.use.kind !== 'printer' || printerAt(save, thing.use.slot) !== undefined
}

/** The ways out there are today. A path nobody has finished yet goes nowhere. */
export const doorsOf = (room: Room, save: Save): Door[] => room.doors.filter(({ when }) => !when || when(save))

export function doorOn(room: Room, save: Save, tile: Tile): Door | null {
  return room.doors.find(door => has(door.at, tile) && (!door.when || door.when(save))) ?? null
}

/** What to call a door: the shop is only "Your shop" once you have bought it. */
export function doorName(save: Save, { name, forSale, shut }: Door): string {
  const why = shut?.(save)
  return forSale && why && 'buys' in why ? forSale : name
}

/** Where two share a tile, A gets you the one that comes first in the room. */
const thingOn = (room: Room, save: Save, tile: Tile) => room.things.find(candidate => has(candidate.at, tile) && isThere(save, candidate))

/** The tiles where A gets you this one. The awning is over all of your table, but most of the table is your stall. */
export function ownTiles(room: Room, save: Save, thing: Thing): Tile[] {
  return thing.at.filter(tile => (thingOn(room, save, tile) ?? thing) === thing)
}

export function targetOn(room: Room, save: Save, tile: Tile, people: readonly Neighbour[]): Target | null {
  const person = people.find(({ at }) => same(at, tile))
  if (person)
    return { who: person.who }
  const thing = thingOn(room, save, tile)
  if (thing)
    return { thing }
  const door = doorOn(room, save, tile)
  return door?.shut?.(save) ? { door } : null
}

/** A counter is two tiles deep at the most. Along one is not over it. */
const DEEP = 2

/** The tile on the other side of a counter that is right in front of this one, if there is one that way. */
function over(room: Room, at: Tile, direction: Direction): Tile | null {
  let tile = ahead(at, direction)
  let deep = 0
  while (deep <= DEEP && has(room.counters, tile)) {
    tile = ahead(tile, direction)
    deep++
  }
  return deep > 0 && deep <= DEEP ? tile : null
}

/** Whoever is straight across the counter from you. */
export function acrossFrom(room: Room, at: Tile, direction: Direction, people: readonly Neighbour[]): Who | null {
  const there = over(room, at, direction)
  return there && (people.find(person => same(person.at, there))?.who ?? null)
}

/** Only there to be looked at, so it gives way to somebody standing behind it. What you came to mend does not, nor does a shop. */
function isOnlyToLookAt(save: Save, { use }: Thing): boolean {
  return use.kind === 'look' || (use.kind === 'part' && save.fitted[use.part] !== undefined && !save.carrying.some(isForJob(use.part)))
}

/**
 * What A is for, standing here and facing this way. It is whatever is on the next tile, or somebody straight across the
 * counter from you. `meant` is whoever you tapped, and then it is them, whatever is on the counter between you.
 */
export function targetFrom(room: Room, save: Save, at: Tile, direction: Direction, people: readonly Neighbour[], meant: Who | null = null): Target | null {
  const next = targetOn(room, save, ahead(at, direction), people)
  const who = acrossFrom(room, at, direction, people)
  if (!who || (next && 'who' in next))
    return next
  return who === meant || !next || ('thing' in next && isOnlyToLookAt(save, next.thing)) ? { who } : next
}

const WALL = '#'
const UNDERFOOT = { ',': 'grass', '=': 'planks', ':': 'path', ';': 'indoors', '~': 'sand' } as const
export type Underfoot = typeof UNDERFOOT[keyof typeof UNDERFOOT]

/** What your shoes sound like on a tile. A plain `.` is a floor indoors and a path outside. */
export function underfoot(room: Room, { x, y }: Tile): Underfoot {
  return UNDERFOOT[room.map[y]?.[x] as keyof typeof UNDERFOOT] ?? (room.outside ? 'path' : 'indoors')
}

/** Whether a tile can be stood on. A person, a thing and a shut gate cannot. */
export function isFree(room: Room, save: Save, tile: Tile, people: readonly Neighbour[]): boolean {
  if ((room.map[tile.y]?.[tile.x] ?? WALL) === WALL)
    return false
  const target = targetOn(room, save, tile, people)
  return !target || ('thing' in target && isCleared(save, target.thing))
}

/**
 * Where to stand instead, once something has appeared on the tile you are on: the nearest one with a way out of the room.
 * Null when there is nothing wrong with where you are.
 */
export function stepAside(room: Room, save: Save, at: Tile, people: readonly Neighbour[]): Tile | null {
  if (isFree(room, save, at, []))
    return null
  const free = (tile: Tile) => isFree(room, save, tile, people)
  const away = ({ x, y }: Tile) => Math.abs(x - at.x) + Math.abs(y - at.y)
  const clear = Object.values(room.entrances).filter(({ at: way }) => free(way)).flatMap(({ at: way }) => waysFrom(room, free, way).tiles)
  return clear.sort((a, b) => away(a) - away(b))[0] ?? null
}

export interface Walk {
  path: Tile[]
  /** Turn this way at the end. */
  turn: Direction | null
  /** Then press A, or step through the door you are facing. */
  then: 'press' | 'step' | null
}

const tappedDoor = (room: Room, save: Save, tapped: Tile) => doorsOf(room, save).find(door => has(door.at, tapped) || has(door.tap, tapped))

/**
 * Where a tap takes you. A thing, a person or a shut door: the nearest tile beside it, turned to face it, and A is
 * pressed for you. An open door: through it. Bare ground: there. Somewhere you cannot stand: as near as you can get.
 */
export function walkTo(room: Room, save: Save, from: Tile, tapped: Tile, people: readonly Neighbour[]): Walk {
  const ways = waysFrom(room, tile => isFree(room, save, tile, people), from)
  const target = tappedTarget(room, save, tapped, people)
  if (target) {
    const at = tilesOf(room, save, target, people)
    const walk = 'who' in target ? toTalkTo(room, ways, at) : beside(ways, at)
    return walk ? { ...walk, then: 'press' } : nearestTo(ways, tapped)
  }
  const door = tappedDoor(room, save, tapped)
  if (door) {
    const walk = beside(ways, door.at)
    return walk ? { ...walk, then: 'step' } : nearestTo(ways, tapped)
  }
  return nearestTo(ways, tapped)
}

function tilesOf(room: Room, save: Save, target: Target, people: readonly Neighbour[]): readonly Tile[] {
  if ('who' in target)
    return people.filter(({ who }) => who === target.who).map(({ at }) => at)
  return 'thing' in target ? ownTiles(room, save, target.thing) : target.door.at
}

/** A person is a tile and a half tall, so their head is on the tile above. A mended gate is only the way through. */
function tappedTarget(room: Room, save: Save, tapped: Tile, people: readonly Neighbour[]): Target | null {
  const on = targetOn(room, save, tapped, people)
  if (on && 'who' in on)
    return on
  const under = people.find(({ at }) => same(tapped, ahead(at, 'up')))
  if (under)
    return { who: under.who }
  const thing = on && 'thing' in on ? on.thing : room.things.find(candidate => has(candidate.tap, tapped) && isThere(save, candidate))
  const door = tappedDoor(room, save, tapped)
  if (thing) {
    if (!isCleared(save, thing))
      return { thing }
    // One that wants doing again is worth walking up to. When it is over a way through, only somebody who has the new one means it.
    const part = thing.use.kind === 'part' && save.asked.includes(thing.use.part) ? thing.use.part : null
    return part && (!door || save.carrying.some(isForJob(part))) ? { thing } : null
  }
  return door?.shut?.(save) ? { door } : null
}

/** Nobody there, nothing to use and no door: a tap on it could only mean "stand here". */
export function isOpenGround(room: Room, save: Save, tapped: Tile, people: readonly Neighbour[]): boolean {
  return !tappedTarget(room, save, tapped, people) && !tappedDoor(room, save, tapped)
}

/** The shortest walk to a tile beside any of these, turned to face it. */
export function beside(ways: Ways, at: readonly Tile[]): Omit<Walk, 'then'> | null {
  let best: Omit<Walk, 'then'> | null = null
  for (const tile of at) {
    for (const direction of ['up', 'down', 'left', 'right'] as const) {
      const stand = ahead(tile, direction)
      const path = ways.to(stand)
      if (path && (!best || path.length < best.path.length))
        best = { path, turn: facing(stand, tile) }
    }
  }
  return best
}

/** The shortest walk to somebody: right beside them, or to the front of the counter they are behind. */
export function toTalkTo(room: Room, ways: Ways, at: readonly Tile[]): Omit<Walk, 'then'> | null {
  let best = beside(ways, at)
  for (const tile of at) {
    for (const direction of ['up', 'down', 'left', 'right'] as const) {
      const front = over(room, tile, direction)
      const path = front && ways.to(front)
      if (path && (!best || path.length < best.path.length))
        best = { path, turn: OPPOSITE[direction] }
    }
  }
  return best
}

/** The way to a tile, or to the reachable one nearest to it. Already as near as you can get: turn to look. */
function nearestTo(ways: Ways, to: Tile): Walk {
  const away = (tile: Tile) => Math.abs(tile.x - to.x) + Math.abs(tile.y - to.y)
  const from = ways.tiles[0]!
  const nearest = ways.tiles.reduce((best, tile) => away(tile) < away(best) ? tile : best, from)
  if (same(nearest, from))
    return { path: [], turn: facing(from, to), then: null }
  return { path: ways.to(nearest)!, turn: null, then: null }
}
