import type { StallDay } from '../rules/haggling'
import type { Save, Village } from '../rules/types'
import { heardTonight, wouldHaveGone } from '../rules/at-the-front'
import { createDice } from '../rules/dice'
import { frontWords, notForThem } from '../story/at-the-front'

/** What has been heard about tonight, in the words of whoever minds the stall. */
export function heardAbout(village: Village, save: Save): string | null {
  const front = heardTonight(village, save)
  return front && createDice(save, 'heard').pick([...frontWords[front].heard])
}

/** What comes of the one at the front: somebody has it and says so, or nobody does. */
export function saidOfTheFront(village: Village, save: Save, { front }: StallDay): string {
  const heard = heardTonight(village, save)
  return front && heard ? `“${frontWords[heard].right}”` : createDice(save, 'not-for-them').pick([...notForThem])
}

/** Why it was not that one, and what would have done instead. Nothing, when it was right, or when nothing was heard. */
export function whyNotThat(village: Village, save: Save, { front }: StallDay): { why: string, instead: string } | null {
  const heard = heardTonight(village, save)
  const instead = wouldHaveGone(village, save)
  return !front && heard && instead ? { why: frontWords[heard].wrong, instead } : null
}
