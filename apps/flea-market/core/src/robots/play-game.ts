import type { Day } from '../day/types'
import type { AsksFor } from './haggling'
import { newDay } from '../day/new-day'
import { toPence } from '../day/prices'
import { JOBS } from '../goods/jobs'
import { playDay } from './play-day'

export interface GamePlayed {
  /** Days until the doors opened. */
  days: number
  /** What was paid, against what the things usually go for. */
  paid: number
  servedEachDay: number
}

/** Longer than this and it is never going to happen. */
const LONGEST = 400

/** Every job done from day one to the doors, each one as soon as there is the money for it. */
export function playGame(game: number, asksFor: AsksFor): GamePlayed {
  let board: Day['board'] = []
  let [jobsDone, pot, taken, usual, served, number] = [0, 0, 0, 0, 0, 0]
  while (jobsDone < JOBS.length && number < LONGEST) {
    number++
    const day = playDay(newDay({ game, number, jobsDone, board, isUnlocked: true }), asksFor)
    board = day.board
    pot = toPence(pot + day.takings)
    served += day.sold.length
    for (const sale of day.sold) {
      taken += sale.price
      usual += sale.usual
    }
    while (jobsDone < JOBS.length && pot >= JOBS[jobsDone]!.cost)
      pot = toPence(pot - JOBS[jobsDone++]!.cost)
  }
  return { days: number, paid: taken / usual, servedEachDay: served / number }
}
