import type { Save, Village, Who } from '../rules/types'
import type { Tile } from '../rules/walk'
import type { Neighbour } from './looking'
import type { Door, Room, RoomId } from './types'
import { isVillage, RAILCAR_HOME } from '../rules/villages'
import { waysFrom } from '../rules/walk'
import { beside, doorsOf, isFree, ownTiles, toTalkTo } from './looking'
import { whereIs, whoIsIn } from './people'
import { rooms } from './rooms'

/** Finding the way from anywhere to anything, for the footprints. */

/** Something to walk to: a thing by its name in a room, a way out of one by where it goes, or a person wherever they are. */
export type Goal = { room: RoomId, thing: string } | { room: RoomId, door: RoomId } | { who: Who }

/** `here` is the room you are in: somebody wanted in two places is in that one, if it is one of them. */
export function roomOf(village: Village, save: Save, goal: Goal, here?: RoomId): RoomId | null {
  return 'who' in goal ? whereIs(village, save, goal.who, here)?.room ?? null : goal.room
}

/** The first door on the way from one room to another, through doors that are open, or null when there is no way. */
export function doorTowards(save: Save, from: RoomId, to: RoomId): Door | null {
  const cameBy = new Map<RoomId, Door | null>([[from, null]])
  const queue = [from]
  for (const id of queue) {
    for (const door of doorsOf(rooms[id], save)) {
      const next = door.to.room
      if (cameBy.has(next) || door.shut?.(save))
        continue
      const first = cameBy.get(id) ?? door
      if (next === to)
        return first
      cameBy.set(next, first)
      queue.push(next)
    }
  }
  return null
}

/** Where you get on the railcar, from any room: the lane, in a village, and Arthur’s yard for everywhere at home. */
export function haltFor(room: RoomId): RoomId {
  const { area } = rooms[room]
  return isVillage(area) ? area : RAILCAR_HOME
}

/** What to walk to in this room to get to another: the door on the way, or the railcar when the other is down the line. */
export function towards(save: Save, from: RoomId, to: RoomId): readonly Tile[] {
  const halt = haltFor(from)
  if (halt === haltFor(to))
    return doorTowards(save, from, to)?.at ?? []
  return from === halt ? rooms[from].things.find(({ use }) => use.kind === 'railcar')!.at : doorTowards(save, from, halt)?.at ?? []
}

/** The tiles to walk in this room, starting with the next one, to get to a goal or to the way there. */
export function trail(village: Village, save: Save, here: { room: RoomId, at: Tile }, goal: Goal, people: readonly Neighbour[] = whoIsIn(village, save, here.room)): Tile[] {
  const room: Room = rooms[here.room]
  const there = roomOf(village, save, goal, here.room)
  if (!there)
    return []
  const ways = waysFrom(room, tile => isFree(room, save, tile, people), here.at)
  const at = there === here.room ? goalTiles(room, save, goal, people) : towards(save, here.room, there)
  return ('who' in goal && there === here.room ? toTalkTo(room, ways, at) : beside(ways, at))?.path ?? []
}

function goalTiles(room: Room, save: Save, goal: Goal, people: readonly Neighbour[]): Tile[] {
  if ('who' in goal)
    return people.filter(({ who }) => who === goal.who).map(({ at }) => at)
  if ('door' in goal)
    return doorsOf(room, save).find(({ to }) => to.room === goal.door)?.at ?? []
  const thing = room.things.find(({ id }) => id === goal.thing)
  return thing ? ownTiles(room, save, thing) : []
}
