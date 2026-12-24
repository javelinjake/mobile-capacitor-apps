import process from 'node:process'
import { endingsReached, middleLength, PLAYERS, playTerms, stillInTheChair, withoutStoryEndings } from '../src/check'
import { MOTIONS } from '../src/content/motions'

// Plays thousands of terms and prints how long each kind of player lasts. It never fails: read it after adding motions.
// `pnpm --filter @ld/any-other-business-core simulate [terms] [seed]`

const terms = Number(process.argv[2] ?? 5000)
const seed = Number(process.argv[3] ?? 1974)

function row(label: string, numbers: readonly number[]): string {
  return `  ${label.padEnd(22)}${numbers.map(number => String(number).padStart(4)).join('')}`
}

console.log(`${terms} terms for each player. Numbers are how many in a hundred are still in the chair after each month.\n`)

for (const player of PLAYERS) {
  const results = playTerms(MOTIONS, player.skill, terms, seed)
  const meters = withoutStoryEndings(results)
  const furthest = Math.max(...meters.map((share, month) => Math.abs(share - player.target[month])))

  console.log(`${player.name}: the middle one lasts ${middleLength(results)} motions`)
  console.log(row('months', meters.map((_, month) => month)))
  console.log(row('the spec', player.target))
  console.log(row('this deck, meters only', meters))
  console.log(row('and with the stories', stillInTheChair(results)))
  console.log(`  At most ${furthest} points from the spec.`)
  console.log(`  ${endingsReached(results).map(([id, count]) => `${id} ${(count / terms * 100).toFixed(1)}%`).join(', ')}\n`)
}
