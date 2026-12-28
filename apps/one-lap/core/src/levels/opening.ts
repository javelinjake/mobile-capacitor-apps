import type { TrackId } from '../types'
import type { Cup, Level } from './cups'
import { CUPS, levelsOf } from './cups'

/** What opens the next track of a cup. */
export const STARS_FOR_NEXT_TRACK = 1
/** What opens the next cup, out of the thirty there are in one. */
export const STARS_FOR_NEXT_CUP = 18

/** Stars on a level: none for one driven too slowly, and null for one never driven. */
export type StarsOn = (level: TrackId) => number | null

export const starsInCup = (cup: Cup, starsOn: StarsOn) => levelsOf(cup).reduce((sum, { id }) => sum + (starsOn(id) ?? 0), 0)

/** The cup that has to be done first, or null for the first of all. */
export const cupBefore = (cup: Cup): Cup | null => CUPS[CUPS.findIndex(one => one.id === cup.id) - 1] ?? null

/** The levels whose stars decide whether this one is open: the one before it, or for a cup's first, the cup before. */
export function openedBy({ cup, number }: Level): Level[] {
  const before = cupBefore(cup)
  return number > 1 ? [levelsOf(cup)[number - 2]!] : before ? levelsOf(before) : []
}

/**
 * Whether somebody may drive a level. One they have driven stays open whatever happens to the star times later. The
 * phone uses this to draw the list and the server to decide.
 */
export function isLevelOpen(level: Level, starsOn: StarsOn): boolean {
  if (starsOn(level.id) !== null)
    return true
  const before = openedBy(level)
  const needed = level.number > 1 ? STARS_FOR_NEXT_TRACK : STARS_FOR_NEXT_CUP
  return before.length === 0 || before.reduce((sum, { id }) => sum + (starsOn(id) ?? 0), 0) >= needed
}
