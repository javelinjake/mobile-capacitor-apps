import type { DailyDay } from './make-daily'
import { playDay } from '../players/play-day'
import { NEVER_TOUCHES, startsEarly } from '../players/players'
import { drawDay } from './make-daily'
import { DAILY } from './numbers'

/** The planner is allowed to be early by whichever of these suits the day. */
const LEADS = [4, 8, 12].map(startsEarly)

/**
 * Two simulated players try a day before anybody else does, in the weather everybody will get. The one who does nothing
 * must lose a town, and the one who plans ahead must be able to keep them all. The targets are then set a little
 * easier than the planner managed, so all three lights can always be won. Nothing when the day is no good.
 */
export function letOut(day: DailyDay): DailyDay | undefined {
  const idle = playDay(day, NEVER_TOUCHES, day.id)
  if (idle.score.blackouts === 0)
    return undefined

  const best = LEADS
    .map(style => playDay(day, style, day.id).score)
    .filter(score => score.blackouts === 0)
    .sort((a, b) => b.steady - a.steady)[0]
  if (!best)
    return undefined
  return {
    ...day,
    targets: {
      steady: best.steady - DAILY.easierSteady,
      cost: Math.round((best.cost + DAILY.easierCost) * 100) / 100,
    },
  }
}

const made = new Map<string, DailyDay>()

/** Today's grid for a date like '2026-12-24'. The first try that passes, which is the same one on every phone. */
export function dailyFor(date: string): DailyDay {
  const known = made.get(date)
  if (known)
    return known
  for (let attempt = 0; attempt < DAILY.mostTries; attempt++) {
    const day = letOut(drawDay(date, attempt))
    if (day) {
      made.set(date, day)
      return day
    }
  }
  throw new Error(`No day passed for ${date} in ${DAILY.mostTries} tries.`)
}
