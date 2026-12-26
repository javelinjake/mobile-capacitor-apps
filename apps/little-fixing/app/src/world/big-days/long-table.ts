import type { Save } from '@ld/little-fixing-core'
import type { Dressing } from './on-the-day'
import { haveBeenTo, isDressedFor, soFarWith } from '@ld/little-fixing-core'
import { paintPot, paintRowOnTheQuay, ROW_WIDE } from '../art/big-days/long-table/on-the-quay'
import { paintPartyFlags, paintPartyPole } from '../art/kit/big-days'
import { onTheDay } from './on-the-day'

/** The Long Table, down the middle of the long quay. */

const ID = 'long-table'

function lookOf(save: Save): string | null {
  if (!isDressedFor(save, ID))
    return null
  return `${save.seed}/${save.day}/${haveBeenTo(save, ID) ? soFarWith(save, ID).went : 'before'}`
}

/** The top left of its tiles, and the ground under it. */
const [LEFT, FEET] = [26 * 16, 21 * 16]
/** Behind it, at either end, where nobody can walk into one. */
const POLES = 20 * 16 + 2

export const longTable: Dressing = {
  harbour: [
    { name: `big-${ID}-table`, x: LEFT, feet: FEET, looks: paintRowOnTheQuay, now: ({ save }) => lookOf(save) },
    onTheDay(ID, 'pot', 24 * 16 - 1, 19 * 16, { before: () => paintPot(false), after: () => paintPot(true) }),
    onTheDay(ID, 'left-pole', LEFT - 4, POLES, { before: () => paintPartyPole(56) }),
    onTheDay(ID, 'right-pole', LEFT + ROW_WIDE - 2, POLES, { before: () => paintPartyPole(56) }),
    onTheDay(ID, 'flags', LEFT - 1, POLES + 1, { before: () => paintPartyFlags(ROW_WIDE + 2, 9) }, { layer: 'over', at: () => ({ x: 0, y: -36 }) }),
  ],
}
