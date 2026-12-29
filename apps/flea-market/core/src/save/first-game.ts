import type { StallView } from '../day/view'
import { lookAt, playDay, startDay } from '../day/sealed'
import { canPair, isSame } from '../goods/things'
import { FIRST_MORNING } from '../numbers'

/** Two of these are on the stall, and somebody wants what they make. */
function canMakeWhatIsWanted({ board, here }: StallView): boolean {
  return board.some((held, at) => held !== null
    && board.some((other, to) => to > at && other !== null && canPair(held, other))
    && here.some(customer => customer !== null && isSame(customer.wants, { line: held.line, step: held.step + 1 })))
}

const canServe = ({ here }: StallView) => here.some(customer => customer !== null && customer.readyAt !== null)

/** Shows everything there is to learn within a few taps: get things out, put two together, and sell what they make. */
function isGoodToLearnOn(game: number): boolean {
  let day = startDay({ game, number: 1, jobsDone: 0, board: [], isUnlocked: false })
  for (let out = 0; out < FIRST_MORNING.outOfTheVan; out++) {
    day = playDay(day, { kind: 'van' }).day
    const view = lookAt(day)
    if (canServe(view))
      return false
    if (canMakeWhatIsWanted(view))
      return true
  }
  return false
}

/** The number for a new game: the first from `anyNumber` on whose first morning is a good one to learn on. */
export function firstGame(anyNumber: number): number {
  for (let game = anyNumber; game < anyNumber + FIRST_MORNING.tries; game++) {
    if (isGoodToLearnOn(game))
      return game
  }
  return anyNumber
}
