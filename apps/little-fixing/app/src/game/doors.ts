import type { Door, RoomId, Standing, Tile } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Fade } from './fade'
import type { Now } from './now'
import type { Tram } from './ride'
import type { Walker } from './walker'
import { doorOn, rooms, whoCarries } from '@ld/little-fixing-core'
import { SITTING_DARK } from './speeds'

interface Around {
  now: Now
  walker: Walker
  cast: Cast
  fade: Fade
  tram: Tram
  look: () => void
  playDue: () => boolean
}

/** Coming and going between rooms: through a door, on and off the tram, and back in bed. The screen goes dark while you do. */
export function createDoors({ now, walker, cast, fade, tram, look, playDue }: Around) {
  function fadeThrough(halfway: () => void) {
    walker.stopFollowing()
    fade.through(halfway, now.isSitting ? SITTING_DARK : 0)
    now.isSitting = false
  }

  let cameFrom: RoomId | null = null

  function goTo(to: RoomId, place: Standing, isOnFoot = false) {
    cameFrom = now.room.id
    now.room = rooms[to]
    walker.put(place)
    // Not one meant for something in the last room.
    now.wantsPress = false
    cast.enter(to, now.save, place.at, now.room.area === 'lighthouse' ? whoCarries(now.save) : [], tram.riders, isOnFoot)
    look()
    playDue()
  }

  function enter({ room, entrance }: Door['to'], isOnFoot = false) {
    goTo(room, rooms[room].entrances[entrance]!, isOnFoot)
  }

  return {
    fadeThrough,
    goTo: (to: RoomId, place: Standing) => goTo(to, place),
    enter: (to: Door['to']) => enter(to),

    isWayBack: (tile: Tile): boolean => cameFrom !== null && doorOn(now.room, now.save, tile)?.to.room === cameFrom,

    /** You have walked into this tile. True when it was a door, and you are on your way through it. */
    goThrough(tile: Tile): boolean {
      const door = doorOn(now.room, now.save, tile)
      if (!door || door.shut?.(now.save))
        return false
      fadeThrough(() => enter(door.to, true))
      return true
    },
  }
}

export type Doors = ReturnType<typeof createDoors>
