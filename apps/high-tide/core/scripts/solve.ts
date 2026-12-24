import type { Scoop } from '../src/tide/types'
import { fork } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { PLANS } from '../src/beaches/plans'
import { solve } from '../src/solve/solve'

/**
 * Finds the fewest scoops for each beach and saves what it found: `best.json` is the third star, which the game reads,
 * and `solutions/beaches.json` a layout that earns it, which the tests replay on every change. About a minute a beach.
 *
 *   pnpm --filter @ld/high-tide-core solve                 every beach not solved yet, or changed since
 *   pnpm --filter @ld/high-tide-core solve big-friday      these ones again
 */
interface Solved { plan: string, best: number, left: number, forgiving: number, scoops: Scoop[] }

const SOLUTIONS = fileURLToPath(new URL('../solutions/beaches.json', import.meta.url))
const BEST = fileURLToPath(new URL('../src/beaches/best.json', import.meta.url))

const read = (): Record<string, Solved> => existsSync(SOLUTIONS) ? JSON.parse(readFileSync(SOLUTIONS, 'utf8')) as Record<string, Solved> : {}
/** What the water sees of a beach. Changing a name or a tip does not need it solving again. */
const planOf = ({ name: _name, tip: _tip, isNight: _isNight, ...plan }: typeof PLANS[number]) => JSON.stringify(plan)

function write(solved: Record<string, Solved>) {
  const inOrder = PLANS.filter(plan => solved[plan.id]).map(plan => [plan.id, solved[plan.id]!] as const)
  writeFileSync(SOLUTIONS, `{\n${inOrder.map(([id, answer]) => `  ${JSON.stringify(id)}: ${JSON.stringify(answer)}`).join(',\n')}\n}\n`)
  writeFileSync(BEST, `${JSON.stringify(Object.fromEntries(inOrder.map(([id, { best }]) => [id, best])), null, 2)}\n`)
}

const [, , ...asked] = process.argv
const [only] = asked
if (process.send && only) {
  const plan = PLANS.find(({ id }) => id === only)!
  process.send(solve(plan) ?? 'too hard')
  process.disconnect()
}
else {
  const before = read()
  const waiting = PLANS.filter(plan => asked.length > 0 ? asked.includes(plan.id) : before[plan.id]?.plan !== planOf(plan))
  const next = () => {
    const plan = waiting.shift()
    if (!plan)
      return
    const started = Date.now()
    const worker = fork(fileURLToPath(import.meta.url), [plan.id])
    worker.on('message', (answer: ReturnType<typeof solve> | 'too hard') => {
      const took = `${Math.round((Date.now() - started) / 1000)}s`
      if (!answer || answer === 'too hard') {
        process.stdout.write(`${plan.id}: TOO HARD (${took})\n`)
        return
      }
      const { best, forgiving, solution } = answer
      write({ ...read(), [plan.id]: { plan: planOf(plan), best, left: Math.round(solution.left * 10) / 10, forgiving, scoops: solution.scoops } })
      process.stdout.write(`${plan.id}: ${best} scoops, ${Math.round(solution.left)}% left, forgiving ${forgiving} (${took})\n`)
    })
    worker.on('exit', next)
  }
  for (let core = 0; core < availableParallelism() - 1; core++)
    next()
}
