import type { BenchSkill } from './types'
import { createDice } from '../rules/dice'
import { knackOf } from './knack'
import { CORNERS } from './numbers'

/**
 * "Do the corners instead": the first layer with nothing moving. There is a slip of paper under the nozzle at each corner
 * of the bed, and you turn each knob until the paper just drags. It never makes a nest.
 */

export interface Corner {
  /** How far the knob is turned. */
  at: number
  /** Where the paper just drags. */
  right: number
}

export interface CornersState {
  corners: readonly Corner[]
  /** The right place on each knob is marked: the first time, and once you have a feel for it. */
  isShown: boolean
  isSettled: boolean
}

export type CornersMove = { do: 'turn', corner: number, to: number } | { do: 'settle' }

/** The last stop on a knob. The first is 0. */
export const LAST_TURN = CORNERS.stops - 1

/** What the paper does when you pull it. */
export function paperAt({ at, right }: Corner): 'loose' | 'drags' | 'stuck' {
  if (at === right)
    return 'drags'
  return at < right ? 'loose' : 'stuck'
}

export const cornersSkill: BenchSkill<CornersState, CornersMove> = {
  id: 'layer',

  /** Every knob starts in the middle, and that is never right. */
  begin({ save, printer = '' }) {
    const dice = createDice(save, `corners ${printer}`)
    const middle = Math.floor(LAST_TURN / 2)
    const turns = Array.from({ length: CORNERS.stops }, (_, stop) => stop).filter(stop => stop !== middle)
    const corners = Array.from({ length: CORNERS.howMany }, (): Corner => ({ at: middle, right: dice.pick(turns) }))
    return { corners, isShown: knackOf(save, 'layer') !== 'learning', isSettled: false }
  },

  move(state, move) {
    if (state.isSettled)
      return state
    if (move.do === 'settle')
      return { ...state, isSettled: true }
    const { corner, to } = move
    const isNowhere = to < 0 || to > LAST_TURN || !Number.isInteger(to)
    if (isNowhere || !state.corners[corner] || state.corners[corner].at === to)
      return state
    return { ...state, corners: state.corners.map((one, index) => index === corner ? { ...one, at: to } : one) }
  },

  result({ corners, isSettled }) {
    if (!isSettled)
      return null
    return corners.every(corner => paperAt(corner) === 'drags') ? 'neat' : 'fine'
  },
}
