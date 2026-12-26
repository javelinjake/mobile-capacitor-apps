import type { RoomId } from '../places/types'
import type { DayName, Month } from './calendar'
import data from './big-days.json'
import { dayName, monthOf } from './calendar'

/** The days everybody turns up for: one in every month, and dinner as well in December. */

export interface BigDay {
  id: string
  name: string
  month: Month
  weekday: DayName
  /** Where it begins. */
  room: RoomId
  /** Minutes since midnight. */
  opens: number
  closes: number
}

export const bigDays = data as BigDay[]

export function bigDayOn(day: number): BigDay | null {
  return bigDays.find(({ month, weekday }) => month === monthOf(day) && weekday === dayName(day)) ?? null
}
