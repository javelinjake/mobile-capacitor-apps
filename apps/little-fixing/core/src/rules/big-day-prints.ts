import type { BigDayPrint, SetUp } from './big-day-set-ups'
import type { BigDay } from './big-days'
import type { BigDaySoFar, Print, Save, Who } from './types'
import { madeForADay, setUpOf } from './big-day-set-ups'
import { bigDayIn } from './big-days'
import numbers from './big-days/numbers.json'
import { yearOf } from './calendar'
import { canGo } from './jobs'

/**
 * What a big day is to this save, and the thing you print for it. That goes on a printer like anything else, a day or two
 * before, by whoever is passing one. It takes no measuring and no carrying, and somebody lends you theirs if you never do.
 */

/** `Print.for` when it is for a big day, and not for anybody who asked. */
export const FOR_A_BIG_DAY = 'big-day'

/** One of them, with everything it is made of, and the day it falls on. */
export interface BigDayAt {
  big: BigDay
  setUp: SetUp
  day: number
}

/** The one on a day, if there is anything to it yet and you can get there. The rest go on without you, and nobody mentions them. */
export function bigDayFor(save: Save, day: number): BigDayAt | null {
  const big = bigDayIn(save, day)
  const setUp = big && setUpOf(big.id)
  return big && setUp && canGo(save, big.area) ? { big, setUp, day } : null
}

/** What this save knows of one, whether or not you have ever been. */
export const soFarWith = (save: Save, id: string): BigDaySoFar => save.bigDays[id] ?? { year: 0 }

/** Whoever has said the one thing they had to say to you this year, on a day when everybody has one. */
export function haveToldYou(save: Save, id: string): Who[] {
  const { told } = soFarWith(save, id)
  return told?.year === yearOf(save.day) ? told.who : []
}

/** You have done your part, in the year that `day` is in. Half way through it you have not. */
export function haveBeenTo(save: Save, id: string, day = save.day): boolean {
  const { year, isGoing } = soFarWith(save, id)
  return year === yearOf(day) && !isGoing
}

/** When your part has to be done by. Somebody who has begun has a bit longer: everybody is still out there. */
export const closesForYou = (save: Save, { id, closes }: BigDay): number => closes + (soFarWith(save, id).isGoing ? numbers.finishBy : 0)

/** There is no more of it to do: you did your part, or it closed on you half way. Either way you were there. */
export function isOverForYou(save: Save, id: string): boolean {
  const big = bigDayIn(save, save.day)
  const hasClosed = big?.id === id && save.minute >= closesForYou(save, big)
  return haveBeenTo(save, id) || (hasClosed && soFarWith(save, id).year === yearOf(save.day))
}

/** This year’s, begun and not finished, or null. Its page carries on from the `bookmark` in it. */
export function halfDone(save: Save, id: string): BigDaySoFar | null {
  const soFar = soFarWith(save, id)
  return soFar.isGoing && soFar.year === yearOf(save.day) ? soFar : null
}

/** The next ones, from when people start to talk about each until it closes. It is nearly always one, and in December it is two in a row. */
export function bigDaysSoon(save: Save): BigDayAt[] {
  return Array.from({ length: numbers.saysAhead + 1 }, (_, ahead) => bigDayFor(save, save.day + ahead))
    .filter((found): found is BigDayAt => found !== null && !(found.day === save.day && save.minute >= found.big.closes))
}

/** What you made for this year’s, or null for one you have made nothing for. Then somebody lends you theirs. */
export function broughtTo(save: Save, id: string): string | null {
  const { made } = soFarWith(save, id)
  return made?.year === yearOf(save.day) ? made.item : null
}

/**
 * What there is to print for the next one: once somebody has told you about it, or from the day before whether they have or
 * not. With a choice of two or three, you can change your mind until the day, and the last one you made is the one you bring.
 * When there are two days in a row it is what there is for both, the first of them first.
 */
export const toMakeForADay = (save: Save): BigDayPrint[] => bigDaysSoon(save).flatMap(soon => toMakeFor(save, soon))

function toMakeFor(save: Save, { big: { id: day }, setUp: { prints }, day: on }: BigDayAt): BigDayPrint[] {
  if (haveBeenTo(save, day))
    return []
  const isTold = soFarWith(save, day).heard === yearOf(save.day) || on <= save.day + 1
  const made = broughtTo(save, day)
  if (!isTold || (made && prints.length === 1))
    return []
  const isOnAPrinter = (item: string) => save.printers.some(({ job }) => job?.for === FOR_A_BIG_DAY && job.part === item)
  return prints.filter(({ id }) => id !== made && !isOnAPrinter(id))
}

/** Off the printer, and put by for the day. It takes up no room on the shelf and none in your hands. */
export function putByForTheDay(save: Save, done: readonly Print[]): Save {
  let after = save
  for (const print of done) {
    const day = print.for === FOR_A_BIG_DAY ? madeForADay(print.part)?.day : undefined
    if (day)
      after = { ...after, bigDays: { ...after.bigDays, [day]: { ...soFarWith(after, day), made: { year: yearOf(save.day), item: print.part } } } }
  }
  return after
}
