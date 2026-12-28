import type { Box, Knack, PlasticId, Plate, Save, Village, WhyNot } from '@ld/little-fixing-core'
import { capital, inWords, isLumpyNow, isUnsigned, madeInWords, printsLeft, whoseIs, WHY_NOT_WORDS } from '@ld/little-fixing-core'
import { hoursInShort } from '@/components/plate/names'
import { TO_SETTLE } from '@/components/plate/waits-for'

/** What the page for laying out plates says that is not part of the story. */

/** Everything the page goes by to know what to say. */
export interface Laying {
  knack: Knack
  /** Whose things they are, or null for a plate of your own. */
  box: Box | null
  /** Things out of the box that are on no plate. */
  left: number
  /** There is a place on the plate for at least one of those. */
  hasRoom: boolean
  /** Things on all the plates. */
  on: number
  /** Squares high, all the plates together, and what somebody good at this would get it down to. */
  height: number
  best: number
  /** Village minutes for all of them. */
  minutes: number
  bestMinutes: number
  isNeat: boolean
  /** Every one of them is lying down. */
  isFlat: boolean
  /** The one thing on a plate of your own, with something else that could join it. */
  isAlone: boolean
  /** The last thing that was turned had no room, and is beside the plate again. */
  hasPopped: boolean
  /** The same, for something that was only there for the stall. It has no place beside the plate, so it is off the page. */
  hasGone: boolean
  /** The last thing that was tapped is a cube, and looks no different for being turned. */
  isCube: boolean
}

const POPPED = 'No room that way round. It’s beside the plate.'
const GONE = 'No room that way round. It’s off the plate.'
const CUBE = 'That one’s the same every way up.'
const EMPTY = { new: 'Drag them on. They all print at once.', other: 'Drag them on. A tap turns one over.' }
const OWN = 'Whatever’s on it prints at once.'
const ALONE = 'It’s quicker on its own. The plus adds something.'
const FLAT = 'All lying down. That’s as quick as it gets.'
const NEAT = 'Nobody could lay them any quicker.'
const TALLEST = 'It takes as long as the tallest thing on it.'

const count = (number: number) => number === 0 ? 'None' : capital(inWords(number))
const toGo = (left: number, knack: Knack) => `${count(left)} to go.${knack === 'new' ? ' A tap turns one over.' : ''}`
const noRoom = (left: number) => `No room for the last ${left === 1 ? 'one' : count(left).toLowerCase()}. Turn something?`
const slower = (minutes: number, best: number) => `All on, in ${hoursInShort(minutes)}. It can be done in ${hoursInShort(best)}.`

/** What the page has to say now. It is one line or two, and never tells you which one to turn. */
export function sayingFor({ knack, box, left, hasRoom, on, height, best, minutes, bestMinutes, isNeat, isFlat, isAlone, hasPopped, hasGone, isCube }: Laying): string {
  if (hasPopped)
    return POPPED
  if (hasGone)
    return GONE
  if (isCube)
    return CUBE
  if (on === 0)
    return box ? knack === 'new' ? EMPTY.new : EMPTY.other : OWN
  if (left > 0) {
    if (!hasRoom)
      return noRoom(left)
    return height > 1 && (knack === 'new' || knack === 'learning') ? TALLEST : toGo(left, knack)
  }
  if (!box)
    return isAlone ? ALONE : OWN
  if (isNeat || height <= best)
    return knack === 'new' && isFlat ? FLAT : NEAT
  return slower(minutes, bestMinutes)
}

/** Room is kept for the longest of them. */
export const LONGEST = [...Object.values(TO_SETTLE), POPPED, GONE, CUBE, EMPTY.new, OWN, ALONE, FLAT, NEAT, TALLEST, noRoom(12), slower(1230, 1050)].reduce((longest, words) => words.length > longest.length ? words : longest)

/** Why the first of them cannot go on this printer now, in a line. */
export function whyNotStart(village: Village, save: Save, reason: WhyNot, spool: Pick<Plate, 'plastic' | 'finish'>): string {
  if (reason !== 'no-plastic')
    return WHY_NOT_WORDS[reason]
  const [has, called] = [printsLeft(save, spool), madeInWords(village, spool)]
  return has === 0 ? `There’s no ${called} left.` : `There’s only enough ${called} for ${has}.`
}

/** “ASA: 4 prints left”, and “Lumpy beach: 3 prints left”. */
export function leftOf(village: Village, save: Save, spool: Pick<Plate, 'plastic' | 'finish'>): string {
  const [left, called] = [printsLeft(save, spool), `${isLumpyNow(save, spool.finish) ? 'lumpy ' : ''}${madeInWords(village, spool)}`]
  return `${capital(called)}: ${left} ${left === 1 ? 'print' : 'prints'} left`
}

/** Under the name of a repair that could go on it as well. It says what it would be made in, and not whether that is a good idea. */
export function forWhom(village: Village, save: Save, item: string, plastic: PlasticId): string {
  return `${isUnsigned(save, item) ? 'For whoever wrote the note' : `For ${whoseIs(village, save, item)}`}. It’ll be ${plastic}, like the rest.`
}
