import type { Jar } from './types'
import { LONGEST_IN_THE_FRIDGE } from '../numbers'
import { kitchenOf, stateNow, timesOf } from './state'

export const REMINDERS = ['doubled', 'hungry'] as const
export type ReminderKind = typeof REMINDERS[number]
export interface Reminder { kind: ReminderKind, at: number }

/** The most there can ever be waiting: one for when he doubles and one for when he's hungry. */
export function remindersFor(jar: Jar, now: number): Reminder[] {
  const { doublesAt, hungryAt } = timesOf(jar, kitchenOf(jar))
  if (jar.fridgeSince !== undefined)
    return [{ kind: 'hungry' as const, at: Math.max(hungryAt, jar.fridgeSince) + LONGEST_IN_THE_FRIDGE }].filter(({ at }) => at > now)
  const isRising = jar.feedsOwed === 0 && !jar.halfTaken
  return [
    ...isRising ? [{ kind: 'doubled' as const, at: doublesAt }] : [],
    { kind: 'hungry' as const, at: hungryAt },
  ].filter(({ at }) => at > now)
}

/** Whether it will still be true at a later time, for one that quiet hours have put off until the morning. */
export function isStillTrue({ kind }: Reminder, jar: Jar, at: number): boolean {
  const { mood } = stateNow(jar, at)
  return kind === 'doubled' ? mood === 'doubled' : mood === 'hungry' || mood === 'neglected'
}
