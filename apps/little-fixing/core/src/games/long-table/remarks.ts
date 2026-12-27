import type { RingsUnder, TableRow } from './rules'
import { isLevel, pour, RINGS, ringsLeft, topsOf } from './rules'

/** The gull is always on the head of whoever the gravy would stop at now. Off the end, that is the last of them. Nobody, once it is level: there is nothing in it for him. */
export function gullAt(tops: readonly number[]): number | null {
  return isLevel(tops) ? null : pour(tops).at
}

/** What there is to say to somebody at it, from the row as it stands. What is said is in `story/big-days/long-table.ts`. */
export type Remark = 'bet' | 'gull' | 'kit' | 'high' | 'allOut' | 'nearly' | 'level'

/** The one thing that matters most now, and the same one for as long as it does. Nothing out yet, and it is only Kit’s bet. */
export function remarkOn(row: TableRow, rings: RingsUnder): Remark {
  const tops = topsOf(row, rings)
  if (isLevel(tops))
    return 'level'
  if (ringsLeft(rings) === RINGS)
    return 'bet'
  if (gullAt(tops) === row.bet)
    return 'kit'
  // Twelve is what it takes, so with all of them out there is always one where it should not be.
  if (ringsLeft(rings) === 0)
    return 'allOut'
  if (tops.some(top => top > 0))
    return 'high'
  return tops.filter(top => top < 0).length === 1 ? 'nearly' : 'gull'
}
