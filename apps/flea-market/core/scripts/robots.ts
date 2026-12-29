/**
 * Six robots play whole games, from day one to the doors, and this prints how long each took.
 *
 *   pnpm --filter @ld/flea-market-core robots          200 games each, about half a minute
 *   pnpm --filter @ld/flea-market-core robots 1000     more of them
 *
 * They all make things and serve people the same way. Only the prices they ask for are different.
 */
import process from 'node:process'
import { playGame, ROBOTS } from '../src/robots'

const games = Number(process.argv[2]) || 200
const middle = (numbers: number[]) => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)]!
const mean = (numbers: number[]) => numbers.reduce((sum, each) => sum + each, 0) / numbers.length

console.log(`The middle of ${games} games each\n\n  Way of haggling             Days   Paid, against usual   Served a day`)
for (const { name, asksFor } of ROBOTS) {
  const played = Array.from({ length: games }, (_, game) => playGame(game + 1, asksFor))
  const days = middle(played.map(({ days }) => days))
  const paid = `${Math.round(mean(played.map(({ paid }) => paid)) * 100)}%`
  const served = mean(played.map(({ servedEachDay }) => servedEachDay)).toFixed(1)
  console.log(`  ${name.padEnd(26)} ${String(days).padStart(5)} ${paid.padStart(21)} ${served.padStart(14)}`)
}
