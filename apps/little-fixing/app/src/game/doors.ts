import type { Door, Line, RoomId, Standing, Tile } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { Fade } from './fade'
import type { Now } from './now'
import type { Stop, Tram } from './ride'
import type { Talk } from './talk'
import type { Walker } from './walker'
import { doorOn, rooms, whoCarries } from '@ld/little-fixing-core'
import { SITTING_DARK } from './speeds'

interface Around {
  now: Now
  walker: Walker
  cast: Cast
  fade: Fade
  tram: Tram
  talk: Talk
  say: (says: Line[]) => void
  look: () => void
  playDue: () => boolean
}

/** Coming and going between rooms: through a door, on the tram, and back in bed. The screen goes dark while you do. */
export function createDoors({ now, walker, cast, fade, tram, talk, say, look, playDue }: Around) {
  function fadeThrough(halfway: () => void) {
    walker.stopFollowing()
    fade.through(halfway, now.isSitting ? SITTING_DARK : 0)
    now.isSitting = false
  }

  function goTo(to: RoomId, place: Standing) {
    now.room = rooms[to]
    walker.put(place)
    // Not one meant for something in the last room.
    now.wantsPress = false
    cast.enter(to, now.save, place.at, now.room.area === 'lighthouse' ? whoCarries(now.save) : null, tram.riders)
    look()
    playDue()
  }

  function enter({ room, entrance }: Door['to']) {
    goTo(room, rooms[room].entrances[entrance]!)
  }

  return {
    fadeThrough,
    goTo,

    /** You have walked into this tile. True when it was a door, and you are on your way through it. */
    goThrough(tile: Tile): boolean {
      const door = doorOn(now.room, tile)
      if (!door || door.shut?.(now.save))
        return false
      fadeThrough(() => enter(door.to))
      return true
    },

    catchTram(to: Stop) {
      tram.getOn(now.save, to)
      fadeThrough(() => goTo('tram', rooms.tram.entrances.aboard!))
    },

    /** The ride goes on for this long: somebody to overhear on the way, and then you are there. */
    moveRide(seconds: number) {
      const next = fade.isOn ? null : tram.advance(seconds, talk.isOn)
      if (next === 'there') {
        const room = tram.to!
        fadeThrough(() => {
          // Off it only once it is dark: a game kept before then puts you down at the stop.
          tram.getOff()
          enter({ room, entrance: 'off-the-tram' })
        })
      }
      else if (next) {
        const { save } = now
        now.save = save.seen.includes(next.id) ? save : { ...save, seen: [...save.seen, next.id] }
        say(next.says)
      }
    },
  }
}

export type Doors = ReturnType<typeof createDoors>
