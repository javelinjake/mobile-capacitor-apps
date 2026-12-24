import type { BeachPlan } from '../src/tide/types'
import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { PLANS } from '../src/beaches/plans'
import { solve } from '../src/solve/solve'
import { runTide } from '../src/tide/water'

/**
 * Turns a beach's waves up or down until it takes the number of scoops you want, and prints the waves to paste into its
 * file. A few minutes a beach. When it cannot be done it says how near it got.
 *
 *   pnpm --filter @ld/high-tide-core tune the-moat:3 pinball:4
 */
const TRIES = 7
const [, , ...asked] = process.argv

interface Tuned { id: string, waves: number[], best: number }

function tune(plan: BeachPlan, target: number): Tuned | undefined {
  let [low, high] = [0.6, 2.2]
  let by = 1
  let nearest: Tuned | undefined
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const waves = plan.waves.map(wave => Math.round(wave * by * 20) / 20)
    const beach = { ...plan, waves }
    const best = runTide(beach, []).left > 0 ? 0 : solve(beach)?.best ?? Number.POSITIVE_INFINITY
    const isNearer = best > 0 && best < Number.POSITIVE_INFINITY && (!nearest || Math.abs(best - target) < Math.abs(nearest.best - target))
    if (isNearer)
      nearest = { id: plan.id, waves, best }
    if (best === target)
      break
    if (best < target)
      low = by
    else
      high = by
    // A small step first: most beaches are nearly right. Then by halves, between one too easy and one too hard.
    by = low === 0.6 ? by * 0.9 : high === 2.2 ? by * 1.12 : (low + high) / 2
  }
  return nearest
}

if (process.send) {
  const [id, target] = asked[0]!.split(':')
  const tuned = tune(PLANS.find(plan => plan.id === id)!, Number(target))
  process.send(`${id}: wanted ${target}, ${tuned ? `got ${tuned.best} with waves: [${tuned.waves.join(', ')}]` : 'NO GOOD'}\n`)
  process.disconnect()
}
else {
  const next = () => {
    const one = asked.shift()
    if (one)
      fork(fileURLToPath(import.meta.url), [one]).on('message', message => process.stdout.write(String(message))).on('exit', next)
  }
  for (let core = 0; core < availableParallelism() - 1; core++)
    next()
}
