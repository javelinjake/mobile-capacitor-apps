/**
 * Makes today's grid for a run of dates and lets the two simulated players try each one.
 *
 *   pnpm --filter @ld/half-time-core check:daily                     a year from the first daily
 *   pnpm --filter @ld/half-time-core check:daily 2027-06-01 30       thirty days from a date
 */
import process from 'node:process'
import { addDays } from '@ld/utils/date/local-time'
import { letOut } from '../src/daily/check-daily'
import { FIRST_DAILY } from '../src/daily/index'
import { drawDay } from '../src/daily/make-daily'
import { DAILY } from '../src/daily/numbers'

const [from = FIRST_DAILY, count = '365'] = process.argv.slice(2).filter(arg => arg !== '--')

function triesNeeded(date: string): number {
  for (let attempt = 0; attempt < DAILY.mostTries; attempt++) {
    if (letOut(drawDay(date, attempt)))
      return attempt + 1
  }
  return Number.POSITIVE_INFINITY
}

const tries: number[] = []
const kinds = new Map<string, number>()
for (let ahead = 0; ahead < Number(count); ahead++) {
  const date = addDays(from, ahead)
  const needed = triesNeeded(date)
  if (!Number.isFinite(needed))
    throw new Error(`Nothing passed for ${date}`)
  tries.push(needed)
  const { headline } = drawDay(date, needed - 1)
  kinds.set(headline, (kinds.get(headline) ?? 0) + 1)
}
console.log(`${tries.length} days made and passed. Tries needed: ${(tries.reduce((sum, n) => sum + n, 0) / tries.length).toFixed(1)} on average, ${Math.max(...tries)} at most.`)
for (const [headline, days] of [...kinds].sort((a, b) => b[1] - a[1]))
  console.log(`${String(days).padStart(4)}  ${headline}`)
