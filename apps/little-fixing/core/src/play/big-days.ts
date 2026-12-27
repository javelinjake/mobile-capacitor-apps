import type { HowItWent } from '../rules/big-day'
import type { BigDayAt } from '../rules/big-day-prints'
import type { Reward } from '../rules/quests'
import type { Save, Village, Who } from '../rules/types'
import type { BigDayWords, Says } from '../story/big-days'
import type { Line } from '../story/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { clockWords } from '../clock'
import { placeAtTheBigDay } from '../places/big-days'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { bigDayGifts, bigDayToDo, finishBigDay, hearFrom, hearOf, lastYearAt, overnight } from '../rules/big-day'
import { bigDayFor, bigDaysSoon, broughtTo, haveBeenTo, haveToldYou, soFarWith } from '../rules/big-day-prints'
import { setUpOf } from '../rules/big-day-set-ups'
import { yearOf } from '../rules/calendar'
import { canGo } from '../rules/jobs'
import { bigDayWords } from '../story/big-days'
import { giftName, given } from '../story/quests/gifts'
import { tell } from './outcome'

/**
 * What a big day does when you talk to somebody, press A or finish your part. There is one of these for all of them: who
 * and what comes from `rules/big-days/`, the words from `story/big-days/`, and nothing here knows which day it is.
 */

const said = (says: Says | undefined, who: Who): string[] => [says?.[who] ?? []].flat()
const quietly = (save: Save): Outcome => ({ save, says: [] })

/** Starting your part, whichever way you came to it. */
function start(village: Village, save: Save, { big: { id }, setUp }: BigDayAt, thing?: string): Outcome {
  const { asks, brought, lent } = bigDayWords[id]!
  const says = [...asks, ...(broughtTo(save, id) ? brought : lent)]
  if (setUp.hasNoPage) {
    const { save: after, says: ends } = bigDayDone(village, save, id, { went: Object.keys(setUp.ends)[0]! })
    return { save: after, says: [...says, ...ends] }
  }
  // They have said all that already when you come back to one with something in more than one place.
  const hasAsked = bigDayWords[id]!.toYou ? haveToldYou(save, id).includes(setUp.host) : soFarWith(save, id).isGoing
  return { save, says: hasAsked ? [] : says, then: { kind: 'big-day', day: id, ...(thing ? { thing } : {}) } }
}

/** Told about it in the two days before, once, by whoever you happen to talk to first. */
function news(save: Save, who: Who): Outcome | null {
  for (const { big: { id }, day } of bigDaysSoon(save)) {
    const words = bigDayWords[id]!.news[who]
    if (words && day !== save.day && soFarWith(save, id).heard !== yearOf(save.day))
      return { save: hearOf(save, id), says: words.map(entry => ({ who, words: entry })) }
  }
  return null
}

/** What matters most about a big day to somebody you talk to: your part in it, when it is theirs to give you, what they have to say to you, or that there is one. */
export function talkBigDay(village: Village, save: Save, who: Who): Outcome | null {
  const now = bigDayToDo(save)
  return now?.setUp.host === who ? start(village, save, now) : toYou(village, save, who) ?? news(save, who)
}

/** Today’s, if it is one where everybody has something to say to you, and somebody who has not said it yet. */
function hasToSay(village: Village, save: Save, who: Who): { id: string, words: string } | null {
  const today = bigDayFor(save, save.day)
  const says = today && bigDayWords[today.big.id]!.toYou?.says
  if (!says || save.minute < today.big.opens || haveToldYou(save, today.big.id).includes(who) || !placeAtTheBigDay(save, who, room => canGo(save, rooms[room].area)))
    return null
  const words = says(village, save, who)
  return words ? { id: today.big.id, words } : null
}

/** Once each, and it is written down who has. */
function toYou(village: Village, save: Save, who: Who): Outcome | null {
  const found = hasToSay(village, save, who)
  return found && { save: hearFrom(save, found.id, who, bigDayWords[found.id]!.toYou!.about(village, save, who)), says: [{ who, words: found.words }] }
}

/** Everybody out there tonight who still has something to say to you. On most days there is no such thing. */
export function stillToHear(village: Village, save: Save): Who[] {
  const today = bigDayFor(save, save.day)
  if (!today || !bigDayWords[today.big.id]!.toYou)
    return []
  const guests = [...new Set(today.setUp.comes.map(({ who }) => who))]
  return guests.filter(who => who !== today.setUp.host && hasToSay(village, save, who) && isAbout(village, save, who))
}

function isAbout(village: Village, save: Save, who: Who): boolean {
  const place = whereIs(village, save, who)
  return place !== null && canGo(save, rooms[place.room].area)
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
  if (haveBeenTo(save, id))
    return howItWent(save, words, id, 'after', who)
  // Until it opens it is the next one, and those lines are the ones for it.
  if (save.minute < opens)
    return []
  return said(save.minute < closes || soFarWith(save, id).isGoing ? words.during : words.missed, who)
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
  return bigDaysSoon(save).flatMap(({ big: { id, opens }, day }) => {
    if (haveBeenTo(save, id) || (day === save.day && save.minute >= opens))
      return []
    const words = bigDayWords[id]!
    const last = lastYearAt(save, id)
    return [...said(last?.went ? words.ends[last.went]?.lastYear : undefined, who), ...said(words.before, who)]
  })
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
  return { save, says: tell(haveBeenTo(save, day) ? after : before) }
}

/** What you are given, in a line: "And from Mags, a spool of Silk." */
export function bigDayGiven(who: Who, gifts: readonly Reward[]): Line[] {
  if (gifts.length < 2)
    return gifts.flatMap(gift => given(who, gift))
  const names = gifts.map(giftName)
  return tell(`And from ${who}, ${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`)
}

/** Your part is over, however it went. `also` is anything the game itself has to say about it first. */
export function bigDayDone(village: Village, save: Save, id: string, how: HowItWent, also: readonly Line[] = []): Outcome {
  const after = finishBigDay(village, save, id, how)
  if (after === save)
    return quietly(save)
  const { host, endsAt } = setUpOf(id)!
  const isGoingOn = endsAt && (!endsAt.onlyFor || endsAt.onlyFor === how.went) && canGo(save, rooms[endsAt.room].area)
  const says = [...also, ...bigDayWords[id]!.ends[how.went]!.says, ...bigDayGiven(host, bigDayGifts(village, save, id, how.went))]
  return isGoingOn
    ? { save: after, says, to: { room: endsAt.room, at: { x: endsAt.at[0], y: endsAt.at[1] }, facing: endsAt.facing } }
    : { save: after, says }
}

/**
 * You shut the page. If you had not done anything yet, it is all still there for you. If you had, that was your part, and
 * it ends kindly with whatever it had come to. One with something in more than one place carries on.
 */
export function bigDayLeft(village: Village, save: Save, id: string): Outcome {
  const { went, place, answer, isGoing } = soFarWith(save, id)
  const setUp = setUpOf(id)
  if (!isGoing || !went || !setUp || setUp.isAllOver)
    return quietly(save)
  const after = finishBigDay(village, save, id, { went, ...(place === undefined ? {} : { place }), ...(answer === undefined ? {} : { answer }) }, true)
  return after === save ? quietly(save) : { save: after, says: [...bigDayWords[id]!.left, ...bigDayGiven(setUp.host, bigDayGifts(village, save, id, went))] }
}

/** For the line at the bottom: one that is on, with your part still to do, and where. */
export function toTheBigDay(village: Village, save: Save): Next | null {
  const now = bigDayToDo(save)
  if (!now)
    return null
  // On a day when everybody has something to say, it is whoever has not said it yet, once it has begun.
  const [next] = haveToldYou(save, now.big.id).includes(now.setUp.host) ? stillToHear(village, save) : []
  if (next)
    return { words: bigDayWords[now.big.id]!.toYou!.next, to: { who: next } }
  const { big: { id }, setUp: { host, things } } = now
  const first = things.find(({ starts }) => starts)
  return { words: bigDayWords[id]!.next, to: first ? { room: first.room, thing: `${id}-${first.id}` } : { who: host } }
}

/** One later today, for when there is nothing else to say. */
export function bigDayLater(save: Save): Next | null {
  const today = bigDayFor(save, save.day)
  return today && save.minute < today.big.opens ? { words: `${today.big.name} is at ${clockWords(today.big.opens)}`, to: null } : null
}

/** One you never quite finished is over in the morning, and what there was for it is there when you wake up. */
export function bigDayOvernight(village: Village, save: Save): Outcome {
  const came = overnight(village, save)
  return came ? { save: came.save, says: bigDayGiven(setUpOf(came.id)!.host, came.gifts) } : quietly(save)
}

/** As you wake up on the day of one. */
export function bigDayMorning(save: Save): Line[] {
  const today = bigDayFor(save, save.day)
  return today ? tell(bigDayWords[today.big.id]!.morning) : []
}

/** How it went, in a few words, for the calendar. Null when you never went, or not this year. */
export function bigDayInShort(save: Save, id: string): string | null {
  const { went } = soFarWith(save, id)
  return went && haveBeenTo(save, id) ? bigDayWords[id]?.ends[went]?.inShort ?? null : null
}
