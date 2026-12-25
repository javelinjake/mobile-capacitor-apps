import type { DailyRecord, Hands, MateTime, Save } from './save'
import type { Ending } from './times'
import { addDays, isDayKey } from '@ld/utils/date/local-time'
import { bestPossible, DAILY_VERSION, dailyGo, FIRST_DAILY } from '../rules/go'
import { LONGEST_NAME } from './save'
import { handsOf, rememberEnding, totalOf } from './times'

export type DailyState = 'ready' | 'done' | 'locked'

export function dailyState(save: Save, date: string, today: string): DailyState {
  if (save.dailies[date])
    return 'done'
  const isOpen = isDayKey(date) && date >= FIRST_DAILY && date <= today && (date === today || save.unlocked)
  return isOpen ? 'ready' : 'locked'
}

/** Every day so far, newest first, without today. */
export function pastDailies(today: string): string[] {
  const dates: string[] = []
  for (let date = addDays(today, -1); date >= FIRST_DAILY; date = addDays(date, -1))
    dates.push(date)
  return dates
}

/** Writes the go down before it is played, so closing the game does not buy another. */
export function dailyStarted(save: Save, date: string): Save {
  return save.dailies[date] ? save : { ...save, dailies: { ...save.dailies, [date]: { made: DAILY_VERSION, hands: handsOf(save) } } }
}

const isUnfinished = ({ parts, lost }: DailyRecord) => !parts && !lost

/** Puts what happened beside the go that was started. A day has one result, whatever turns up later. */
export function dailyFinished(save: Save, date: string, ending: Ending): Save {
  const record = save.dailies[date]
  if (!record || !isUnfinished(record))
    return save
  return rememberEnding({ ...save, dailies: { ...save.dailies, [date]: { ...record, ...ending } } }, record.hands, ending)
}

/** A line of the table. No time is a lost wheel, and `walkedAway` a stop that was never finished. */
export interface Row extends MateTime { isYou?: true, walkedAway?: true }

/** After every time, a wheel lost. After those, anybody who walked away. */
const placeOf = ({ time, walkedAway }: Row) => time ?? Number.MAX_SAFE_INTEGER - (walkedAway ? 0 : 1)

/** Everybody with a go at a day’s stop, played the same way, best first. */
export function tableFor(save: Save, date: string, hands: Hands = save.dailies[date]?.hands ?? handsOf(save)): Row[] {
  const record = save.dailies[date]
  const you: Row[] = record?.hands === hands
    ? [{ name: save.name ?? 'You', hands, isYou: true, ...(record.parts ? { time: totalOf(record.parts) } : {}), ...(isUnfinished(record) ? { walkedAway: true } : {}) }]
    : []
  return [...you, ...(save.mates[date] ?? []).filter(mate => mate.hands === hands)].sort((one, two) => placeOf(one) - placeOf(two) || one.name.localeCompare(two.name))
}

/** A day’s result on its way to somebody else. */
export interface SentResult extends MateTime { date: string }

export function resultToSend({ dailies, name }: Save, date: string): SentResult | undefined {
  const record = dailies[date]
  if (!record || name === undefined)
    return undefined
  return { name, date, hands: record.hands, ...(record.parts ? { time: totalOf(record.parts) } : {}) }
}

const PLAIN_NAME = new RegExp(`^\\S(?:.{0,${LONGEST_NAME - 2}}\\S)?$`, 'u')
/** A first name as it goes in the table: no spaces round it, nothing hidden in it, and not too long for the row. */
export function tidyName(text: string): string | undefined {
  const name = text.replaceAll(/[\p{C}\p{Z}]+/gu, ' ').trim().slice(0, LONGEST_NAME).trim()
  return PLAIN_NAME.test(name) ? name : undefined
}

/** Longer than this and it was not a pit stop. */
const LONGEST_TIME = 600_000

/** A mate’s result, once it is known to be possible: a real day, a real name and no quicker than that day’s machine. */
export function checkResult({ name, date, hands, time }: SentResult): MateTime | undefined {
  const tidied = tidyName(name)
  if (!tidied || !isDayKey(date) || date < FIRST_DAILY)
    return undefined
  if (time === undefined)
    return { name: tidied, hands }
  const isPossible = Number.isInteger(time) && time >= bestPossible(dailyGo(date)) && time <= LONGEST_TIME
  return isPossible ? { name: tidied, hands, time } : undefined
}

/** A mate is known by their name. They get one go a day too, so the first thing they send for it is the one that counts. */
export function addMate(save: Save, date: string, mate: MateTime): Save {
  const others = save.mates[date] ?? []
  const isKnown = others.some(({ name, hands }) => name === mate.name && hands === mate.hands)
  return isKnown ? save : { ...save, mates: { ...save.mates, [date]: [...others, mate] } }
}
