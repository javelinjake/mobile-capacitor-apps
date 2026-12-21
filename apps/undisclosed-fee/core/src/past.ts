import type { PastDayEntry } from './api-types'
import type { GameConfig } from './config'
import { addDays } from '@ld/utils/date/local-time'
import { dayCloses, gameDay, gameDeadline } from './day'

// Past days: a closed day played late, for nothing. It never reaches a table, a profile or anyone else's screen.
// These rules say which days can be played and until when. Pure: every function takes the time it runs at.

/**
 * The closed days that can be played as a past day, newest first: the `pastDays` days before today. Yesterday joins
 * once its grace is over, because until then someone may still be playing it for real.
 */
export function pastDayWindow(now: number, config: GameConfig): string[] {
  const today = gameDay(now)
  const days: string[] = []
  for (let back = 1; back <= config.pastDays; back++) {
    const day = addDays(today, -back)
    if (now > gameDeadline(day, config))
      days.push(day)
  }
  return days
}

/** The days still being played for real: today, and yesterday while its grace runs. Their answers stay shut. */
export function liveDays(now: number, config: GameConfig): string[] {
  const today = gameDay(now)
  const earlier = gameDay(now - config.finishGraceMinutes * 60_000)
  return earlier === today || now > gameDeadline(earlier, config) ? [today] : [today, earlier]
}

/**
 * The last moment a past day already started can be played: when it leaves the window, plus the same short grace
 * the daily five gets. What is left then is panic buys. `day` must be a real day key.
 */
export function pastDeadline(day: string, config: GameConfig): number {
  return dayCloses(addDays(day, config.pastDays)) + config.finishGraceMinutes * 60_000
}

export interface PastDaysInput {
  now: number
  config: GameConfig
  /** The questions each day plays, or undefined when there is no content for it. */
  questionsFor: (day: string) => readonly string[] | undefined
  /** The days the player really played, however far they got, with the total stored for each. */
  played: ReadonlyMap<string, { totalSpend: number }>
  /** The player's past plays by day, settled to `now`, with the questions each was started with. */
  past: ReadonlyMap<string, { totalSpend: number, finished: boolean, questionIds: readonly string[] }>
}

/**
 * Every day in the past-day window, newest first, with what the player can do with it. A day really played cannot
 * be played again. A day is a `repeat` when one of its questions is in a day still being played (its answer list
 * would hand over today's answers) or in a newer day of the window: content that rotates, like the seed, repeats.
 */
export function pastDaysOpen(input: PastDaysInput): PastDayEntry[] {
  const { now, config, questionsFor, played, past } = input
  const taken = new Set(liveDays(now, config).flatMap(day => questionsFor(day) ?? []))
  return pastDayWindow(now, config).map((day): PastDayEntry => {
    const real = played.get(day)
    const mine = past.get(day)
    const ids = mine?.questionIds ?? questionsFor(day)
    const repeat = (ids ?? []).some(id => taken.has(id))
    for (const id of ids ?? [])
      taken.add(id)
    if (real)
      return { day, status: 'played', totalSpend: real.totalSpend }
    if (mine?.finished)
      return { day, status: 'past-played', totalSpend: mine.totalSpend }
    if (!ids || ids.length < config.questionsPerDay)
      return { day, status: 'unavailable', totalSpend: null }
    if (repeat)
      return { day, status: 'repeat', totalSpend: null }
    return mine ? { day, status: 'started', totalSpend: mine.totalSpend } : { day, status: 'open', totalSpend: null }
  })
}

/** The days the Past days list shows: everything but the ones that cannot be played. */
export function pastDaysShown(entries: readonly PastDayEntry[]): PastDayEntry[] {
  return entries.filter(entry => entry.status !== 'repeat' && entry.status !== 'unavailable')
}
