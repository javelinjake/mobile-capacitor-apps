import type { DayName } from './calendar'
import type { StallDay } from './haggling'
import type { Answer, Save, Village, VillageId } from './types'
import { bigDayIn } from './big-days'
import { dayName, isSaturday } from './calendar'
import { copyKey } from './finishes'
import { tellsAFriend, toPutOut, whatWent } from './haggling'
import { hasPierStall, hasStepStall, runPrinters } from './printing'
import { bank } from './takings'
import { rules } from './village'
import { rideTakes, stallsDownTheLine } from './villages'

/**
 * Saturday evening on the pier, or on Pat’s step until there is a pier to be on: some of what you put out sells by itself,
 * and three to five people stop to talk. The evening is drawn once, with `stallDay` in `haggling.ts`, and handed back to
 * `closeStall` with the answers, so what is sold is exactly what the player was shown. A stall down the line is the same
 * again, on a day and at hours of its own.
 */

export const STALL_OPENS = rules.stall.opens
export const STALL_CLOSES = rules.stall.closes

/** Where one of your stalls is today, and when. Every one of them has a day to itself, so there is never more than one. */
export interface Pitch {
  /** Your own on the pier, or Pat’s step on the high street until then. Or a table down the line. */
  area: 'pier' | 'street' | VillageId
  opens: number
  closes: number
}

/** Nobody can be at the Lantern Walk and at the stall. On a Saturday with a big day in the evening, the stall is out early. */
export function isStallEarly(save: Pick<Save, 'day' | 'seen'>): boolean {
  const big = bigDayIn(save, save.day)
  return isSaturday(save.day) && big !== null && big.opens < STALL_CLOSES && big.closes > STALL_OPENS
}

/** Not down the line: on the pier, or on Pat’s step. */
export const isAtHome = ({ area }: Pick<Pitch, 'area'>): boolean => area === 'pier' || area === 'street'

export function pitchToday(save: Save): Pitch | null {
  const isOnTheStep = hasStepStall(save) && save.day >= rules.stall.step.fromDay
  if ((hasPierStall(save) || isOnTheStep) && isSaturday(save.day))
    return { area: isOnTheStep ? 'street' : 'pier', ...(isStallEarly(save) ? rules.stall.early : { opens: STALL_OPENS, closes: STALL_CLOSES }) }
  return stallsDownTheLine(save).find(({ day }) => day === dayName(save.day)) ?? null
}

/** The one that is open this minute: once a day at most, and not again once it has been. */
export function openPitch(save: Save): Pitch | null {
  const pitch = pitchToday(save)
  return pitch && save.lastStall !== save.day && save.minute >= pitch.opens && save.minute < pitch.closes ? pitch : null
}

/**
 * There is one today, now or later on, and something to put on it: in the box, or on a printer and done in time. From your
 * own bed, so one down the line has an hour on the railcar to come off it.
 */
export function hasStallToCome(village: Village, save: Save): boolean {
  const pitch = pitchToday(save)
  if (!pitch || save.lastStall === save.day)
    return false
  const left = pitch.closes - save.minute - (isAtHome(pitch) ? 0 : rideTakes(save))
  return left > 0 && toPutOut(runPrinters(village, save, left)).length > 0
}

/** What day your next stall is, for whatever you are printing to put on it: today, as long as there is some of it left. */
export function nextStallDay(save: Save): DayName | null {
  for (let day = save.day; day < save.day + 7; day++) {
    const pitch = pitchToday({ ...save, day })
    const isOver = day === save.day && pitch !== null && (save.lastStall === day || save.minute >= pitch.closes)
    if (pitch && !isOver)
      return dayName(day)
  }
  // Only the one, and it has just been: the same day next week.
  return pitchToday(save) ? dayName(save.day) : null
}

/** Pat has put the table out on the step, and has not taken it in again: that is as soon as you are done, or at ten. */
export function isStepTableOut(save: Save): boolean {
  const pitch = pitchToday(save)
  return pitch?.area === 'street' && save.lastStall !== save.day && save.minute < pitch.closes
}

/** On the pier: once a week, on a Saturday, as soon as the awning has its pegs. From five until ten, unless something else is on. */
export function stallIsOn(save: Save): boolean {
  return openPitch(save)?.area === 'pier'
}

/**
 * The end of the evening, however late the talking ran on. What sold is paid for and out of the box, and a friend of
 * anyone who heard whose it was will order one on Monday. Somebody you gave no answer to is told what is on the ticket.
 */
export function closeStall(village: Village, save: Save, evening: StallDay, answers: readonly Answer[]): Save {
  if (!pitchToday(save) || save.lastStall === save.day || !isInTheBox(save, evening))
    return save
  const sales = whatWent(village, evening, answers)
  const friends = evening.talkers.filter(talker => tellsAFriend(village, talker, answers[talker.index] ?? 'ticket')).map(({ item }) => item)
  const after = {
    ...save,
    stock: takeOut(save.stock, sales.map(({ key }) => key)),
    friends: [...save.friends, ...friends],
    lastStall: save.day,
  }
  return bank(after, { what: 'stall', count: sales.length, money: sales.reduce((sum, { paid }) => sum + paid, 0) })
}

/** An evening drawn from this box, and not from one that has been sold out of since. An empty one is no evening at all. */
function isInTheBox(save: Save, { talkers, quietly, front }: StallDay): boolean {
  const items = [...talkers.flatMap(talker => [copyKey(talker), ...talker.others]), ...quietly, ...front ? [front.key] : []]
  return items.length > 0 && items.every(item => items.filter(other => other === item).length <= (save.stock[item] ?? 0))
}

function takeOut(stock: Save['stock'], items: string[]): Save['stock'] {
  const left = Object.entries(stock).map(([item, count]) => [item, count - items.filter(other => other === item).length] as const)
  return Object.fromEntries(left.filter(([, count]) => count > 0))
}
