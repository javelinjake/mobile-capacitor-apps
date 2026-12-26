import type { HowItWent } from '../rules/big-day'
import type { BigDayAt } from '../rules/big-day-prints'
import type { Reward } from '../rules/quests'
import type { BigDaySoFar, Save, Village, Who } from '../rules/types'
import type { BigDayWords, Says } from '../story/big-days'
import type { Line } from '../story/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { clockWords } from '../clock'
import { inASentence } from '../places/names'
import { bigDayGifts, bigDayToDo, finishBigDay, hearOf, lastYearAt, overnight } from '../rules/big-day'
import { bigDayFor, bigDaySoon, broughtTo, halfDone, haveBeenTo, isOverForYou, soFarWith } from '../rules/big-day-prints'
import { setUpOf } from '../rules/big-day-set-ups'
import { bigDays } from '../rules/big-days'
import { yearOf } from '../rules/calendar'
import { bigDayWords } from '../story/big-days'
import { giftName, given } from '../story/quests/gifts'
import { LONGEST_LINE } from '../story/types'
import { tell } from './outcome'

/**
 * What a big day does when you talk to somebody, press A or finish your part. There is one of these for all of them: who
 * and what comes from `rules/big-days/`, the words from `story/big-days/`, and nothing here knows which day it is.
 */

const said = (says: Says | undefined, who: Who): string[] => [says?.[who] ?? []].flat()
const quietly = (save: Save): Outcome => ({ save, says: [] })

/** How it had gone when you were last at it. */
const asItStands = ({ went, place, answer }: BigDaySoFar): HowItWent => ({ went: went!, ...(place === undefined ? {} : { place }), ...(answer === undefined ? {} : { answer }) })

/** Starting your part, whichever way you came to it. */
function start(village: Village, save: Save, { big: { id }, setUp }: BigDayAt, thing?: string): Outcome {
  const half = halfDone(save, id)
  if (half?.isOver)
    return bigDayDone(village, save, id, asItStands(half))
  const { asks, brought, lent } = bigDayWords[id]!
  const says = [...asks, ...(broughtTo(save, id) ? brought : lent)]
  if (setUp.hasNoPage) {
    const { save: after, says: ends } = bigDayDone(village, save, id, { went: Object.keys(setUp.ends)[0]! })
    return { save: after, says: [...says, ...ends] }
  }
  // They have said all that already when you come back to one with something in more than one place.
  return { save, says: half ? [] : says, then: { kind: 'big-day', day: id, ...(thing ? { thing } : {}) } }
}

/** Told about it in the two days before, once, by whoever you happen to talk to first. */
function news(save: Save, who: Who): Outcome | null {
  const soon = bigDaySoon(save)
  if (!soon || soon.day === save.day || soFarWith(save, soon.big.id).heard === yearOf(save.day))
    return null
  const words = bigDayWords[soon.big.id]!.news[who]
  return words ? { save: hearOf(save, soon.big.id), says: words.map(entry => ({ who, words: entry })) } : null
}

/** What matters most about a big day to somebody you talk to: your part in it, when it is theirs to give you, or that there is one. */
export function talkBigDay(village: Village, save: Save, who: Who): Outcome | null {
  const now = bigDayToDo(save)
  return now?.setUp.host === who ? start(village, save, now) : news(save, who)
}

/** Everything somebody has to say about today’s, yesterday’s or the next one, which may be nothing. */
export function saysOfBigDays(save: Save, who: Who): string[] {
  return [...aboutToday(save, who), ...aboutYesterday(save, who), ...aboutTheNext(save, who)]
}

function aboutToday(save: Save, who: Who): string[] {
  const today = bigDayFor(save, save.day)
  if (!today)
    return []
  const { id, opens, closes } = today.big
  const words = bigDayWords[id]!
  if (isOverForYou(save, id))
    return howItWent(save, words, id, 'after', who)
  // Until it opens it is the next one, and those lines are the ones for it.
  if (save.minute < opens)
    return []
  return said(save.minute < closes ? words.during : words.missed, who)
}

function aboutYesterday(save: Save, who: Who): string[] {
  const yesterday = bigDayFor(save, save.day - 1)
  if (!yesterday)
    return []
  const { id } = yesterday.big
  return haveBeenTo(save, id, save.day - 1) ? howItWent(save, bigDayWords[id]!, id, 'nextDay', who) : said(bigDayWords[id]!.missed, who)
}

/** What they say about how you did comes round first. */
function howItWent(save: Save, words: BigDayWords, id: string, when: 'after' | 'nextDay', who: Who): string[] {
  return [...said(words.ends[soFarWith(save, id).went ?? '']?.[when], who), ...said(words[when], who)]
}

/** The two days before, and the morning of it. Anybody who remembers how you did last time says so as well. */
function aboutTheNext(save: Save, who: Who): string[] {
  const soon = bigDaySoon(save)
  if (!soon || haveBeenTo(save, soon.big.id) || (soon.day === save.day && save.minute >= soon.big.opens))
    return []
  const words = bigDayWords[soon.big.id]!
  const last = lastYearAt(save, soon.big.id)
  return [...said(last?.went ? words.ends[last.went]?.lastYear : undefined, who), ...said(words.before, who)]
}

/** What A does to something put out for a big day. */
export function bigDayThingLabel(save: Save, day: string, thing: string): string {
  const words = bigDayWords[day]!
  return startsHere(save, day, thing) ? words.starts : words.things[thing]!.label
}

/** This is what you start it with, and your part is still to do. */
function startsHere(save: Save, day: string, thing: string): BigDayAt | null {
  const now = bigDayToDo(save)
  return now?.big.id === day && now.setUp.things.some(({ id, starts }) => id === thing && starts) ? now : null
}

export function pressBigDayThing(village: Village, save: Save, day: string, thing: string): Outcome {
  const now = startsHere(save, day, thing)
  if (now)
    return start(village, save, now, thing)
  const { before, after } = bigDayWords[day]!.things[thing]!
  return { save, says: tell(isOverForYou(save, day) ? after : before) }
}

/** What you are given, in a line: "And from Mags, a spool of Silk." */
export function bigDayGiven(who: Who, gifts: readonly Reward[]): Line[] {
  if (gifts.length < 2)
    return gifts.flatMap(gift => given(who, gift))
  return tell(`And from ${who}, ${listOf(gifts)}.`)
}

/** "a spool of PLA, a spool of PETG and a spool of TPU". */
function listOf(gifts: readonly Reward[]): string {
  const names = gifts.map(giftName)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('')
}

/** Your part is over, however it went. `also` is anything else there is to say about it first: unless the page says, the words for its `answer`. */
export function bigDayDone(village: Village, save: Save, id: string, how: HowItWent, also: readonly Line[] = bigDayWords[id]?.answers?.[how.answer ?? ''] ?? []): Outcome {
  const after = finishBigDay(village, save, id, how)
  if (after === save)
    return quietly(save)
  return { save: after, says: [...also, ...bigDayWords[id]!.ends[how.went]!.says, ...bigDayGiven(setUpOf(id)!.host, bigDayGifts(village, save, id, how.went))] }
}

/**
 * You shut the page. If you had not done anything yet, it is all still there for you. If you had, that was your part, and
 * it ends kindly with whatever it had come to. If there was nothing left to do but hear how it went, you hear it. One with
 * something in more than one place carries on.
 */
export function bigDayLeft(village: Village, save: Save, id: string): Outcome {
  const half = halfDone(save, id)
  const setUp = setUpOf(id)
  if (!half || !setUp)
    return quietly(save)
  const how = asItStands(half)
  if (half.isOver)
    return bigDayDone(village, save, id, how)
  const after = setUp.isAllOver ? save : finishBigDay(village, save, id, how, true)
  return after === save ? quietly(save) : { save: after, says: [...bigDayWords[id]!.left, ...bigDayGiven(setUp.host, bigDayGifts(village, save, id, how.went))] }
}

/** For the line at the bottom: one that is on, with your part still to do, and where. */
export function toTheBigDay(save: Save): Next | null {
  const now = bigDayToDo(save)
  if (!now)
    return null
  const { big: { id }, setUp: { host, things } } = now
  const first = things.find(({ starts }) => starts)
  return { words: bigDayWords[id]!.next, to: first ? { room: first.room, thing: `${id}-${first.id}` } : { who: host } }
}

/** One later today, for when there is nothing else to say. */
export function bigDayLater(save: Save): Next | null {
  const today = bigDayFor(save, save.day)
  return today && save.minute < today.big.opens ? { words: `${today.big.name} is at ${clockWords(today.big.opens)}`, to: null } : null
}

/** One you never quite finished is over in the morning. It ended kindly without you, and what there was for it is there when you wake up. */
export function bigDayOvernight(village: Village, save: Save): Outcome {
  const came = overnight(village, save)
  if (!came)
    return quietly(save)
  const { name } = bigDays.find(({ id }) => id === came.id)!
  if (came.gifts.length === 0)
    return { save: came.save, says: tell(`${name} finished without you, and nobody minded.`) }
  // One box, because a morning only has three. What it was from is the first thing to go.
  const kept = `${setUpOf(came.id)!.host} kept you ${listOf(came.gifts)}`
  const from = `${kept}, from ${inASentence(name)}.`
  return { save: came.save, says: tell(from.length > LONGEST_LINE ? `${kept}.` : from) }
}

/** As you wake up on the day of one. */
export function bigDayMorning(save: Save): Line[] {
  const today = bigDayFor(save, save.day)
  return today ? tell(bigDayWords[today.big.id]!.morning) : []
}

/** How it went, in a few words, for the calendar. Null when you never went, or not this year. */
export function bigDayInShort(save: Save, id: string): string | null {
  const { went } = soFarWith(save, id)
  return went && isOverForYou(save, id) ? bigDayWords[id]?.ends[went]?.inShort ?? null : null
}
