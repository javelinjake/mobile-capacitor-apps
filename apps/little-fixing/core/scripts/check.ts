import process from 'node:process'
import { checkVillage, villageWords } from '../src/check'
import { everyPart } from '../src/rules/items'
import { village } from '../src/rules/village'
import { checkTheApp } from './app-side'

/** Reads every part and every line, and fails if anything is wrong with one, or missing from a village: `pnpm check`. */
const words = villageWords(village)
const problems = [...checkVillage(village, words), ...checkTheApp()]
console.log(problems.length === 0
  ? `${everyPart(village).length} parts and ${words.lines.length} lines, and nothing wrong with any of them.`
  : `${problems.length} to put right:\n${problems.map(problem => `  ${problem}`).join('\n')}`)
process.exitCode = problems.length === 0 ? 0 : 1
