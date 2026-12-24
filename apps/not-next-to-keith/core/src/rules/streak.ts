import { addDays } from '@ld/utils/date/local-time'

export interface Streak {
  /** Dailies finished in a row, up to `lastDaily`. */
  streak: number
  bestStreak: number
  /** The last daily finished on its own day, as 'YYYY-MM-DD'. */
  lastDaily?: string
}

/**
 * Finishing a daily wedding. Only today's wedding, finished today, adds to the streak, and only once. A missed daily
 * played later from the archive changes nothing.
 */
export function finishDaily(streak: Streak, wedding: string, today: string): Streak {
  if (wedding !== today || streak.lastDaily === today)
    return streak
  const next = currentStreak(streak, today) + 1
  return { streak: next, bestStreak: Math.max(next, streak.bestStreak), lastDaily: today }
}

/** The streak to show today. It is still alive all day after yesterday's wedding, and gone once a day was missed. */
export function currentStreak(streak: Streak, today: string): number {
  const alive = streak.lastDaily === today || streak.lastDaily === addDays(today, -1)
  return alive ? streak.streak : 0
}
