import type { Rng } from '@ld/utils/random/rng'
import type { BigDayAt } from './big-day-prints'
import type { Reward } from './quests'
import type { BigDaySoFar, Save, Village, Who } from './types'
import { bigDayFor, closesForYou, halfDone, haveBeenTo, haveToldYou, soFarWith } from './big-day-prints'
import { setUpOf } from './big-day-set-ups'
import { bigDayOn } from './big-days'
import numbers from './big-days/numbers.json'
import { yearOf } from './calendar'
import { passTime } from './day'
import { createDice } from './dice'
import { giftFor, reward } from './quests'

/**
 * The big days, for all of them alike: when your part can start, what is kept while you do it, and what comes of it. What
 * each one asks of you is a game of its own in `games/`, and nothing in here knows which it is.
 */

/** How it went, from the game: one of the set-up’s `ends`, and whatever else there is to remember about it. */
export interface HowItWent extends Pick<BigDaySoFar, 'place' | 'answer'> {
  went: string
  /** The one thing in the game that you draw, on the one day that you draw it: it goes in `Save.lantern`, and stays yours after the day is over. */
  lantern?: string
  /** Somebody has just said the one thing they had to say to you. */
  told?: Who
  /** And what that was about, so that it is something else next year. */
  about?: string
}

/** What else there is to keep of one that is not finished: that there is nothing left to do in it, or where its page had got to. */
export type HalfWay = Pick<BigDaySoFar, 'isOver' | 'bookmark'>

/** That part of it, for when something else about the day is written down in the middle. */
const halfWayOf = ({ isOver, bookmark }: BigDaySoFar): HalfWay => ({ ...(isOver ? { isOver } : {}), ...(bookmark === undefined ? {} : { bookmark }) })

/** The dice for one big day. They turn on the year and not the day you ask, so everybody can talk about it beforehand, and next year’s are different. */
export function bigDayDice(save: Pick<Save, 'seed' | 'day'>, id: string, label = ''): Rng {
  return createDice({ seed: save.seed, day: yearOf(save.day) }, `big day ${id} ${label}`)
}

/** One that is on, with your part still to do. */
export function bigDayToDo(save: Save): BigDayAt | null {
  const today = bigDayFor(save, save.day)
  if (!today || haveBeenTo(save, today.big.id))
    return null
  return save.minute >= today.big.opens && save.minute < closesForYou(save, today.big) ? today : null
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

/** Somebody has made a point of telling you how it went, and that is once today. */
export function recallToday(save: Save, id: string): Save {
  return { ...save, bigDays: { ...save.bigDays, [id]: { ...soFarWith(save, id), recalled: save.day } } }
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

function writeDown(save: Save, id: string, { went, place, answer, lantern = save.lantern, told, about }: HowItWent, isGoing: boolean): Save {
  const { heard, recalled, made, said = {} } = soFarWith(save, id)
  const allSaid = told && about ? { ...said, [told]: [...(said[told] ?? []).filter(each => each !== about), about] } : said
  const who = [...new Set([...haveToldYou(save, id), ...told ? [told] : []])]
  const kept: BigDaySoFar = {
    year: yearOf(save.day),
    went,
    ...(place === undefined ? {} : { place }),
    ...(answer === undefined ? {} : { answer }),
    ...(isGoing ? { isGoing: true as const } : {}),
    ...(heard === undefined ? {} : { heard }),
    ...(recalled === undefined ? {} : { recalled }),
    ...(who.length > 0 ? { told: { year: yearOf(save.day), who } } : {}),
    ...(Object.keys(allSaid).length > 0 ? { said: allSaid } : {}),
    ...(made ? { made } : {}),
  }
  return { ...save, lantern, bigDays: { ...save.bigDays, [id]: kept } }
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

/**
 * Somebody has said the one thing they had to say to you, on a day when everybody has one. Going home after that is having
 * been, the last way in `ends`. Anybody you had not got to by the time it was over can still say theirs.
 */
export function hearFrom(save: Save, id: string, who: Who, about?: string): Save {
  const { year, went, place, answer } = soFarWith(save, id)
  const how: HowItWent = year === yearOf(save.day) && went ? { went, place, answer } : { went: Object.keys(setUpOf(id)!.ends).at(-1)! }
  const after = writeDown(save, id, { ...how, told: who, about }, !haveBeenTo(save, id))
  const half = halfDone(save, id)
  return half ? { ...after, bigDays: { ...after.bigDays, [id]: { ...after.bigDays[id]!, ...halfWayOf(half) } } } : after
}

/** What you are given when it goes this way. Something you have already is something else. */
export function bigDayGifts(village: Village, save: Save, id: string, went: string): Reward[] {
  return (setUpOf(id)?.ends[went] ?? []).map(gives => giftFor(village, save, { gives }))
}

/**
 * Your part is over: it is written down, you are given what there is for it, and the time has gone by. Once a year.
 * Somebody who walked off half way was there for half as long, and somebody who came late is quicker about it, so that
 * everybody is still there afterwards to say how it went.
 */
export function finishBigDay(village: Village, save: Save, id: string, how: HowItWent, walkedOff = false): Save {
  if (!canStillBeDone(save, id) || !isAnEnd(id, how.went))
    return save
  const given = bigDayGifts(village, save, id, how.went).reduce<Save>((after, gift) => reward(village, after, gift), save)
  const { minutes } = setUpOf(id)!.takes
  const beforeTheyGo = bigDayOn(save.day)!.closes + numbers.lingers - numbers.forAWord - save.minute
  return passTime(village, writeDown(given, id, how, false), Math.min(walkedOff ? Math.round(minutes / 2) : minutes, Math.max(0, beforeTheyGo)))
}
