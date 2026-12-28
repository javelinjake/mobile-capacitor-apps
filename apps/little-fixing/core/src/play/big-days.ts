import type { HowItWent } from '../rules/big-day'
import type { BigDayAt } from '../rules/big-day-prints'
import type { SetUp } from '../rules/big-day-set-ups'
import type { Reward } from '../rules/quests'
import type { AreaId, BigDaySoFar, Save, Village, Who } from '../rules/types'
import type { BigDayWords, Says } from '../story/big-days'
import type { Line } from '../story/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { clockWords } from '../clock'
import { placeAtTheBigDay } from '../places/big-days'
import { inASentence } from '../places/names'
import { whereIs } from '../places/people'
import { rooms } from '../places/rooms'
import { bigDayGifts, bigDayToDo, finishBigDay, hearFrom, hearOf, lastYearAt, overnight, recallToday } from '../rules/big-day'
import { bigDayFor, bigDaysSoon, broughtTo, halfDone, haveBeenTo, haveToldYou, isOverForYou, soFarWith } from '../rules/big-day-prints'
import { setUpOf } from '../rules/big-day-set-ups'
import { bigDays, isPutOffTo } from '../rules/big-days'
import { dayName, yearOf } from '../rules/calendar'
import { canGo } from '../rules/jobs'
import { cardWith } from '../rules/stamps-given'
import { canBeLeftOut, isStillOut } from '../rules/still-out'
import { isVillage, railcarIsGoing } from '../rules/villages'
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

/** What has been seen to, on a day that has something in more than one place: the first word of each entry in its `answer`. */
const seenTo = (answer = ''): string[] => answer.split(',').map(entry => entry.trim().split(' ')[0]!)
/** One of the things on a day like that, and you have seen to this one. */
const isDoneWith = (save: Save, day: string, thing: string) => setUpOf(day)?.isAllOver === true && soFarWith(save, day).year === yearOf(save.day) && seenTo(soFarWith(save, day).answer).includes(thing)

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
  const hasAsked = bigDayWords[id]!.toYou ? haveToldYou(save, id).includes(setUp.host) : half !== null
  // Nor are they there to say it, when you go straight to one of the others: Arthur is not in your kitchen.
  const isOutOfHearing = thing !== undefined && setUp.isAllOver === true && !isWithinEarshot(setUp, thing)
  return { save, says: hasAsked || isOutOfHearing ? [] : says, then: { kind: 'big-day', day: id, ...(thing ? { thing } : {}) } }
}

/** Whether the thing you went up to is in the same place as whoever runs the day. */
function isWithinEarshot({ comes, host, things }: SetUp, thing: string): boolean {
  const { room } = things.find(({ id }) => id === thing)!
  return comes.some(one => one.who === host && one.room === room)
}

/** Told about it in the two days before, once, by whoever you happen to talk to first. */
function news(save: Save, who: Who): Outcome | null {
  for (const { big: { id }, day } of bigDaysSoon(save)) {
    const words = bigDayWords[id]!.news[who]
    if (words && day !== save.day && soFarWith(save, id).heard !== yearOf(save.day))
      return { save: hearOf(save, id), says: words.map(entry => ({ who, words: datedFor(save, day, entry) })) }
  }
  return null
}

/**
 * How it went is never left to luck. The first person you talk to with something to say about yesterday’s says it, and so
 * does the first who remembers last year’s, in the two days before the next. After that it comes round among everything else.
 */
function recalls(save: Save, who: Who): Outcome | null {
  const tells = (id: string, words: string): Outcome => ({ save: recallToday(save, id), says: [{ who, words }] })
  const yesterday = bigDayFor(save, save.day - 1)?.big.id
  const [how] = aboutYesterday(save, who)
  if (yesterday && how && soFarWith(save, yesterday).recalled !== save.day)
    return tells(yesterday, how)
  for (const { big: { id, opens }, day } of bigDaysSoon(save)) {
    const { recalled } = soFarWith(save, id)
    const [last] = lastTime(save, id, who)
    const isYet = !haveBeenTo(save, id) && !(day === save.day && save.minute >= opens)
    if (last && isYet && (recalled === undefined || yearOf(recalled) !== yearOf(save.day)))
      return tells(id, last)
  }
  return null
}

/** What matters most about a big day to somebody you talk to: your part in it, when it is theirs to give you, what they have to say to you, that there is one, or how the last one went. */
export function talkBigDay(village: Village, save: Save, who: Who): Outcome | null {
  const now = bigDayToDo(save)
  return now?.setUp.host === who ? start(village, save, now) : toYou(village, save, who) ?? news(save, who) ?? recalls(save, who)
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

/** One that was put off was to have been on a day that has a name. Now it is tonight, or tomorrow to anybody still up. */
function datedFor(save: Save, day: number, words: string): string {
  if (!isPutOffTo(save, day))
    return words
  const [was, when] = [dayName(day - 1), day === save.day ? 'tonight' : 'tomorrow']
  return words.replaceAll(`on ${was}`, when).replaceAll(was, when).replace(/(?:^|[.!?] )t(?=onight|omorrow)/g, start => start.toUpperCase())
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
  const theirs = words.theirs?.[who]
  const isSeenTo = theirs !== undefined && isDoneWith(save, id, theirs.thing)
  if (isOverForYou(save, id))
    return theirs && !isSeenTo ? [...said(words.ends[soFarWith(save, id).went ?? '']?.after, who), theirs.left] : howItWent(save, words, id, 'after', who)
  if (isSeenTo)
    return said(words.after, who)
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

/** What somebody remembers of how you did last year, which is nothing if you were not there. */
function lastTime(save: Save, id: string, who: Who): string[] {
  const went = lastYearAt(save, id)?.went
  return said(went ? bigDayWords[id]!.ends[went]?.lastYear : undefined, who)
}

/** The two days before, and the morning of it. Anybody who remembers how you did last time says so as well. */
function aboutTheNext(save: Save, who: Who): string[] {
  return bigDaysSoon(save).flatMap(({ big: { id, opens }, day }) => {
    if (haveBeenTo(save, id) || (day === save.day && save.minute >= opens))
      return []
    return [...lastTime(save, id, who), ...said(bigDayWords[id]!.before, who).map(words => datedFor(save, day, words))]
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
  return now?.big.id === day && now.setUp.things.some(({ id, starts }) => id === thing && starts) && !isDoneWith(save, day, thing) ? now : null
}

export function pressBigDayThing(village: Village, save: Save, day: string, thing: string): Outcome {
  const now = startsHere(save, day, thing)
  if (now)
    return start(village, save, now, thing)
  const { before, after, stays } = bigDayWords[day]!.things[thing]!
  // Something that can be left out is only ever done with when you have seen to it, however the rest of the day went.
  const isDone = isDoneWith(save, day, thing) || (isOverForYou(save, day) && !(canBeLeftOut(day) && soFarWith(save, day).answer))
  return { save, says: tell(stays && isStillOut(save, day, thing) ? stays : isDone ? after : before) }
}

/** What you are given, in a line: "And from Mags, a spool of Silk." `before` is the save without it, for what is on Pat’s card. */
export function bigDayGiven(who: Who, gifts: readonly Reward[], before?: { village: Village, save: Save }): Line[] {
  if (gifts.length < 2)
    return gifts.flatMap(gift => given(who, gift, before ? cardWith(before.village, before.save, gift) : null))
  return tell(`And from ${who}, ${listOf(gifts)}.`)
}

/** "a spool of PLA, a spool of PETG and a spool of TPU". */
function listOf(gifts: readonly Reward[]): string {
  const names = gifts.map(giftName)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join('')
}

/** What there is to say about it before how it went: whatever its words read out of the save, and the words for its `answer`. */
function saysFirst(save: Save, id: string, { answer = '' }: HowItWent): readonly Line[] {
  const { first, answers } = bigDayWords[id] ?? {}
  return [...first?.(save) ?? [], ...answers?.[answer] ?? []]
}

/** Your part is over, however it went. `also` is anything else there is to say about it first, and a page that has said it already says so with an empty one. */
export function bigDayDone(village: Village, save: Save, id: string, how: HowItWent, also: readonly Line[] = saysFirst(save, id, how)): Outcome {
  const after = finishBigDay(village, save, id, how)
  if (after === save)
    return quietly(save)
  const { host, endsAt } = setUpOf(id)!
  const isGoingOn = endsAt && (!endsAt.onlyFor || endsAt.onlyFor === how.went) && canGo(save, rooms[endsAt.room].area)
  const says = [...also, ...bigDayWords[id]!.ends[how.went]!.says, ...bigDayGiven(host, bigDayGifts(village, save, id, how.went), { village, save })]
  return isGoingOn
    ? { save: after, says, to: { room: endsAt.room, at: { x: endsAt.at[0], y: endsAt.at[1] }, facing: endsAt.facing } }
    : { save: after, says }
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
  return after === save ? quietly(save) : { save: after, says: [...bigDayWords[id]!.left, ...bigDayGiven(setUp.host, bigDayGifts(village, save, id, how.went), { village, save })] }
}

/** There is a way there, and if that is down the line, there is a railcar still to go. */
const canSetOffFor = (save: Save, area: AreaId) => canGo(save, area) && (!isVillage(area) || railcarIsGoing(save))

/** For the line at the bottom: one that is on, with your part still to do, and where. */
export function toTheBigDay(village: Village, save: Save): Next | null {
  const now = bigDayToDo(save)
  if (!now)
    return null
  // On a day when everybody has something to say, it is whoever has not said it yet, once it has begun.
  const isGoingRound = haveToldYou(save, now.big.id).includes(now.setUp.host) && !halfDone(save, now.big.id)?.isOver
  const [next] = isGoingRound ? stillToHear(village, save) : []
  if (next)
    return { words: bigDayWords[now.big.id]!.toYou!.next, to: { who: next } }
  const { big: { id }, setUp: { host, things, isAllOver } } = now
  const { next: words, nextDownTheLine } = bigDayWords[id]!
  const first = things.find(({ id: thing, room, starts }) => starts && !isDoneWith(save, id, thing) && canSetOffFor(save, rooms[room].area))
  // With nothing left but to say so, that is what it says, or it would send you round looking for one more.
  if (!first)
    return { words: isAllOver ? `Tell ${host} how you got on` : words, to: { who: host } }
  return { words: isVillage(rooms[first.room].area) ? nextDownTheLine ?? words : words, to: { room: first.room, thing: `${id}-${first.id}` } }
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
  if (!today)
    return []
  const { morning, morningAfterTheLight = morning } = bigDayWords[today.big.id]!
  return tell(isPutOffTo(save, save.day) ? morningAfterTheLight : morning)
}

/** How it went, in a few words, for the calendar. Null when you never went, or not this year. */
export function bigDayInShort(save: Save, id: string): string | null {
  const { went } = soFarWith(save, id)
  return went && isOverForYou(save, id) ? bigDayWords[id]?.ends[went]?.inShort ?? null : null
}
