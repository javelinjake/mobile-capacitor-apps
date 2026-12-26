import type { Box, Knack, PlasticId, Save, Village, WhyNot } from '@ld/little-fixing-core'
import { find, isUnsigned, WHY_NOT_WORDS } from '@ld/little-fixing-core'
import { hoursInShort } from '@/components/plate/names'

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
  /** The last thing that was tapped is a cube, and looks no different for being turned. */
  isCube: boolean
}

const POPPED = 'No room that way round. It’s beside the plate.'
const CUBE = 'That one’s the same every way up.'
const EMPTY = { new: 'Drag them on. They all print at once.', other: 'Drag them on. A tap turns one over.' }
const OWN = 'Whatever’s on it prints at once.'
const ALONE = 'It’s quicker on its own. The plus adds something.'
const FLAT = 'All lying down. That’s as quick as it gets.'
const NEAT = 'Nobody could lay them any quicker.'
const TALLEST = 'It takes as long as the tallest thing on it.'

const NUMBERS = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen']
const count = (number: number) => NUMBERS[number] ?? `${number}`
const toGo = (left: number, knack: Knack) => `${count(left)} to go.${knack === 'new' ? ' A tap turns one over.' : ''}`
const noRoom = (left: number) => `No room for the last ${left === 1 ? 'one' : count(left).toLowerCase()}. Turn something?`
const slower = (minutes: number, best: number) => `All on, in ${hoursInShort(minutes)}. It can be done in ${hoursInShort(best)}.`

/** What the page has to say now. It is one line or two, and never tells you which one to turn. */
export function sayingFor({ knack, box, left, hasRoom, on, height, best, minutes, bestMinutes, isNeat, isFlat, isAlone, hasPopped, isCube }: Laying): string {
  if (hasPopped)
    return POPPED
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
export const LONGEST = [POPPED, CUBE, EMPTY.new, OWN, ALONE, FLAT, NEAT, TALLEST, noRoom(12), slower(1230, 1050)].reduce((longest, words) => words.length > longest.length ? words : longest)

/** Why the first of them cannot go on this printer now, in a line. */
export function whyNotStart(reason: WhyNot, plastic: PlasticId, has: number): string {
  if (reason === 'no-plastic')
    return has === 0 ? `There’s no ${plastic} left.` : `There’s only enough ${plastic} for ${has}.`
  return WHY_NOT_WORDS[reason]
}

/** “ASA: 4 prints left”. */
export const leftOf = (save: Save, plastic: PlasticId): string => `${plastic}: ${save.spools[plastic]} ${save.spools[plastic] === 1 ? 'print' : 'prints'} left`

/** A repair on the plate that you were asked about has a first layer to lay, and nothing starts without it. */
export const FIRST_LAYER = 'There’s a first layer to lay before it starts.'

/** Under the name of a repair that could go on it as well. It says what it would be made in, and not whether that is a good idea. */
export function forWhom(village: Village, save: Save, item: string, plastic: PlasticId): string {
  return `${isUnsigned(save, item) ? 'For whoever wrote the note' : `For ${find(village, item).who}`}. It’ll be ${plastic}, like the rest.`
}
