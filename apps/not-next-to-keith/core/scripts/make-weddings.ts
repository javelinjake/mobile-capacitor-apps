import type { Wedding } from '../src/types'
import { writeFileSync } from 'node:fs'
import process from 'node:process'
import { BY_HAND, CHRISTMAS_EVE, FIRST, makeArchive, makeDailies, SECOND } from '../src/maker'

/**
 * Makes the wedding files the app ships.
 *   pnpm make:weddings            everything
 *   pnpm make:weddings 2028       one year
 *   pnpm make:weddings archive    the archive, or `first-two`
 * The same date always makes the same wedding, so running it again changes nothing unless the maker has changed.
 */

/** One wedding to a line, so a change to one shows up as one line. */
function save(file: string, weddings: readonly Wedding[]) {
  const lines = weddings.map(wedding => `  ${JSON.stringify(wedding)}`)
  writeFileSync(new URL(`../weddings/${file}`, import.meta.url), `[\n${lines.join(',\n')}\n]\n`)
  console.log(` ${file}: ${weddings.length} weddings`)
}

/** A dot for each wedding, because the hard Sundays take a while. */
const showProgress = () => process.stdout.write('.')

function make(part: string) {
  if (part === 'first-two') {
    save('first-two.json', [FIRST, SECOND])
    return
  }
  if (part === 'archive') {
    save('archive.json', makeArchive(showProgress))
    return
  }
  if (!/^\d{4}$/.test(part))
    throw new Error(`Give a year like 2028, "archive" or "first-two", not "${part}".`)
  // The game starts on Christmas Eve 2026, with the table every design was drawn from.
  const first = CHRISTMAS_EVE.id.startsWith(part) ? CHRISTMAS_EVE.id : `${part}-01-01`
  save(`daily-${part}.json`, makeDailies(first, `${part}-12-31`, BY_HAND, showProgress))
}

const asked = process.argv.slice(2)
for (const part of asked.length > 0 ? asked : ['first-two', 'archive', '2026', '2027'])
  make(part)
