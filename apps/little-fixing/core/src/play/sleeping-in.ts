import type { Save, Village } from '../rules/types'
import { bigDayOn } from '../rules/big-days'
import { BEDTIME, DAY_STARTS, FULL_DAY } from '../rules/calendar'
import { passTime, sleep, withNewJobs } from '../rules/day'
import { onTheKerb } from '../rules/kerb'
import { runPrinters } from '../rules/printing'
import { hasSaidNotNow } from '../rules/quests'
import { hasStallToCome } from '../rules/stall'
import { lit, seen } from '../story/when'
import { hasSomewhereToGo } from './quests'
import { isLastTramWaiting, noteWaiting, sceneAhead, sceneIn } from './scenes'
import { isInReach, needsYou, wantsYou } from './talk'

/** Sleeping in: the bed goes past the days when nobody needs anything, one night at a time. */

/**
 * Somebody has something to say to you, and there is still an hour of today when you could walk up to them and hear it. Down
 * the line is no walk: nobody there ever says a day, so nobody there is kept waiting by a lie-in.
 */
function isAnybodyAfterAWord(village: Village, save: Save): boolean {
  const hours = Array.from({ length: Math.max(0, Math.ceil((BEDTIME - save.minute) / 60)) }, (_, hour) => save.minute + hour * 60)
  const people = hasSaidNotNow(village, save) ? needsYou(village, save) : wantsYou(village, save)
  return people.some(who => hours.some(minute => isInReach(village, { ...save, minute }, who)))
}

/** A big day that has not finished yet. It comes round once a year, so nobody sleeps through it by accident. */
function isBigDayOn({ day, minute }: Save): boolean {
  const big = bigDayOn(day)
  return big !== null && minute < big.closes
}

/** On your step, or due some time today: it was paid for, and you are looking forward to it. */
const isParcelDue = ({ deliveries, day }: Save) => deliveries.some(delivery => delivery.day <= day)

/**
 * Something to get up for: a job in the notebook, somebody after a word, the next part of the story, a parcel, a big day,
 * a stall with something to sell on it, or a side quest. Somebody with a new one is after a word like anybody else, until
 * you say "Not now": then nobody’s gets you up before that one is asked again.
 */
function hasSomethingOn(village: Village, save: Save): boolean {
  return save.asked.length > 0
    || hasSomewhereToGo(village, save)
    || isParcelDue(save)
    || isBigDayOn(save)
    || hasStallToCome(village, save)
    || sceneIn(village, save, 'bedroom') !== null
    || sceneAhead(village, save) !== null
    || noteWaiting(village, save) !== null
    || isAnybodyAfterAWord(village, save)
}

/**
 * Kerb day is worth waking up for, and it is nobody’s job: so the lie-in stops there, and if you would sooner turn over the
 * bed offers the rest of the week.
 */
const isWorthWakingFor = (village: Village, morning: Save) => onTheKerb(morning) !== null || hasSomethingOn(village, morning)

/** A morning from now, with what is on the printers done or further on, and whatever it puts in the notebook by itself. */
function morningOf(village: Village, save: Save, day: number): Save {
  const printed = runPrinters(village, save, (day - save.day) * FULL_DAY + DAY_STARTS - save.minute)
  return withNewJobs(village, { ...printed, day, minute: DAY_STARTS })
}

/**
 * The day the bed offers to sleep in until: the first morning with something on, and a week away at most. Nothing when it
 * has no lie-in to offer, because there is something on today, or because it is late and tomorrow is only the usual night
 * away. Asked every village minute, so it looks at each morning without playing through the nights: orders and whoever
 * helps with them never change who needs you.
 */
export function sleepsInUntil(village: Village, save: Save): number | null {
  const isTheLightWaiting = lit(village, save) && !seen('the-light')(village, save)
  if (isTheLightWaiting || isLastTramWaiting(village, save) || hasSomethingOn(village, save))
    return null
  const tomorrow = save.day + 1
  const last = save.day + village.rules.day.longestSleepIn
  let until = tomorrow
  while (until < last && !isWorthWakingFor(village, morningOf(village, save, until)))
    until++
  return save.minute >= BEDTIME && until === tomorrow ? null : until
}

/** Nobody needs you even then. It is only that it is kerb day. */
export function isOnlyKerbDay(village: Village, save: Save, until: number): boolean {
  const morning = morningOf(village, save, until)
  return onTheKerb(morning) !== null && !hasSomethingOn(village, morning)
}

/**
 * Sleeps in until then, night by night: prints finish, orders come and whoever helps gets on with it, exactly as if you had
 * sat on the bed until it was late enough each time. The very same save when the bed is not offering.
 */
export function sleepIn(village: Village, save: Save): Save {
  const until = sleepsInUntil(village, save) ?? save.day
  const nights = Array.from({ length: until - save.day })
  return nights.reduce<Save>(morning => sleep(village, passTime(village, morning, BEDTIME - morning.minute)), save)
}
