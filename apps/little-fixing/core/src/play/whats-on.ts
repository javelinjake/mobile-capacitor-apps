import type { RoomId } from '../places/types'
import type { BigDay } from '../rules/big-days'
import type { Month } from '../rules/calendar'
import type { Regular } from '../rules/rewards'
import type { Pitch } from '../rules/stall'
import type { AreaId, Save, Village, Who } from '../rules/types'
import { rooms } from '../places/rooms'
import { closesForYou, isOverForYou } from '../rules/big-day-prints'
import { bigDayIn, bigDays } from '../rules/big-days'
import { DAY_STARTS, dayName, DAYS_IN_A_MONTH, firstOfTheMonth, isFriday, isSaturday, monthOf, MONTHS, yearOf } from '../rules/calendar'
import { onTheStep, onTheWay } from '../rules/deliveries'
import { everyPart, isDone } from '../rules/items'
import { canGo } from '../rules/jobs'
import { isKerbDay } from '../rules/kerb'
import { unread } from '../rules/letters'
import { BOAT_IN, hasMetMerrin, isWaitingForTheBoat, messageWaiting } from '../rules/other-light'
import { partyDay } from '../rules/party'
import { questOf, underWay } from '../rules/quests'
import { PARTY_OPENS, regularsFor } from '../rules/rewards'
import { smallThingDoneOn, smallThingToday } from '../rules/small-things'
import { pitchToday } from '../rules/stall'
import { isUnsigned } from '../story/parts'
import { isDownTheLine } from './down-the-line'
import { whoElse } from './glance'
import { repairsIn } from './guide'
import { isOnlyKerbDay, sleepsInUntil } from './sleeping-in'
import { isAnythingWaiting } from './talk'

/**
 * What a day holds, for the calendar in the notebook: what you did, on one that is over, and what is down for one that is
 * not. Only what somebody in the village could know. When a print will crack or who will ask next is nobody's to say.
 */

/** Why you could not walk there today: the way in is still broken, or it is past the tram. */
export type NoWay = 'broken' | 'ticket'

export type OnADay
  /** What went in that day, by part. */
  = | { kind: 'mended', parts: string[] }
  /** The same for a side quest. Nothing was broken, so nobody calls it mending. */
    | { kind: 'made', part: string, quest: string }
  /** Today: what is in your notebook, whoever is after a word, and a day with nothing in it at all. */
    | { kind: 'to-mend', count: number }
  /** The side quests you have said yes to, by their ids. */
    | { kind: 'quests', going: string[] }
  /** Kerb day: something is outside somebody’s door, or was until you took it home. */
    | { kind: 'kerb', youTookIt: boolean }
  /** Something small, from January to March, and nobody’s job. */
    | { kind: 'small', id: string, isDone: boolean }
    | { kind: 'after-a-word', who: Who[] }
  /** `keeps` when somebody has a side quest to ask about that you have told them can wait, or there are orders to print. */
    | { kind: 'quiet', until: number, keeps?: true, isKerbDay?: true }
    | { kind: 'big-day', big: BigDay, noWay: NoWay | null, isOver: boolean, youWent: boolean }
  /** Your own, on the pier or in a village, and when it is open. */
    | { kind: 'stall', pitch: Pitch, isOver: boolean, inTheBox: number }
    | { kind: 'market' }
  /** Filament you ordered. `isHere` once it is on your step. */
    | { kind: 'parcel', count: number, isHere: boolean, minute: number }
  /** Something somebody leaves on your step on the same day every week. */
    | { kind: 'regular', regular: Regular }
  /** Everybody is coming round. */
    | { kind: 'party', minute: number }
  /** The first day a place can open: when whoever has the way in will talk about it. What it needs only once they have asked for it. */
  /** On the mat, and nobody has read them. */
    | { kind: 'letters', count: number }
  /** The light across the water has something new to say. */
    | { kind: 'light' }
  /** A boat from the Skerry: the first one, or Merrin on a Friday. */
    | { kind: 'boat', isFirst: boolean }
    | { kind: 'place', area: AreaId, who: Who, needs: string | null, needsTicket: boolean }

/** The two months on the page: this one and the next. */
export const DAYS_ON_THE_PAGE = 2 * DAYS_IN_A_MONTH
export const daysOnThePage = ({ day }: Pick<Save, 'day'>): number[] => Array.from({ length: DAYS_ON_THE_PAGE }, (_, index) => firstOfTheMonth(day) + index)

function noWayTo(save: Save, area: AreaId): NoWay | null {
  if (canGo(save, area))
    return null
  // Nobody mentions a ticket until there is a tram to use it on.
  return save.open.includes(area) && save.fitted['tram-lever'] ? 'ticket' : 'broken'
}

/** You were at this year’s, and there is no more of it to do. */
const wentTo = (save: Save, { id }: BigDay, day: number) => day === save.day ? isOverForYou(save, id) : save.bigDays[id]?.year === yearOf(day)

function bigDay(save: Save, day: number): OnADay[] {
  const big = bigDayIn(save, day)
  if (!big)
    return []
  const isOver = day < save.day || (day === save.day && save.minute >= closesForYou(save, big))
  return [{ kind: 'big-day', big, noWay: noWayTo(save, rooms[big.room].area), isOver, youWent: wentTo(save, big, day) }]
}

/** Only a place whose gate you can walk up to and wonder about. Nobody could write down the small door at the back of the works: not until there is a note. */
function places(village: Village, save: Save, day: number): OnADay[] {
  if (day < save.day)
    return []
  const isSecret = (id: string) => isUnsigned(save, id) && !save.asked.includes(id)
  return village.parts
    .filter(({ id, opens, from, area }) => opens && from === day && !save.open.includes(opens) && canGo(save, area) && !isSecret(id))
    .map(({ id, opens, who }) => ({ kind: 'place', area: opens!, who, needs: save.asked.includes(id) ? id : null, needsTicket: noWayTo({ ...save, open: [...save.open, opens!] }, opens!) === 'ticket' }))
}

function parcels(save: Save, day: number): OnADay[] {
  // One you have not opened yet waits on the step, however many days ago it came.
  const waiting = day === save.day ? onTheStep(save) : []
  const coming = onTheWay(save).filter(due => due.day === day)
  return [
    ...(waiting.length > 0 ? [{ kind: 'parcel' as const, count: waiting.length, isHere: true, minute: DAY_STARTS }] : []),
    // Pat's van is first thing and the cable car is in the evening, so one of each is two things to look forward to.
    ...[...new Set(coming.map(({ minute }) => minute ?? DAY_STARTS))].map(minute => ({ kind: 'parcel' as const, count: coming.filter(due => (due.minute ?? DAY_STARTS) === minute).length, isHere: false, minute })),
  ]
}

/** The day it comes there is a parcel on the step, and that says so by itself. */
function regulars(save: Save, day: number): OnADay[] {
  return day > save.day ? regularsFor(save).filter(regular => regular.day === dayName(day)).map(regular => ({ kind: 'regular', regular })) : []
}

const party = (save: Save, day: number): OnADay[] => day === partyDay(save) ? [{ kind: 'party', minute: PARTY_OPENS }] : []

function market(save: Save, day: number): OnADay[] {
  return day >= save.day && isFriday(day) && save.fitted['lantern-clips'] ? [{ kind: 'market' }] : []
}

function stall(save: Save, day: number): OnADay[] {
  const hasBeen = save.lastStall === day
  const pitch = pitchToday({ ...save, day })
  if (!pitch || (day < save.day && !hasBeen))
    return []
  const isOver = hasBeen || (day === save.day && save.minute >= pitch.closes)
  return [{ kind: 'stall', pitch, isOver, inTheBox: Object.values(save.stock).reduce((sum, count) => sum + count, 0) }]
}

/** The one after you have made what it is coming for. And then every Friday. */
function boat(save: Save, day: number): OnADay[] {
  if (hasMetMerrin(save))
    return day >= save.day && isFriday(day) ? [{ kind: 'boat', isFirst: false }] : []
  const isDue = isWaitingForTheBoat(save) && day > save.day && day - save.day <= DAYS_IN_A_MONTH && isSaturday(day)
  return isDue || (save.seen.includes(BOAT_IN) && day === save.day) ? [{ kind: 'boat', isFirst: true }] : []
}

/** On the day itself, only on this side of the line: nobody down there puts anything out, and it is no use hearing about it. */
function kerb(save: Save, day: number, here: RoomId | null): OnADay[] {
  const youTookIt = save.apart.kerbDay === day
  if (day === save.day && !youTookIt && isDownTheLine(here))
    return []
  return youTookIt || (day >= save.day && isKerbDay(save, day)) ? [{ kind: 'kerb', youTookIt }] : []
}

/** Today’s, and what you did on a day that is over. What tomorrow’s will be is nobody’s to say. */
function small(save: Save, day: number): OnADay[] {
  const done = smallThingDoneOn(save, day)
  const id = done?.id ?? (day === save.day ? smallThingToday(save)?.id : undefined)
  return id ? [{ kind: 'small', id, isDone: done !== null }] : []
}

function mended(village: Village, save: Save, day: number): OnADay[] {
  const wentIn = everyPart(village).filter(({ id }) => save.fitted[id]?.day === day && isDone(village, save, id))
  const parts = wentIn.filter(({ id }) => !questOf(village, id)).map(({ id }) => id)
  return [
    ...(parts.length > 0 ? [{ kind: 'mended' as const, parts }] : []),
    ...wentIn.flatMap(({ id }) => {
      const quest = questOf(village, id)
      return quest ? [{ kind: 'made' as const, part: id, quest: quest.id }] : []
    }),
  ]
}

/** What is waiting for you now, or how long nothing is. */
function today(village: Village, save: Save, here: RoomId | null): OnADay[] {
  const who = whoElse(village, save, here)
  const until = sleepsInUntil(village, save)
  const repairs = repairsIn(village, save)
  const post = unread(save).length
  const going = underWay(village, save).map(({ id }) => id)
  return [
    ...(repairs.length > 0 ? [{ kind: 'to-mend' as const, count: repairs.length }] : []),
    ...(post > 0 ? [{ kind: 'letters' as const, count: post }] : []),
    ...(messageWaiting(save) ? [{ kind: 'light' as const }] : []),
    ...(going.length > 0 ? [{ kind: 'quests' as const, going }] : []),
    ...(who.length > 0 ? [{ kind: 'after-a-word' as const, who }] : []),
    ...(until ? [{ kind: 'quiet' as const, until, ...(isAnythingWaiting(village, save, here) ? { keeps: true as const } : {}), ...(isOnlyKerbDay(village, save, until) ? { isKerbDay: true as const } : {}) }] : []),
  ]
}

/** Everything a day holds, the thing you would most want to know first. `here` is the room you are in, for who is after a word: nothing means home. */
export function whatsOn(village: Village, save: Save, day: number, here: RoomId | null = null): OnADay[] {
  return [
    ...bigDay(save, day),
    ...party(save, day),
    ...boat(save, day),
    ...places(village, save, day),
    ...parcels(save, day),
    ...regulars(save, day),
    ...market(save, day),
    ...stall(save, day),
    ...kerb(save, day, here),
    ...small(save, day),
    ...(day === save.day ? today(village, save, here) : []),
    ...mended(village, save, day),
  ]
}

/**
 * The next day with something down for it, for one with nothing, and never one that is over. It looks a month past the end
 * of the page, so that the last days on it have something to look forward to as well: every month has a big day.
 */
export function nextWithSomethingOn(village: Village, save: Save, day: number): { day: number, first: OnADay } | null {
  const end = firstOfTheMonth(save.day) + DAYS_ON_THE_PAGE + DAYS_IN_A_MONTH
  for (let later = Math.max(day, save.day) + 1; later < end; later++) {
    const [first] = whatsOn(village, save, later)
    if (first)
      return { day: later, first }
  }
  return null
}

export interface MonthSoFar {
  month: Month
  isNow: boolean
  /** It has been and gone, this year. */
  isOver: boolean
  /** The big days in it that you went to this year. */
  youWentTo: BigDay[]
}

/** The twelve months of this year, May to April. */
export function yearSoFar(save: Save): MonthSoFar[] {
  const now = MONTHS.indexOf(monthOf(save.day))
  return MONTHS.map((month, index) => ({
    month,
    isNow: index === now,
    isOver: index < now,
    youWentTo: bigDays.filter(big => big.month === month && wentTo(save, big, save.day)),
  }))
}
