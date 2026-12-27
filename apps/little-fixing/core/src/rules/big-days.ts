import type { RoomId } from '../places/types'
import type { DayName, Month } from './calendar'
import type { NearbyId } from './types'
import data from './big-days.json'
import { dayName, DAYS_IN_A_YEAR, monthOf } from './calendar'

/** The days everybody turns up for: one in every month, and dinner as well in December. */

export interface BigDay {
  id: string
  name: string
  month: Month
  weekday: DayName
  /** Where it begins. */
  room: RoomId
  /** Which of the nine places that is in: whether you can go is whether you can get there. */
  area: NearbyId
  /** Minutes since midnight. */
  opens: number
  closes: number
}

export const bigDays = data as BigDay[]

export function bigDayOn(day: number): BigDay | null {
  return bigDays.find(({ month, weekday }) => month === monthOf(day) && weekday === dayName(day)) ?? null
}

/** The first day it ever falls on. It is the same day of every year after that. */
export function firstDayOf({ id }: BigDay): number {
  return Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + 1).find(day => bigDayOn(day)?.id === id)!
}
