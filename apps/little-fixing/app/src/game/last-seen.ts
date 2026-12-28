import type { RoomId, Save, Tile, Who } from '@ld/little-fixing-core'
import { doorTowards, isFree, rooms, waysFrom } from '@ld/little-fixing-core'

/** Nobody takes longer than this to come after you, however far off you left them. You would only be stood there. */
const LONGEST = 5
/** About how far it is across a room you only walked through. */
const ACROSS = 8

export interface Coming {
  /** Seconds until they come in. */
  after: number
  /** The way they come in by. */
  door: Tile
}

/** The first way in from the room next door, which is the same door they went out of. */
function wayIn(from: RoomId, save: Save, to: RoomId) {
  const door = doorTowards(save, from, to)
  return door && { next: door.to.room, at: rooms[door.to.room].entrances[door.to.entrance]!.at }
}

/** Tiles from here to the door out of a room that they would take. */
function toTheDoor(id: RoomId, save: Save, at: Tile, next: RoomId): number {
  const door = rooms[id].entrances[`from-${next}`]?.at
  return (door && waysFrom(rooms[id], tile => isFree(rooms[id], save, tile, []), at).to(door)?.length) ?? ACROSS
}

/**
 * Where you last saw everybody, and how long ago. Nobody can be somewhere you have only just walked to when you left them
 * in the room before: they have to walk there too.
 */
export function createLastSeen(speed: number) {
  let sightings = new Map<Who, { room: RoomId, at: Tile, ago: number }>()

  return {
    /** You are leaving a room with these people in it. */
    saw(room: RoomId, people: readonly { who: Who, at: Tile }[]) {
      for (const { who, at } of people)
        sightings.set(who, { room, at, ago: 0 })
    },

    /** You came some other way than on foot: a night, a tram, or somebody who took you. Anybody could be anywhere by now. */
    forget() {
      sightings = new Map()
    },

    pass(seconds: number) {
      for (const sighting of sightings.values())
        sighting.ago += seconds
    },

    /** Where they still are, if you have been out of this room for less time than it takes to leave it. */
    stillIn(room: RoomId, who: Who): Tile | null {
      const last = sightings.get(who)
      return last?.room === room && last.ago * speed < ACROSS / 2 ? last.at : null
    },

    /** How long until somebody who should be in this room can have got to it. Null when they have had time already. */
    comingTo(to: RoomId, save: Save, who: Who): Coming | null {
      const last = sightings.get(who)
      if (!last || last.room === to)
        return null
      let tiles = 0
      let [here, at] = [last.room, last.at]
      while (here !== to) {
        const way = wayIn(here, save, to)
        // No way there on foot, so they came as you did, or not from there.
        if (!way)
          return null
        tiles += toTheDoor(here, save, at, way.next) + 1
        here = way.next
        at = way.at
      }
      const after = Math.min(LONGEST, tiles / speed) - last.ago
      return after > 0 ? { after, door: at } : null
    },
  }
}
