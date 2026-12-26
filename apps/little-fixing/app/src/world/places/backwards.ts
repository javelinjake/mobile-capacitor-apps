import type { Save } from '@ld/little-fixing-core'
import type { Moment } from './types'
import { takeTurns } from './types'

/** Things with gears in them, which go the other way when somebody was happy with them going the other way. */

export const goesTheOtherWay = (part: string, save: Save): boolean => save.fitted[part]?.mistake === 'backwards'

/** Takes turns between looks like `takeTurns`, and from the last to the first when this part went in backwards. */
export function turnsWith(part: string, moment: Pick<Moment, 'now' | 'isCalm' | 'save'>, looks: number, seconds: number): number {
  const turn = takeTurns(moment, looks, seconds)
  return goesTheOtherWay(part, moment.save) ? (looks - turn) % looks : turn
}
