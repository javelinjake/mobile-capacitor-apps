import type { Save } from './types'
import { isAnHourOut } from './clocks'

/** What is left where it is once a big day is over, by the day’s id, and for how long. Everything else has gone by the next morning. */
const FOR_A_WHILE: Record<string, (save: Save, thing: string) => boolean> = {
  'clocks-forward': isAnHourOut,
}

export const isStillOut = (save: Save, day: string, thing: string): boolean => FOR_A_WHILE[day]?.(save, thing) ?? false

/** Whether anything put out for that day can be. */
export const canBeLeftOut = (day: string): boolean => day in FOR_A_WHILE
