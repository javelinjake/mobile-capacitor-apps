import type { Outcome, Village } from '@ld/little-fixing-core'
import type { Cast } from './cast'
import type { StallKeeper } from './evening'
import type { Now } from './now'
import type { Tram } from './ride'
import type { Walker } from './walker'
import { isLastTramWaiting, passTime, STALL_CLOSES, stepAside, told } from '@ld/little-fixing-core'
import { isYoursDone } from './noticing'

interface Around {
  village: Village
  now: Now
  walker: Walker
  cast: Cast
  tram: Tram
  stall: StallKeeper
  look: () => void
  apply: (outcome: Outcome) => void
  nodOff: () => void
}

/** The village clock, and what the hours bring: people on the move, a print that is done, the stall packing up. */
export function createHours({ village, now, walker, cast, tram, stall, look, apply, nodOff }: Around) {
  /** Part of a village minute not passed yet. */
  let spare = 0

  function moveEverybody() {
    // You have been to whoever you tapped, or thought better of it.
    if (!walker.isFollowing)
      cast.waitFor(null)
    cast.send(now.save, walker.at)
    // Something has appeared where you are standing: the market goes up at four, whoever is on the quay.
    const clear = walker.isMoving ? null : stepAside(now.room, now.save, walker.at, cast.standing)
    if (clear)
      walker.put({ at: clear, facing: walker.facing })
  }

  return {
    /** Goes on by this much, in whole minutes. Stops early when a print finishes while you sit and wait. */
    pass(minutes: number) {
      // The last tram won't go without you, and nor does the night.
      if (tram.isLast || isLastTramWaiting(village, now.save))
        return
      spare += minutes
      while (spare >= 1) {
        spare--
        const before = now.save
        const after = passTime(village, before, 1)
        if (after.day !== before.day) {
          spare = 0
          nodOff()
          return
        }
        now.save = after
        // Nobody gets off a moving tram.
        if (!tram.to)
          moveEverybody()
        // What A does can change by itself: a print finishes, or it is late enough to go to bed.
        if (!walker.isMoving)
          look()
        const packed = after.minute === STALL_CLOSES ? stall.packUp(after) : null
        const isReady = now.isSitting && isYoursDone(before, after)
        if (packed || isReady) {
          spare = 0
          now.isSitting = false
          apply(packed ?? { save: after, says: told.printerBeeps(after) })
          return
        }
      }
    },
  }
}
