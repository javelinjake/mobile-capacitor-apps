import type { Work } from '../daily'
import type { Save, Village } from '../rules/types'
import type { Outcome } from './outcome'
import { isWorkedOut, puzzleDone } from '../daily'

/**
 * Handed in on the page, with the date it was for. Only the best answer counts, and a date that has been done before gives
 * you nothing more. What came of it is on the page, so nobody says anything.
 */
export function handedIn(village: Village, save: Save, date: string, work: Work): Outcome {
  return { save: isWorkedOut(work) ? puzzleDone(village, save, date) : save, says: [] }
}
