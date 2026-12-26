import type { Line, Night, Save, Village } from '@ld/little-fixing-core'
import type { Doors } from './doors'
import type { Now } from './now'
import type { Pages } from './pages'
import type { Tram } from './ride'
import { passTime, rooms, sleep, sleepIn, wake } from '@ld/little-fixing-core'

interface Around {
  village: Village
  now: Now
  doors: Doors
  pages: Pages
  tram: Tram
  say: (says: Line[]) => void
}

/** Going to bed, sleeping in, nodding off where you are, and what the morning says. */
export function createMornings({ village, now, doors, pages, tram, say }: Around) {
  /**
   * The night goes by while the screen is dark, so nobody sees it turn into morning. It is worked out only then: the store
   * may have handed over your ticket since you shut your eyes.
   */
  function wakeUp(toMorning: (evening: Save) => Save, night: Night) {
    pages.clear()
    doors.fadeThrough(() => {
      tram.getOff()
      const { save, says } = wake(village, now.save, toMorning(now.save), night)
      now.save = save
      // What you are told first. A scene that starts the day plays once that is over.
      if (says.length > 0)
        say(says)
      doors.goTo('bedroom', rooms.bedroom.entrances.bedside!)
    })
  }

  return {
    /** One night, or every night until the first morning with something on. */
    goToBed(night: 'slept' | 'slept-in') {
      wakeUp(evening => (night === 'slept' ? sleep : sleepIn)(village, evening), night)
    },

    /** It is one in the morning, and you are still up: on your feet, on a bench, or on the railcar, which has these minutes to go. */
    nodOff(minutes = 1) {
      wakeUp(evening => passTime(village, evening, minutes), now.isSitting ? 'nodded-off-sitting' : tram.takes > 0 ? 'nodded-off-riding' : 'nodded-off')
    },
  }
}

export type Mornings = ReturnType<typeof createMornings>
