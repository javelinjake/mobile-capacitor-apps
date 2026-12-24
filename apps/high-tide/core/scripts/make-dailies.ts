import type { BeachPlan, Scoop } from '../src/tide/types'
import { fork } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { drawBeach, tuneWaves } from '../src/daily/make-daily'
import { DAILY_NAMES } from '../src/daily/names'
import { solve } from '../src/solve/solve'

/**
 * Makes the hundred daily beaches: draw one, turn its waves up until the obvious layouts fail, solve it, and keep it if
 * it takes between two and six scoops. An hour or so for all of them. Ones already made are left alone, because a day
 * that has been played must stay as it was: to have another go at one before then, name its number.
 *
 *   pnpm --filter @ld/high-tide-core make:dailies          the ones not made yet
 *   pnpm --filter @ld/high-tide-core make:dailies 17 42    these again, from the next draw
 */
interface Made { plan: BeachPlan & { best: number }, scoops: Scoop[], left: number, attempt: number }

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url))
const DAILIES = file('../src/daily/dailies.json')
const SOLUTIONS = file('../solutions/dailies.json')
const FEWEST = 2
const MOST = 6

type Solutions = Record<string, { attempt: number, left: number, scoops: Scoop[] }>
const read = <T>(path: string, empty: T): T => existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) as T : empty

function save({ plan, scoops, left, attempt }: Made) {
  const others = read<Made['plan'][]>(DAILIES, []).filter(({ id }) => id !== plan.id)
  const all = [...others, plan].sort((a, b) => a.id.localeCompare(b.id))
  writeFileSync(DAILIES, `[\n${all.map(beach => `  ${JSON.stringify(beach)}`).join(',\n')}\n]\n`)
  const solutions: Solutions = { ...read<Solutions>(SOLUTIONS, {}), [plan.id]: { attempt, left: Math.round(left * 10) / 10, scoops } }
  writeFileSync(SOLUTIONS, `{\n${all.map(({ id }) => `  ${JSON.stringify(id)}: ${JSON.stringify(solutions[id])}`).join(',\n')}\n}\n`)
}

function make(number: number, from: number): Made {
  for (let attempt = from; ; attempt++) {
    const plan = tuneWaves(drawBeach(number, attempt, DAILY_NAMES[number]!))
    const answer = plan && solve(plan)
    if (plan && answer && answer.best >= FEWEST && answer.best <= MOST)
      return { plan: { ...plan, best: answer.best }, scoops: answer.solution.scoops, left: answer.solution.left, attempt }
  }
}

const [, , ...asked] = process.argv
if (process.send) {
  process.send(make(Number(asked[0]), Number(asked[1])))
  process.disconnect()
}
else {
  const made = read<Solutions>(SOLUTIONS, {})
  const idOf = (number: number) => `daily-${String(number + 1).padStart(3, '0')}`
  const waiting = asked.length > 0 ? asked.map(value => Number(value) - 1) : DAILY_NAMES.map((_, number) => number).filter(number => !made[idOf(number)])
  const next = () => {
    const number = waiting.shift()
    if (number === undefined)
      return
    const from = (made[idOf(number)]?.attempt ?? -1) + 1
    const worker = fork(fileURLToPath(import.meta.url), [String(number), String(from)])
    worker.on('message', (answer: Made) => {
      save(answer)
      process.stdout.write(`${answer.plan.id} ${answer.plan.name}: ${answer.plan.best} scoops, ${Math.round(answer.left)}% left, draw ${answer.attempt + 1}\n`)
    })
    worker.on('exit', next)
  }
  for (let core = 0; core < availableParallelism() - 1; core++)
    next()
}
