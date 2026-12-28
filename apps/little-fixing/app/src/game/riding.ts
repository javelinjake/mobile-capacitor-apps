import type { Line, RoomId, Village } from '@ld/little-fixing-core'
import type { Doors } from './doors'
import type { StallKeeper } from './evening'
import type { Fade } from './fade'
import type { Mornings } from './mornings'
import type { Now } from './now'
import type { Pages } from './pages'
import type { Halt, Stop, Tram } from './ride'
import type { Talk } from './talk'
import { passTime, rooms } from '@ld/little-fixing-core'

interface Around {
  village: Village
  now: Now
  doors: Doors
  mornings: Mornings
  pages: Pages
  fade: Fade
  tram: Tram
  talk: Talk
  stall: StallKeeper
  say: (says: Line[]) => void
}

/** Getting on the tram or the railcar, what happens on the way, and getting off at the other end. */
export function createRiding({ village, now, doors, mornings, pages, fade, tram, talk, stall, say }: Around) {
  function board(inside: RoomId) {
    pages.clear()
    doors.fadeThrough(() => doors.goTo(inside, rooms[inside].entrances.aboard!))
  }

  function arrive() {
    const { landing, takes } = tram
    const later = passTime(village, now.save, takes)
    if (later.day !== now.save.day)
      return mornings.nodOff(takes)
    doors.fadeThrough(() => {
      // Off it only once it is dark: a game kept before then puts you down at the stop.
      tram.getOff()
      const packed = stall.packUpIfOver(now.save, later)
      now.save = packed?.save ?? later
      // What the table took first. A scene that starts as you get off plays once that is over.
      if (packed)
        say(packed.says)
      doors.enter(landing)
    })
  }

  return {
    catchTram: (to: Stop) => board(tram.getOn(now.save, to)),
    catchRailcar: (to: Halt) => board(tram.catchRailcar(now.save, now.room.id, to)),

    /** The ride goes on for this long: somebody to overhear on the way, and then you are there. */
    advance(seconds: number) {
      const next = fade.isOn ? null : tram.advance(seconds, talk.isOn)
      if (next === 'there') {
        arrive()
      }
      else if (next) {
        const { save } = now
        now.save = save.seen.includes(next.id) ? save : { ...save, seen: [...save.seen, next.id] }
        say(next.says)
      }
    },
  }
}
