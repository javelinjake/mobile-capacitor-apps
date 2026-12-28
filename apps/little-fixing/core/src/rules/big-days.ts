import type { RoomId } from '../places/types'
import type { DayName, Month } from './calendar'
import type { NearbyId, Save } from './types'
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
  /** If the light comes back that evening, nobody has it without you: it is the evening after. */
  waitsForTheLight?: true
}

export const bigDays = data as BigDay[]

/** What the calendar has. For what a village has, which may have put one off, it is `bigDayIn`. */
export function bigDayOn(day: number): BigDay | null {
  return bigDays.find(({ month, weekday }) => month === monthOf(day) && weekday === dayName(day)) ?? null
}

/** In `seen` when the one on `day` was put off, because the light came back that evening. */
export const putOff = (day: number): string => `put-off-${day}`

/** This is the day it was put off to. */
export const isPutOffTo = ({ seen }: Pick<Save, 'seen'>, day: number): boolean => seen.includes(putOff(day - 1))

/** The one that is on in this village: what the calendar has, but for one that was put off, which is the evening after. */
export function bigDayIn(save: Pick<Save, 'seen'>, day: number): BigDay | null {
  if (save.seen.includes(putOff(day)))
    return null
  return bigDayOn(isPutOffTo(save, day) ? day - 1 : day)
}

/** The first day it ever falls on. It is the same day of every year after that. */
export function firstDayOf({ id }: BigDay): number {
  return Array.from({ length: DAYS_IN_A_YEAR }, (_, index) => index + 1).find(day => bigDayOn(day)?.id === id)!
}
