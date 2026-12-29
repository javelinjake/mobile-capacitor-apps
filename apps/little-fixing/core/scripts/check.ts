import type { AppFiles } from '../src/check/app/files'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { bigDaysToMake, checkTheApp, checkVillage, villageWords } from '../src/check'
import { everyPart } from '../src/rules/items'
import { village } from '../src/rules/village'

const APP = join(import.meta.dirname, '../../app/src')

/** The rules cannot import the app, so what is drawn there is read off the disk. */
function appFiles(): AppFiles {
  const names = readdirSync(APP, { recursive: true, encoding: 'utf8' }).filter(name => /\.tsx?$/.test(name))
  return Object.fromEntries(names.map(name => [name.replaceAll('\\', '/'), readFileSync(join(APP, name), 'utf8')]))
}

/** Reads every part and every line, and fails if anything is wrong with one, or missing from the app: `pnpm check`. */
const words = villageWords(village)
const problems = [...checkVillage(village, words), ...checkTheApp(appFiles())]
console.log(problems.length === 0
  ? `${everyPart(village).length} parts and ${words.lines.length} lines, and nothing wrong with any of them.`
  : `${problems.length} to put right:\n${problems.map(problem => `  ${problem}`).join('\n')}`)
// Nothing is wrong with these. They are names on the calendar until somebody makes them: see `reference/adding-a-big-day.md`.
const toMake = bigDaysToMake()
if (toMake.length > 0)
  console.log(`Big days still to make: ${toMake.join(', ')}.`)
process.exitCode = problems.length === 0 ? 0 : 1
