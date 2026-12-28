import type { clocksGame } from '@ld/little-fixing-core'
import type { Moment, Sprite } from '../places/types'
import type { Dressing } from './on-the-day'
import { isDressedFor, isStillOut, putOnThisYear } from '@ld/little-fixing-core'
import { paintAlarmOnCrate, paintColeStand, paintCooker, paintCuckooStand, paintDevsLabel, paintFlapTable, paintLadder, paintSmallSundial, paintWindingBox } from '../art/big-days/clocks-forward/on-the-day'
import { onTheDay } from './on-the-day'

/**
 * The Clocks Go Forward, all over the village: a clock with one of Arthur’s labels on it, or a stepladder under one that is too
 * high up. One that nobody put on is left out where it is, label and all, until they all go back in October.
 */

const ID = 'clocks-forward'

/** A picture for a clock that is still to do, and one for when it is on: each of them for itself, whatever the others are. */
function clockAt(clock: clocksGame.AnyClockId, x: number, feet: number, paint: (isDone: boolean) => HTMLCanvasElement, more: Partial<Sprite> = {}): Sprite {
  const now = ({ save }: Moment) => {
    if (isDressedFor(save, ID))
      return putOnThisYear(save).includes(clock) ? 'after' : 'before'
    return isStillOut(save, ID, clock) ? 'before' : null
  }
  return onTheDay(ID, clock, x, feet, { before: () => paint(false), after: () => paint(true) }, { ...more, now })
}

/** Where the bottom of a tile is. */
const below = (row: number) => (row + 1) * 16

export const clocksForward: Dressing = {
  'kitchen': [clockAt('kitchen', -1, below(1), paintCooker)],
  'post-office': [clockAt('post-office', 4 * 16 - 3, below(0), paintLadder)],
  'cafe': [clockAt('cafe', -1, below(2), paintCuckooStand)],
  'flats': [clockAt('flats', 3 * 16, below(8), paintDevsLabel, { layer: 'over' })],
  'allotments': [clockAt('allotments', 24 * 16 - 5, below(9), paintSmallSundial)],
  'station': [clockAt('station', 14 * 16, below(6), paintFlapTable)],
  'works': [clockAt('works', 38 * 16 - 2, below(17), paintAlarmOnCrate)],
  'arcade': [clockAt('arcade', 9 * 16 - 4, below(8), paintColeStand)],
  'harbour': [clockAt('harbour', 13 * 16 - 3, below(9), paintLadder)],
  'clock-tower': [clockAt('much-rattling', 5 * 16 - 2, below(13), paintWindingBox)],
}
