import type { Save } from '../rules/types'
import type { Passer } from '../story/plans-after'
import type { Outcome } from './outcome'
import { passTime } from '../rules/day'
import { createDice } from '../rules/dice'
import { sitting, waiting, yourSit } from '../rules/plan-list'
import { isBetween, isBuilt, isDry } from '../rules/plans'
import { village } from '../rules/village'
import { weatherOn } from '../rules/weather'
import { onTheBench, underTheRoof, youSit } from '../story/plans-after'
import { tell } from './outcome'

/**
 * What goes on at two of the village plans once they are built. Somebody different is on the bench two or three times a
 * day, and in between it is yours. When it is wet, somebody is under the bus stop roof. It is all only to look at.
 */

/** Everybody has had a go before anybody comes back, in an order of this village’s own. */
function whoseTurn(save: Pick<Save, 'seed' | 'day' | 'minute'>, label: string, people: readonly Passer[], hours: readonly { from: number, until: number }[]): Passer | null {
  const turn = hours.findIndex(one => isBetween(save, one))
  const inOrder = createDice({ seed: save.seed, day: 1 }, label).shuffle([...people])
  return turn < 0 ? null : inOrder[(save.day * hours.length + turn) % inOrder.length]!
}

/** Whoever is on the bench, looking at the sea. */
export const benchSitter = (save: Save): Passer | null => isBuilt(save, 'bench') && isDry(save) ? whoseTurn(save, 'on-the-bench', onTheBench, sitting) : null

/** Whoever is under the roof at the last bus stop, out of the rain or the snow. */
export const roofWaiter = (save: Save): Passer | null => isBuilt(save, 'roof') && ['rain', 'snow'].includes(weatherOn(save)) ? whoseTurn(save, 'under-the-roof', underTheRoof, waiting) : null

/** Dry, with nobody on it, and not so late that you would be there all night. */
export const isBenchFree = (save: Save): boolean => isBuilt(save, 'bench') && isDry(save) && !benchSitter(save) && isBetween(save, yourSit)

/** A quarter of an hour of the sea. */
export function sitOnTheBench(save: Save): Outcome {
  return { save: passTime(village, save, yourSit.minutes), says: tell(createDice(save, `you-sit-${save.minute}`).pick(youSit)) }
}
