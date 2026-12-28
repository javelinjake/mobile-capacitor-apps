import type { MadeTrack } from '../src'
import type { Found } from './find-track'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { daysOf, seasonById, TRACKS_COMPARED } from '@ld/one-lap-core'
import { contactSheet } from './contact-sheet'
import { findTrack, inContent, saveTracks, trackFrom, TRIES } from './find-track'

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

const season = seasonById(process.argv.slice(2).find(arg => arg !== '--'))
if (!season)
  throw new Error('Say which season: make:season winter-2026')

const namesFile = inContent(`names/${season.id}.json`)
const names = existsSync(namesFile) ? JSON.parse(readFileSync(namesFile, 'utf8')) as Record<string, Named> : {}
const days = daysOf(season)

// The ones picked by hand go in first, so the days before them are made to look different too.
const made = new Map<string, Found>()
for (const [day, { seed }] of Object.entries(names)) {
  const picked = seed === undefined ? undefined : trackFrom(seed, day)
  if (picked === null || (picked && picked.problems.length > 0))
    throw new Error(`${day}, made from ${seed}: ${picked?.problems.join(' ') ?? 'no track.'}`)
  if (picked)
    made.set(day, picked.track)
}
days.forEach((day, i) => {
  const near = days.slice(Math.max(0, i - TRACKS_COMPARED), i + TRACKS_COMPARED + 1).flatMap(other => made.get(other) ?? [])
  if (!made.has(day))
    made.set(day, findTrack(day, Number(season.from.slice(0, 4)) * 1000 + i * TRIES, near))
})
const tracks = days.map((day, i): MadeTrack => {
  const { id, ...rest } = made.get(day)!
  return { id, name: names[day]?.name ?? `Not named ${i + 1}`, ...rest }
})

saveTracks(`data/${season.id}.json`, tracks)
writeFileSync(inContent(`data/${season.id}.svg`), contactSheet(`${season.name} season, ${season.from} to ${season.to}`, tracks, 7))
const unnamed = tracks.filter(track => !names[track.id]).length
console.log(`${tracks.length} tracks for ${season.name}.${unnamed ? ` ${unnamed} still need a name.` : ''} Look at data/${season.id}.svg.`)
