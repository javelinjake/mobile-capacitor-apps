import type { FinishId, Save, Village } from '../rules/types'
import { addFinish } from '../rules/finishes'
import { isAfterTheLight } from '../rules/other-light'
import { dayOf } from './dates'
import { FINISH_EVERY, ODD_TIN, TIN_EVERY } from './numbers'

/**
 * Doing the puzzle of the day, once for each date there has ever been. What is remembered is which dates have been done, so
 * a phone with its date turned back finds the old ones done already, and any it never did still there to do. Nothing counts
 * how many came one after another, and nothing knows which were missed.
 */

export type Daily = Save['daily']

/** The first day done and the last, of some that are all together. */
type Run = Daily['done'][number]

export function hasDone({ daily }: Pick<Save, 'daily'>, date: string): boolean {
  const day = dayOf(date)
  return day !== null && daily.done.some(([first, last]) => day >= first && day <= last)
}

/** How many you have ever done: the only number there is about it. */
export const puzzlesDone = ({ daily }: Pick<Save, 'daily'>): number => daily.count

/** A tin turns up on the bench in your room the morning after the light, and never goes. */
export const isTinHere = isAfterTheLight

/** The finishes there are to find in it, in turn. Beach is made at the belt, and out of nothing else. */
const IN_THE_TIN: readonly FinishId[] = ['silk', 'wood', 'glow']

export interface Gift {
  finish?: FinishId
  /** One of those that nobody can name, for the stall. */
  hasTin?: true
}

/** What the puzzle that makes it this many leaves in the tin. Nothing, most days. */
export function leftInTheTin(count: number): Gift {
  const isEvery = (many: number) => count > 0 && count % many === 0
  return {
    ...isEvery(FINISH_EVERY) ? { finish: IN_THE_TIN[(count / FINISH_EVERY - 1) % IN_THE_TIN.length]! } : {},
    ...isEvery(TIN_EVERY) ? { hasTin: true } : {},
  }
}

/** Another day done, joined to any it is next to, so that years of them are only a few numbers. */
function withDay(done: readonly Run[], day: number): Run[] {
  const isBeside = ([first, last]: Run) => day >= first - 1 && day <= last + 1
  const joined = done.filter(isBeside).reduce<Run>(([first, last], run) => [Math.min(first, run[0]), Math.max(last, run[1])], [day, day])
  return [...done.filter(run => !isBeside(run)), joined].sort(([one], [other]) => one - other)
}

/** Worked out, with whatever that leaves you. The very same save for one done already, before there is a tin, or for no date at all. */
export function puzzleDone(village: Village, save: Save, date: string): Save {
  const day = dayOf(date)
  if (day === null || !isTinHere(save) || hasDone(save, date))
    return save
  const count = save.daily.count + 1
  const { finish, hasTin } = leftInTheTin(count)
  const after = finish ? addFinish(village, save, finish) : save
  return {
    ...after,
    daily: { count, done: withDay(save.daily.done, day) },
    stock: hasTin ? { ...save.stock, [ODD_TIN.id]: (save.stock[ODD_TIN.id] ?? 0) + 1 } : save.stock,
  }
}
