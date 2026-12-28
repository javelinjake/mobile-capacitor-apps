import type { Save } from './types'
import { bigDayOn } from './big-days'
import { isMonday, monthOf } from './calendar'
import { createDice } from './dice'
import { rules } from './village'

/** What the sky is doing: one thing for the whole of a day, the same however often the app is opened. */

export const WEATHERS = ['dry', 'wind', 'rain', 'fog', 'snow'] as const
export type Weather = typeof WEATHERS[number]

/** August’s Monday. It rains. */
export const isBankHoliday = (day: number) => monthOf(day) === 'August' && isMonday(day)

/** The first days are dry, so nobody learns the way in the rain, and so is every big day, and the day after one that may have to wait for the light. */
export function weatherOn({ seed, day }: Pick<Save, 'seed' | 'day'>): Weather {
  const month = monthOf(day)
  if (day <= rules.day.dryUntil || bigDayOn(day) || bigDayOn(day - 1)?.waitsForTheLight)
    return 'dry'
  if (isBankHoliday(day))
    return 'rain'
  return WEATHERS[createDice({ seed, day }, 'weather').weighted(WEATHERS.map(weather => rules.weather[month][weather] ?? 0))]!
}
