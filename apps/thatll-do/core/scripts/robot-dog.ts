/**
 * Plays every field with two robot dogs and prints how long they take, using every core the machine has.
 *
 *   pnpm --filter @ld/thatll-do-core robot            every field, ten goes each
 *   pnpm --filter @ld/thatll-do-core robot 12 15      only those fields
 *   pnpm --filter @ld/thatll-do-core robot trials     the next two years of weekly trials, one go each
 *   pnpm --filter @ld/thatll-do-core robot sizes      one lot in an empty field, at the spec's flock sizes
 *
 * A field is fit to ship when both dogs get every sheep home in all ten goes, in half the time a player is given, and the
 * player is given at least three times what the slow dog usually takes.
 */
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { addDays } from '@ld/utils/date/local-time'
import { FIELDS, flockBy } from '../src/fields'
import { MIDDLE } from '../src/fields/lots'
import { middleOf, playField, playFlock, QUICK, SLOW } from '../src/robot'
import { openTrial, trialFor } from '../src/trial/field'

const GOES = 10
/** A go that has taken this long is not going to finish. */
const MOST = 160
const FIRST_TRIAL = '2026-12-28'
const QUARTERS = [0, 1, 2, 3, 4, 5, 6, 7]
const SIZES = [10, 30, 60, 100, 172, 200, 230, 300]

function row(name: string, plan: (typeof FIELDS)[number], count: number): string {
  const cells = [QUICK, SLOW].map((habits) => {
    const goes = Array.from({ length: GOES }, (_, go) => playField(plan, count, `${plan.id} go ${go}`, habits, MOST))
    const seconds = goes.map(go => go.seconds)
    return { middle: middleOf(seconds), worst: Math.max(...seconds), lost: goes.reduce((sum, go) => sum + go.count - go.home, 0) }
  })
  const worst = Math.max(...cells.map(cell => cell.worst))
  const least = Math.ceil(Math.max(worst * 2, cells[1].middle * 3) / 15) * 15
  const isFit = cells.every(cell => cell.lost === 0) && plan.seconds >= least
  return [
    name.padEnd(22),
    String(count).padStart(5),
    ...cells.map(cell => `${cell.middle.toFixed(0).padStart(4)}s, worst ${cell.worst.toFixed(0).padStart(3)}s${cell.lost ? `, ${cell.lost} lost` : ''}`),
    `given ${plan.seconds}s, needs ${least}s`,
    isFit ? 'fit' : 'NOT FIT',
  ].join('   ')
}

/** A quarter of a year of trials, from the first Monday the game was out. */
function trials(quarter: number): string {
  return Array.from({ length: 13 }, (_, i) => {
    const plan = trialFor(addDays(FIRST_TRIAL, (quarter * 13 + i) * 7))
    const goes = [QUICK, SLOW].map(habits => playFlock(openTrial(plan), habits, MOST))
    const worst = Math.max(...goes.map(go => go.seconds))
    const isFit = goes.every(go => go.home === go.count) && worst <= plan.seconds / 2
    return `${plan.week}  ${plan.name.padEnd(16)} ${goes.map(go => `${go.seconds.toFixed(0).padStart(4)}s${go.home < go.count ? `, ${go.count - go.home} lost` : ''}`).join('  ')}   ${isFit ? 'fit' : 'NOT FIT'}`
  }).join('\n')
}

const jobs = new Map<string, () => string>([
  ...FIELDS.map((plan): [string, () => string] => [String(plan.id), () => row(`${plan.id}. ${plan.name}`, plan, flockBy(plan.id))]),
  ...SIZES.map((count): [string, () => string] => [`size-${count}`, () => row(`${count} together`, { id: 0, name: '', tip: '', adds: 0, lots: [MIDDLE], seconds: 240 }, count)]),
  ...QUARTERS.map((quarter): [string, () => string] => [`trials-${quarter}`, () => trials(quarter)]),
])

function runAlone(name: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'job', name], { stdio: ['ignore', 'pipe', 'inherit'] })
    let said = ''
    child.stdout.on('data', chunk => said += String(chunk))
    child.on('close', code => code === 0 ? resolve(said.trimEnd()) : reject(new Error(`Field ${name} stopped with ${code}`)))
  })
}

const [first, ...rest] = process.argv.slice(2)
if (first === 'job') {
  console.log(jobs.get(rest[0])!())
}
else {
  const sets: Record<string, string[]> = { sizes: SIZES.map(count => `size-${count}`), trials: QUARTERS.map(quarter => `trials-${quarter}`) }
  const wanted = !first ? FIELDS.map(plan => String(plan.id)) : sets[first] ?? [first, ...rest]
  // The biggest take longest, so they start first.
  const waiting = [...wanted].reverse()
  const rows = new Map<string, string>()
  await Promise.all(Array.from({ length: availableParallelism() }, async () => {
    for (let name = waiting.shift(); name; name = waiting.shift())
      rows.set(name, await runAlone(name))
  }))
  console.log(`${'field'.padEnd(22)}   sheep   quick               slow`)
  for (const name of wanted)
    console.log(rows.get(name))
}
