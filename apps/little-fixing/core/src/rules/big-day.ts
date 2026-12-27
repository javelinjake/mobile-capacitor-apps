import type { Rng } from '@ld/utils/random/rng'
import type { BigDayAt } from './big-day-prints'
import type { Reward } from './quests'
import type { BigDaySoFar, Save, Village } from './types'
import { bigDayFor, halfDone, haveBeenTo, soFarWith } from './big-day-prints'
import { setUpOf } from './big-day-set-ups'
import { bigDayOn } from './big-days'
import { yearOf } from './calendar'
import { passTime } from './day'
import { createDice } from './dice'
import { giftFor, reward } from './quests'

/**
 * The big days, for all of them alike: when your part can start, what is kept while you do it, and what comes of it. What
 * each one asks of you is a game of its own in `games/`, and nothing in here knows which it is.
 */

/** How it went, from the game: one of the set-up’s `ends`, and whatever else there is to remember about it. */
export type HowItWent = Pick<BigDaySoFar, 'place' | 'answer'> & { went: string }

/** What else there is to keep of one that is not finished: that there is nothing left to do in it, or where its page had got to. */
export type HalfWay = Pick<BigDaySoFar, 'isOver' | 'bookmark'>

/** The dice for one big day. They turn on the year and not the day you ask, so everybody can talk about it beforehand, and next year’s are different. */
export function bigDayDice(save: Pick<Save, 'seed' | 'day'>, id: string, label = ''): Rng {
  return createDice({ seed: save.seed, day: yearOf(save.day) }, `big day ${id} ${label}`)
}

/** The one going on this minute, that you can get to. */
export function bigDayNow(save: Save): BigDayAt | null {
  const today = bigDayFor(save, save.day)
  return today && save.minute >= today.big.opens && save.minute < today.big.closes ? today : null
}

/** One that is on, with your part still to do. */
export function bigDayToDo(save: Save): BigDayAt | null {
  const now = bigDayNow(save)
  return now && !haveBeenTo(save, now.big.id) ? now : null
}

/** Last year’s, or null when you were not there: two years ago is nobody’s news. */
export function lastYearAt(save: Save, id: string): BigDaySoFar | null {
  const { year, ...rest } = soFarWith(save, id)
  return year > 0 && year === yearOf(save.day) - 1 ? { year, ...rest } : null
}

/** Somebody told you about it. */
export function hearOf(save: Save, id: string): Save {
  return { ...save, bigDays: { ...save.bigDays, [id]: { ...soFarWith(save, id), heard: yearOf(save.day) } } }
}

/** What it came to, for a night after it, and what you were given. */
export interface Overnight {
  save: Save
  id: string
  gifts: Reward[]
}

/**
 * One you had started and never finished is over once you have slept, whether that was for a night or a week: it comes to
 * whatever you had done, and what there is for that is by the bed. It is how a day ends that has something in more than one
 * place, and nothing is lost if the game is shut in the middle of one either.
 */
export function overnight(village: Village, save: Save): Overnight | null {
  const [id = ''] = Object.keys(save.bigDays).filter(day => setUpOf(day) && soFarWith(save, day).isGoing && bigDayOn(save.day)?.id !== day)
  const { isGoing, isOver, bookmark, ...soFar } = soFarWith(save, id)
  if (!isGoing || !soFar.went)
    return null
  const gifts = bigDayGifts(village, save, id, soFar.went)
  const given = gifts.reduce<Save>((after, gift) => reward(village, after, gift), save)
  return { save: { ...given, bigDays: { ...given.bigDays, [id]: soFar } }, id, gifts }
}

/** Your part can still be done today. It may be past closing by now: it was open when you started, and the clock is stopped while you play. */
const canStillBeDone = (save: Save, id: string) => bigDayOn(save.day)?.id === id && !haveBeenTo(save, id)
const isAnEnd = (id: string, went: string) => went in (setUpOf(id)?.ends ?? {})

function writeDown(save: Save, id: string, { went, place, answer }: HowItWent, isGoing: boolean): Save {
  const { heard, made } = soFarWith(save, id)
  const kept: BigDaySoFar = {
    year: yearOf(save.day),
    went,
    ...(place === undefined ? {} : { place }),
    ...(answer === undefined ? {} : { answer }),
    ...(isGoing ? { isGoing: true as const } : {}),
    ...(heard === undefined ? {} : { heard }),
    ...(made ? { made } : {}),
  }
  return { ...save, bigDays: { ...save.bigDays, [id]: kept } }
}

/**
 * You have done something, and are not finished. `how` is how it would end if you walked off now, which is what happens if
 * you do. Closing the page before the first of these costs nothing: you were only looking. With `isOver` there is nothing
 * left to do but hear how it went, and from then on it cannot go any other way.
 */
export function bigDaySoFar(save: Save, id: string, how: HowItWent, halfWay: HalfWay = {}): Save {
  if (!canStillBeDone(save, id) || !isAnEnd(id, how.went) || halfDone(save, id)?.isOver)
    return save
  const after = writeDown(save, id, how, true)
  return { ...after, bigDays: { ...after.bigDays, [id]: { ...after.bigDays[id]!, ...halfWay } } }
}

/** What you are given when it goes this way. Something you have already is something else. */
export function bigDayGifts(village: Village, save: Save, id: string, went: string): Reward[] {
  return (setUpOf(id)?.ends[went] ?? []).map(gives => giftFor(village, save, { gives }))
}

/**
 * Your part is over: it is written down, you are given what there is for it, and the time has gone by. Once a year.
 * Somebody who walked off half way was there for half as long.
 */
export function finishBigDay(village: Village, save: Save, id: string, how: HowItWent, walkedOff = false): Save {
  if (!canStillBeDone(save, id) || !isAnEnd(id, how.went))
    return save
  const given = bigDayGifts(village, save, id, how.went).reduce<Save>((after, gift) => reward(village, after, gift), save)
  const { minutes } = setUpOf(id)!.takes
  return passTime(village, writeDown(given, id, how, false), walkedOff ? Math.round(minutes / 2) : minutes)
}
