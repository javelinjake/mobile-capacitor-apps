import type { GameConfig } from './config'
import { addDays, dayEnd, dayKey, UK_CLOCK, weekKey } from '@ld/utils/date/local-time'

// The game's calendar: a new five at midnight UK time, summer time included, and weeks from Monday to Sunday.

/** The game day an instant belongs to, as 'YYYY-MM-DD'. */
export function gameDay(at: number): string {
  return dayKey(at, UK_CLOCK)
}

/** When the day's window shuts: midnight UK time at its end. */
export function dayCloses(day: string): number {
  return dayEnd(day, UK_CLOCK)
}

/** The last moment a game started on `day` can still be played: the window shuts, plus a short grace. */
export function gameDeadline(day: string, config: GameConfig): number {
  return dayCloses(day) + config.finishGraceMinutes * 60_000
}

/**
 * Whether a day's answers can be shown to someone: once they have finished it, or once nobody can still be playing
 * it. Midnight is not enough: a game started before it runs on through the grace, and its answers would give it away.
 */
export function answersOpen(day: string, config: GameConfig, now: number, finished: boolean): boolean {
  return finished || now > gameDeadline(day, config)
}

/**
 * Whether a copy of a "now" screen (today, a table, today's answers) has gone out of date since it was fetched: its
 * day's midnight, or the end of that day's grace, lies between then and `now`. Such a copy is yesterday's, and is
 * never drawn as today. Both times are the server's clock.
 */
export function dayRolledSince(copy: { day: string, now: number }, now: number, config: GameConfig): boolean {
  return [dayCloses(copy.day), gameDeadline(copy.day, config)].some(turn => copy.now <= turn && now > turn)
}

/** The Monday of the week `day` is in. */
export function gameWeek(day: string): string {
  return weekKey(dayEnd(day, UK_CLOCK) - 1, UK_CLOCK)
}

/** The days of the week from Monday up to and including `day`. */
export function weekSoFar(day: string): string[] {
  const days: string[] = []
  for (let key = gameWeek(day); key <= day; key = addDays(key, 1))
    days.push(key)
  return days
}

/** Days left in the week after `day`: 6 on a Monday, 0 on a Sunday. */
export function daysLeftInWeek(day: string): number {
  return 6 - weekSoFar(day).length + 1
}

/** Whole days since 1970-01-01 for a day key. */
export function dayNumber(day: string): number {
  return Math.round(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86_400_000)
}

/** Which of `slots` content slots (numbered from 1) plays on `day` when the content repeats, as it does in the seed. */
export function slotForDay(day: string, slots: number): number {
  return (((dayNumber(day) % slots) + slots) % slots) + 1
}
