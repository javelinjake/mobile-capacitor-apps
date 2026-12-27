import process from 'node:process'
import { bigDaysToMake, checkVillage, villageWords } from '../src/check'
import { everyPart } from '../src/rules/items'
import { village } from '../src/rules/village'
import { checkTheApp } from './app-side'
import { checkTheAppOnBigDays } from './app-side-big-days'

/** Reads every part and every line, and fails if anything is wrong with one, or missing from a village: `pnpm check`. */
const words = villageWords(village)
const problems = [...checkVillage(village, words), ...checkTheApp(), ...checkTheAppOnBigDays()]
console.log(problems.length === 0
  ? `${everyPart(village).length} parts and ${words.lines.length} lines, and nothing wrong with any of them.`
  : `${problems.length} to put right:\n${problems.map(problem => `  ${problem}`).join('\n')}`)
// Nothing is wrong with these. They are names on the calendar until somebody makes them: see `reference/adding-a-big-day.md`.
const toMake = bigDaysToMake()
if (toMake.length > 0)
  console.log(`Big days still to make: ${toMake.join(', ')}.`)
process.exitCode = problems.length === 0 ? 0 : 1
