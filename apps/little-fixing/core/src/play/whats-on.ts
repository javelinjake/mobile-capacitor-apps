import type { BigDay } from '../rules/big-days'
import type { Month } from '../rules/calendar'
import type { AreaId, Save, Village, Who } from '../rules/types'
import { rooms } from '../places/rooms'
import { bigDayOn, bigDays } from '../rules/big-days'
import { DAY_STARTS, DAYS_IN_A_MONTH, firstOfTheMonth, isFriday, isSaturday, monthOf, MONTHS, yearOf } from '../rules/calendar'
import { everyPart, isDone } from '../rules/items'
import { canGo } from '../rules/jobs'
import { hasStall } from '../rules/printing'
import { STALL_CLOSES } from '../rules/stall'
import { isUnsigned } from '../story/parts'
import { whoElse } from './glance'
import { sleepsInUntil } from './sleeping-in'

/**
 * What a day holds, for the calendar in the notebook: what you did, on one that is over, and what is down for one that is
 * not. Only what somebody in the village could know. When a print will crack or who will ask next is nobody's to say.
 */

/** Why you could not walk there today: the way in is still broken, or it is past the tram. */
export type NoWay = 'broken' | 'ticket'

export type OnADay
  /** What went in that day, by part. */
  = | { kind: 'mended', parts: string[] }
  /** Today: the jobs in your notebook, whoever is after a word, and a day with nothing in it at all. */
    | { kind: 'to-mend', count: number }
    | { kind: 'after-a-word', who: Who[] }
    | { kind: 'quiet', until: number }
    | { kind: 'big-day', big: BigDay, noWay: NoWay | null, isOver: boolean, youWent: boolean }
    | { kind: 'stall', isOver: boolean, inTheBox: number }
    | { kind: 'market' }
  /** Filament you ordered. `isHere` once it is on your step. */
    | { kind: 'parcel', count: number, isHere: boolean, minute: number }
  /** The first day a place can open: when whoever has the way in will talk about it. What it needs only once they have asked for it. */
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

/** You were at this year’s. */
const wentTo = (save: Save, { id }: BigDay, day: number) => save.bigDays[id]?.year === yearOf(day)

function bigDay(save: Save, day: number): OnADay[] {
  const big = bigDayOn(day)
  if (!big)
    return []
  const isOver = day < save.day || (day === save.day && save.minute >= big.closes)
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
  const isHere = (due: { day: number, minute?: number }) => due.day < save.day || (due.day === save.day && (due.minute ?? DAY_STARTS) <= save.minute)
  const waiting = day === save.day ? save.deliveries.filter(isHere) : []
  const coming = save.deliveries.filter(due => due.day === day && !isHere(due))
  return [
    ...(waiting.length > 0 ? [{ kind: 'parcel' as const, count: waiting.length, isHere: true, minute: DAY_STARTS }] : []),
    ...(coming.length > 0 ? [{ kind: 'parcel' as const, count: coming.length, isHere: false, minute: Math.min(...coming.map(({ minute = DAY_STARTS }) => minute)) }] : []),
  ]
}

function market(save: Save, day: number): OnADay[] {
  return day >= save.day && isFriday(day) && save.fitted['lantern-clips'] ? [{ kind: 'market' }] : []
}

function stall(save: Save, day: number): OnADay[] {
  const hasBeen = save.lastStall === day
  if (!hasBeen && (day < save.day || !isSaturday(day) || !hasStall(save)))
    return []
  const isOver = hasBeen || (day === save.day && save.minute >= STALL_CLOSES)
  return [{ kind: 'stall', isOver, inTheBox: Object.values(save.stock).reduce((sum, count) => sum + count, 0) }]
}

function mended(village: Village, save: Save, day: number): OnADay[] {
  const parts = everyPart(village).map(({ id }) => id).filter(id => save.fitted[id]?.day === day && isDone(village, save, id))
  return parts.length > 0 ? [{ kind: 'mended', parts }] : []
}

/** What is waiting for you now, or how long nothing is. */
function today(village: Village, save: Save): OnADay[] {
  const who = whoElse(village, save)
  const until = sleepsInUntil(village, save)
  return [
    ...(save.asked.length > 0 ? [{ kind: 'to-mend' as const, count: save.asked.length }] : []),
    ...(who.length > 0 ? [{ kind: 'after-a-word' as const, who }] : []),
    ...(until ? [{ kind: 'quiet' as const, until }] : []),
  ]
}

/** Everything a day holds, the thing you would most want to know first. */
export function whatsOn(village: Village, save: Save, day: number): OnADay[] {
  return [
    ...bigDay(save, day),
    ...places(village, save, day),
    ...parcels(save, day),
    ...market(save, day),
    ...stall(save, day),
    ...(day === save.day ? today(village, save) : []),
    ...mended(village, save, day),
  ]
}

/** The next day with something down for it, for one with nothing. As far as the page goes, and never one that is over. */
export function nextWithSomethingOn(village: Village, save: Save, day: number): { day: number, first: OnADay } | null {
  for (const later of daysOnThePage(save)) {
    const [first] = later > Math.max(day, save.day) ? whatsOn(village, save, later) : []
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
