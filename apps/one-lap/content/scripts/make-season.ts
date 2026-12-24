import type { Point } from '@ld/one-lap-core'
import type { MadeDay } from '../src'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { DAYS_COMPARED, daysOf, differenceBetween, kindFor, makeTrack, problemsWith, roundPoints, seasonById, TOO_ALIKE } from '@ld/one-lap-core'
import { contactSheet } from './contact-sheet'

/**
 * Makes a season's tracks in one go: `pnpm --filter @ld/one-lap-content make:season winter-2026`.
 *
 * Each day gets a track of its weekday's kind that passes every check and does not look like any of the ten before it.
 * Names, and any day whose track was picked by hand, come from `names/<season>.json`. It writes the tracks and a sheet
 * of all the maps to `data/`. Nothing is made on the day itself.
 *
 * The same numbers make the same season, so run it again after changing a name. Changing a track that people have
 * already raced is refused when it is loaded into a database.
 */

interface Named { name: string, seed?: number }

/** Seeds tried for a day before it gives up. */
const TRIES = 400

const here = (path: string) => new URL(`../${path}`, import.meta.url)

interface Made { seed: number, points: Point[] }

function madeFrom(seed: number, day: string): { made: Made, problems: string[] } | null {
  const track = makeTrack(seed, kindFor(day).kind)
  if (!track)
    return null
  const points = roundPoints(track.points)
  return { made: { seed, points }, problems: problemsWith(day, points) }
}

/** The first number whose track passes, for a day nobody picked by hand. */
function trackFor(day: string, first: number, near: readonly Made[]): Made {
  for (let seed = first; seed < first + TRIES; seed++) {
    const found = madeFrom(seed, day)
    if (found && found.problems.length === 0 && !near.some(other => differenceBetween(found.made.points, other.points) < TOO_ALIKE))
      return found.made
  }
  throw new Error(`No track for ${day} in ${TRIES} tries.`)
}

const season = seasonById(process.argv.slice(2).find(arg => arg !== '--'))
if (!season)
  throw new Error('Say which season: make:season winter-2026')

const namesFile = here(`names/${season.id}.json`)
const names = existsSync(namesFile) ? JSON.parse(readFileSync(namesFile, 'utf8')) as Record<string, Named> : {}
const days = daysOf(season)

// The ones picked by hand go in first, so the days before them are made to look different too.
const made = new Map<string, Made>()
for (const [day, { seed }] of Object.entries(names)) {
  const picked = seed === undefined ? undefined : madeFrom(seed, day)
  if (picked === null || (picked && picked.problems.length > 0))
    throw new Error(`${day}, made from ${seed}: ${picked?.problems.join(' ') ?? 'no track.'}`)
  if (picked)
    made.set(day, picked.made)
}
days.forEach((day, i) => {
  const near = days.slice(Math.max(0, i - DAYS_COMPARED), i + DAYS_COMPARED + 1).flatMap(other => made.get(other) ?? [])
  if (!made.has(day))
    made.set(day, trackFor(day, Number(season.from.slice(0, 4)) * 1000 + i * TRIES, near))
})
const tracks: MadeDay[] = days.map((day, i) => ({ day, name: names[day]?.name ?? `Not named ${i + 1}`, ...made.get(day)! }))

writeFileSync(here(`data/${season.id}.json`), `[\n${tracks.map(track => JSON.stringify(track)).join(',\n')}\n]\n`)
writeFileSync(here(`data/${season.id}.svg`), contactSheet(`${season.name} season, ${season.from} to ${season.to}`, tracks))
const unnamed = tracks.filter(track => !names[track.day]).length
console.log(`${tracks.length} tracks for ${season.name}.${unnamed ? ` ${unnamed} still need a name.` : ''} Look at data/${season.id}.svg.`)
