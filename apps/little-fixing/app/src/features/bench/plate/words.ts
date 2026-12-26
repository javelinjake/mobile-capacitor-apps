import type { Knack, PlateState } from '@ld/little-fixing-core'
import { find, howItFilled, isAllOn, laidOf, roomFor, rowsTaken, tallest, told, village, waysRound } from '@ld/little-fixing-core'

/** What the page for a repair in several pieces says. */

/** “Hive spacers”, which is what all the pieces make. */
export const titleFor = (part: string): string => find(village, part).name

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']
const piecesOf = (count: number) => `${NUMBERS[count] ?? count} ${count === 1 ? 'piece' : 'pieces'}`

const POPPED = 'No room that way round. It’s beside the plate.'
const NEW = ' Tap one to turn it.'
const begin = (count: number, knack: Knack) => `${piecesOf(count)}, on one plate.${knack === 'usual' || knack === 'hint' ? '' : NEW}`
const NO_ROOM = 'They do all go on. Something wants turning.'
const STANDING = 'All on. One standing up takes it longer.'
const NEAT = 'All lying down, like bees in a frame.'

export function sayingFor(state: PlateState, knack: Knack, hasPopped: boolean): string {
  if (hasPopped)
    return POPPED
  const on = laidOf(state)
  const left = state.pieces.filter(({ at }) => !at)
  if (on.length === 0)
    return begin(state.pieces.length, knack)
  if (isAllOn(state))
    return howItFilled(state) === 'neat' ? NEAT : STANDING
  const rows = rowsTaken(state.size, on)
  const hasRoom = left.some(({ block }) => waysRound(block).some(way => roomFor(rows, way)))
  return hasRoom ? `${piecesOf(left.length)} to go.` : NO_ROOM
}

/** Room is kept for the longest of them. */
export const LONGEST = [POPPED, begin(8, 'new'), NO_ROOM, STANDING, NEAT].reduce((longest, words) => words.length > longest.length ? words : longest)

/** How long it would take like this, or nothing while there is nothing on. */
export const longFor = (minutes: number, state: PlateState): string => tallest(laidOf(state)) === 0 ? 'Nothing on yet' : told.howLong(minutes)
