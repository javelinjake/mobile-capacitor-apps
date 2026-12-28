import type { Track } from '@ld/one-lap-core'
import type { MadeTrack } from '../src'
import type { Found } from './find-track'
import { readFileSync, writeFileSync } from 'node:fs'
import { CUPS, driveWithRobot, LEVELS_IN_A_CUP, levelsOf, ROBOTS, starsFor, starTimes, TRACKS_COMPARED } from '@ld/one-lap-core'
import { contactSheet } from './contact-sheet'
import { findTrack, inContent, saveTracks, TRIES } from './find-track'

/**
 * Makes the levels: `pnpm --filter @ld/one-lap-content make:levels`. Ten tracks to a cup, all of the cup's own sort, none
 * like the ten before it, and the easiest first. An ordinary driver earns a star on every track of the first cup, so
 * nobody is stuck at the start. Names come from `names/levels.json`, in order.
 *
 * The same numbers make the same levels. Changing one that somebody has driven is refused when it is loaded into a
 * database.
 */

const names = JSON.parse(readFileSync(inContent('names/levels.json'), 'utf8')) as Record<string, string[]>
/** Well clear of the numbers a season is made from. */
const FIRST_SEED = 5_000_000

/** How many times the quick lap an ordinary driver takes: more is harder. */
const hardness = ({ points, quick }: Pick<Track, 'points' | 'quick'>) => (driveWithRobot({ points }, ROBOTS.ordinary).steps ?? Number.POSITIVE_INFINITY) / quick.normal.steps
const earnsAStar = ({ points, quick }: Found) => starsFor(driveWithRobot({ points }, ROBOTS.ordinary).steps ?? Number.POSITIVE_INFINITY, starTimes(quick.normal.steps)) > 0

const tracks: MadeTrack[] = []
CUPS.forEach((cup, which) => {
  const found: Found[] = []
  for (const { id, number } of levelsOf(cup)) {
    const near = [...tracks.slice(-TRACKS_COMPARED), ...found]
    found.push(findTrack(id, FIRST_SEED + (which * LEVELS_IN_A_CUP + number) * TRIES, near, which === 0 ? earnsAStar : undefined))
  }
  found.sort((a, b) => hardness(a) - hardness(b))
  tracks.push(...levelsOf(cup).map(({ id, number }, i): MadeTrack => {
    const { seed, points, quick } = found[i]!
    return { id, name: names[cup.id]?.[i] ?? `Not named ${number}`, seed, points, quick }
  }))
})

saveTracks('data/levels.json', tracks)
writeFileSync(inContent('data/levels.svg'), contactSheet('The levels, a cup to a row', tracks, LEVELS_IN_A_CUP))
console.log(`${tracks.length} levels. Look at data/levels.svg.`)
