import type { Day, Evening, Report, Save } from '@ld/half-time-core'
import { TOWNS } from '@ld/half-time-core'
import { dateName } from '@/lib/clock'
import { findDaily, isDaily } from '@/lib/days'

/** Everything on the share picture. */
export interface Boast {
  /** The day it is about: a date for a daily grid, or a name. */
  about: string
  title: string
  /** The frequency line, which is different for everyone. */
  hertz: readonly number[]
  won: number
  steady: number
  line: string
}

const COUNTS = ['', '', '', 'three', 'four', 'five', 'six']

/** "Sorry, Urnley.", to whoever sat in the dark. */
export function sorryWords(townsLost: readonly number[]): string {
  const names = townsLost.map(town => TOWNS[town]!)
  if (names.length === 0)
    return 'Nobody noticed.'
  return names.length < 3 ? `Sorry, ${names.join(' and ')}.` : `Sorry, all ${COUNTS[names.length]} of you.`
}

const titleFor = (townsLit: number) => `I kept ${townsLit} of ${TOWNS.length} towns lit`

/** The picture for a go that has just finished. */
export function boastOf(day: Day, evening: Evening, report: Report): Boast {
  const headline = isDaily(day.id) ? findDaily(day.id)!.headline : undefined
  const sorry = sorryWords(evening.diary.townsLost)
  return {
    about: isDaily(day.id) ? dateName(day.id) : day.name,
    title: titleFor(report.townsLit),
    hertz: evening.diary.hertz,
    won: report.won,
    steady: report.score.steady,
    line: headline ? `${headline}. ${sorry}` : sorry,
  }
}

/** The picture for the newest daily grid, from the save. Nothing if that one has not been played. */
export function boastFromSave(save: Save, date: string): Boast | undefined {
  const result = save.dailies[date]
  const day = findDaily(date)
  if (!result || !day)
    return undefined
  const isKept = save.latest?.date === date
  return {
    about: dateName(date),
    title: titleFor(result.townsLit),
    hertz: isKept ? save.latest!.hertz : [],
    won: result.won,
    steady: result.steady,
    line: isKept ? `${day.headline}. ${sorryWords(save.latest!.townsLost)}` : `${day.headline}.`,
  }
}
