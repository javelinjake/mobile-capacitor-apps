import process from 'node:process'
import { addDays } from '@ld/utils/date/local-time'
import { readAloud } from '../src/maker'
import { allFiles, readWeddings } from './files'

/**
 * Prints weddings as plain sentences, to skim before shipping.
 *   pnpm read-aloud 2027-03-01       a week from that date
 *   pnpm read-aloud 2027-03-01 31    a month from it
 *   pnpm read-aloud hall-07          one wedding
 */
const start = process.argv[2] ?? '2027-01-01'
const days = Number(process.argv[3] ?? 7)
const weddings = allFiles().flatMap(readWeddings)
const isDate = /^\d{4}-\d{2}-\d{2}$/.test(start)
const ids = isDate ? Array.from({ length: days }, (_, count) => addDays(start, count)) : [start]

for (const wedding of weddings.filter(candidate => ids.includes(candidate.id)))
  console.log(`${readAloud(wedding)}\n`)
