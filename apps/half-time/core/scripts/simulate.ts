/**
 * Plays each day many times with the six players and prints the table from the build spec, then says whether the day
 * passes the four balance rules.
 *
 *   pnpm --filter @ld/half-time-core simulate              every day, 1,000 runs for each player
 *   pnpm --filter @ld/half-time-core simulate cup-final    one day
 *   pnpm --filter @ld/half-time-core simulate cup-final 200
 */
import type { Row } from '../src/players'
import process from 'node:process'
import { DAYS } from '../src/days'
import { problemsWith, simulateDay } from '../src/players'

const [wanted, runsWanted] = process.argv.slice(2).filter(arg => arg !== '--')
const runs = Number(runsWanted ?? 1000)
const days = wanted && wanted !== 'all' ? DAYS.filter(day => day.id === wanted) : DAYS
if (days.length === 0)
  throw new Error(`No day called ${wanted}. Try one of: ${DAYS.map(day => day.id).join(', ')}`)

const percent = (share: number) => `${Math.round(share * 100)}%`

function printRow(row: Row) {
  console.log([
    row.style.name.padEnd(28),
    percent(row.noBlackout).padStart(11),
    row.blackouts.toFixed(1).padStart(9),
    `${Math.round(row.steady)}%`.padStart(7),
    `£${row.cost.toFixed(2)}m`.padStart(8),
    percent(row.allThree).padStart(10),
  ].join('  '))
}

let failed = false
for (const day of days) {
  const rows = simulateDay(day, runs)
  console.log(`\n${day.name}  (${runs} runs each. Aim: ${day.targets.steady}% steady, £${day.targets.cost.toFixed(2)}m or less)`)
  console.log(`${'Way of playing'.padEnd(28)}  No blackout  Blackouts   Steady      Cost  All three`)
  rows.forEach(printRow)
  const problems = problemsWith(rows)
  failed ||= problems.length > 0
  console.log(problems.length === 0 ? 'Passes all four balance rules.' : problems.map(problem => `FAILS: ${problem}`).join('\n'))
}
process.exitCode = failed ? 1 : 0
