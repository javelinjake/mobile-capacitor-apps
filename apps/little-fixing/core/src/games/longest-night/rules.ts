import type { Save, Village, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import { find, isDone } from '../../rules/items'
import { answerTo, isOver } from '../../rules/quests'
import numbers from './numbers.json'

/**
 * The Longest Night, which is not a game. Everybody who lives here has a lamp on the big tree, and one thing to say to you,
 * and it is always something that is true. What there is to choose from is in here, read from the save, and what they make
 * of it is in `story/big-days/longest-night.ts`.
 */

/** The lamps on the tree, from the top. */
export const ROWS = numbers.rows as Who[][]
export const NEIGHBOURS = ROWS.flat()

/** The same lamps in fewer rows, for a picture that is not very tall. */
export function rowsFor(isShort: boolean): Who[][] {
  if (!isShort)
    return ROWS
  let from = 0
  return numbers.rowsWhenShort.map(many => NEIGHBOURS.slice(from, from += many))
}

/** Something you did, that somebody could thank you for. */
export type Deed
  = | { did: 'chose', quest: string, answer: string }
    | { did: 'mended', part: string }
    | { did: 'neat', part: string }
    | { did: 'present' }

/** Everything you have done that has to do with somebody. What you chose is everybody’s business, and what you mended is whoever’s it was. */
export function deedsFor(village: Village, save: Save, who: Who): Deed[] {
  const chosen = village.quests.list.filter(quest => isOver(save, quest)).flatMap(({ id }): Deed[] => {
    const answer = answerTo(save, id)
    return answer ? [{ did: 'chose', quest: id, answer }] : []
  })
  const theirs = Object.keys(save.fitted).filter(part => find(village, part).who === who && isDone(village, save, part))
  return [
    ...chosen,
    ...theirs.map((part): Deed => ({ did: 'mended', part })),
    // Something in eight pieces has no one word for it.
    ...theirs.filter(part => save.fitted[part]!.isNeat && !find(village, part).pieces).map((part): Deed => ({ did: 'neat', part })),
    ...save.presents[who] ? [{ did: 'present' } as const] : [],
  ]
}

/**
 * Which of the things they could say it is this year. They are in an order of the village’s own, and go through it a year
 * at a time, so nobody says the same thing twice until they have said it all. What is true of anybody comes last.
 */
export function thisYears<Thing>(save: Pick<Save, 'seed' | 'day'>, who: Who, deeds: readonly Thing[], ofAnybody: readonly Thing[]): Thing {
  const inOrder = [...bigDayDice({ seed: save.seed, day: 1 }, 'longest-night', who).shuffle([...deeds]), ...ofAnybody]
  return inOrder[(yearOf(save.day) - 1) % inOrder.length]!
}

/** How it ends: on the hill, with the light going round, or under the tree. And whether you have ever met Ida. */
export function howItEnds(village: Village, save: Save): 'lit' | 'next-year' | 'up-there' {
  if (isDone(village, save, 'lens-gear'))
    return 'lit'
  return isDone(village, save, 'telescope-focus-knob') ? 'next-year' : 'up-there'
}

/** How many things work that did not. */
export const thingsGoing = (village: Village, save: Save): number => Object.keys(save.fitted).filter(part => isDone(village, save, part)).length
