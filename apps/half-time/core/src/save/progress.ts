import type { Day } from '../days/types'
import type { Evening } from '../grid/evening'
import type { Report } from '../report/report'
import type { DayRecord, Result, Save } from './save'
import { addDays } from '@ld/utils/date/local-time'
import { FIRST_DAILY } from '../daily'
import { DAYS } from '../days'

const NEVER_PLAYED: DayRecord = { tries: 0 }

export function recordOf(save: Save, dayId: string): DayRecord {
  return save.days[dayId] ?? NEVER_PLAYED
}

/** Whether a day can be played: the first three are free, and the purchase opens the rest. */
export function isOpen(save: Save, day: Day): boolean {
  return day.isFree || save.unlocked
}

export function dayStarted(save: Save, dayId: string): Save {
  const record = recordOf(save, dayId)
  return { ...save, days: { ...save.days, [dayId]: { ...record, tries: record.tries + 1 } } }
}

export function resultOf({ won, townsLit, score }: Report): Result {
  return { won, townsLit, ...score }
}

/** More lights is better. With the same lights, fewer blackouts, then steadier, then cheaper. */
export function isBetter(result: Result, than: Result | undefined): boolean {
  if (!than)
    return true
  const differences = [
    result.won - than.won,
    than.blackouts - result.blackouts,
    result.steady - than.steady,
    than.cost - result.cost,
  ]
  return (differences.find(difference => difference !== 0) ?? 0) > 0
}

export function dayFinished(save: Save, dayId: string, report: Report): Save {
  const record = recordOf(save, dayId)
  const result = resultOf(report)
  const best = isBetter(result, record.best) ? result : record.best
  const leastCarbon = result.blackouts > 0
    ? record.leastCarbon
    : Math.min(result.carbon, record.leastCarbon ?? Number.POSITIVE_INFINITY)
  return {
    ...save,
    days: {
      ...save.days,
      [dayId]: { ...record, best, ...(leastCarbon === undefined ? {} : { leastCarbon }) },
    },
  }
}

/** Puts a daily grid down, so a phone call or a flat battery does not cost the only go. */
export function dailyPutDown(save: Save, date: string, evening: Evening): Save {
  if (save.dailies[date])
    return save
  return { ...save, underWay: { date, evening } }
}

/** There is one go at each daily grid, so a second result for the same date is ignored. */
export function dailyFinished(save: Save, date: string, report: Report, evening: Evening): Save {
  const { underWay, ...rest } = save
  const kept = underWay && underWay.date !== date ? { underWay } : {}
  if (save.dailies[date])
    return { ...rest, ...kept }
  const isNewest = !save.latest || date > save.latest.date
  return {
    ...rest,
    ...kept,
    dailies: { ...save.dailies, [date]: resultOf(report) },
    ...(isNewest ? { latest: { date, hertz: evening.diary.hertz, townsLost: evening.diary.townsLost } } : {}),
  }
}

/** Today's grid is free. One that was missed needs the purchase. Nobody can play tomorrow's. */
export function canPlayDaily(save: Save, date: string, today: string): boolean {
  if (save.dailies[date] || date < FIRST_DAILY || date > today)
    return false
  return date === today || save.unlocked || save.underWay?.date === date
}

/** Every daily grid that has gone by without being played, newest first. */
export function missedDailies(save: Save, today: string): string[] {
  const missed: string[] = []
  for (let date = addDays(today, -1); date >= FIRST_DAILY; date = addDays(date, -1)) {
    if (!save.dailies[date])
      missed.push(date)
  }
  return missed
}

/** The day that comes after this one. Nothing after the last. */
export function dayAfter(dayId: string): Day | undefined {
  const place = DAYS.findIndex(day => day.id === dayId)
  return place === -1 ? undefined : DAYS[place + 1]
}

/** The day after which the purchase is offered, once: the best of the free ones. */
export const OFFERED_AFTER = 'cup-final'

export function shouldOffer(save: Save, dayId: string): boolean {
  return dayId === OFFERED_AFTER && !save.unlocked && !save.offered
}
