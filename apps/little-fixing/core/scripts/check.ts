import process from 'node:process'
import { checkVillage, villageWords } from '../src/check'
import { village } from '../src/rules/village'

/** Reads every part and every line, and fails if anything is wrong with one: `pnpm check`. */
const words = villageWords(village)
const problems = checkVillage(village, words)
console.log(problems.length === 0
  ? `${village.parts.length} parts and ${words.lines.length} lines, and nothing wrong with any of them.`
  : `${problems.length} to put right:\n${problems.map(problem => `  ${problem}`).join('\n')}`)
process.exitCode = problems.length === 0 ? 0 : 1
