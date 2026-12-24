import process from 'node:process'
import { balanceOf, contentProblems, LIMITS } from '../src/check'
import { MOTIONS, ONE_OFFS, RARE, SEASONAL, STORIES } from '../src/content/motions'

// Reads every motion file and fails if anything in one is wrong. `pnpm --filter @ld/any-other-business-core check:content`

const problems = contentProblems(MOTIONS)
const { lean, noCleanAnswer, bigChanges } = balanceOf(MOTIONS)
const percent = (share: number) => `${(share * 100).toFixed(1)}%`

console.log(`${MOTIONS.length} motions: ${ONE_OFFS.length} one-offs, ${Object.values(STORIES).flat().length} in ${Object.keys(STORIES).length} stories, ${SEASONAL.length} seasonal, ${RARE.length} rare.`)
console.log(`No clean answer: ${percent(noCleanAnswer)} (about half). Big changes: ${percent(bigChanges)} (about three in ten).`)

for (const [meter, share] of Object.entries(lean)) {
  console.log(`${meter} leans ${percent(share)}`)
  if (Math.abs(share) > LIMITS.lean)
    problems.push(`${meter}: its changes add up to ${percent(share)} of the total. Keep it within ${percent(LIMITS.lean)}.`)
}

for (const problem of problems)
  console.error(problem)
if (problems.length > 0)
  process.exitCode = 1
else
  console.log('Nothing wrong with the writing. Whether it’s funny is another matter.')
