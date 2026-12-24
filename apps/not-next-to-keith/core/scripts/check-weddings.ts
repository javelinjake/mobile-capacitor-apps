import process from 'node:process'
import { problemsWith, problemsWithDates, problemsWithIds } from '../src/maker'
import { allFiles, dailyFiles, readWeddings } from './files'

/**
 * Opens every shipped file and fails if any wedding has no answer or more than one, needs a guess, has a clue that is
 * too long, uses a date twice or skips one. The unit tests run the same check, so a bad file cannot be released.
 */
const weddings = allFiles().flatMap(readWeddings)
const dailies = dailyFiles().flatMap(readWeddings)
const problems = [...weddings.flatMap(problemsWith), ...problemsWithDates(dailies), ...problemsWithIds(weddings)]

for (const problem of problems)
  console.error(problem)
console.log(`${weddings.length} weddings checked, ${problems.length} problems.`)
if (problems.length > 0)
  process.exitCode = 1
