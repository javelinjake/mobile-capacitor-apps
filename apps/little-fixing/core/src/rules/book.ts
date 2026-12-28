import type { MapSet } from './sets'
import type { Save, Village } from './types'
import { puzzlesDone } from '../daily/doing'
import { DUCKS, yourDucks } from '../games/ducks'
import { LETTERS_THERE_ARE, mendedAway, postcardsUp } from './away'
import { finds, isTideOut } from './beach'
import { soFarWith } from './big-day-prints'
import { bigDayIn, bigDays } from './big-days'
import data from './book.json'
import { chapters, progressOf } from './chapters'
import { yourDesigns } from './designs'
import { isNeatJob } from './neat'
import { isAfterTheLight } from './other-light'
import { plans } from './plan-list'
import { arePlansOut, tallyOfPlans } from './plans'
import { presentsGiven, wishers } from './presents'
import { farPlaces, isFarMapUp, printersOutThere } from './sending'
import { isPutRight, isQuestPutRight, questsIn, repairsOf, tallyOf } from './sets'
import { SMALL_THINGS_IN_THE_BOOK, smallThingsDone, smallThingToday } from './small-things'
import { railcarRuns, villages } from './villages'

/**
 * The book: one page that adds up everything there is. It counts what this version of the game has and nothing else, so
 * when something is added there is more to do and the book is not full any more. What it has given you by then stays yours.
 *
 * Nothing in it can be missed for ever. Everything it counts either stays done or comes round again, and something that has
 * given way counts again once it is mended.
 */

export type RowId
  = | 'repairs' | 'neat' | 'house' | 'quests' | 'villages' | 'presents' | 'designs' | 'finds' | 'ducks' | 'big-days'
    | 'postcards' | 'printers' | 'plans' | 'chapters' | 'small-things'

interface Row {
  id: RowId
  /** How many there are, in this version of the game. */
  of: (village: Village) => number
  done: (village: Village, save: Save) => number
  /** Before this it is a blank line, because nobody has heard of it yet. Once there is one of them it is never blank. */
  isOut?: (save: Save) => boolean
}

const sum = (all: readonly number[]) => all.reduce((one, other) => one + other, 0)
const howMuchIn = (village: Village, set: MapSet) => repairsOf(village, set).length + questsIn(village, set).length
const count = <T>(all: readonly T[], isDone: (one: T) => boolean) => all.filter(isDone).length

/** Every line there is, in the order they are written. To count something else as well, add a line here and its words in `story/book.ts`. */
export const bookRows: readonly Row[] = [
  { id: 'repairs', of: village => village.parts.length, done: (village, save) => count(village.parts, ({ id }) => isPutRight(village, save, id)) },
  // Only the sixty, because those can always be done again. A thing made for somebody who has gone off with it cannot.
  { id: 'neat', of: village => village.parts.length, done: (village, save) => count(village.parts, ({ id }) => isNeatJob(village, save, id)) },
  { id: 'house', of: village => howMuchIn(village, 'home'), done: (village, save) => tallyOf(village, save, 'home').done },
  { id: 'quests', of: village => village.quests.list.length, done: (village, save) => count(village.quests.list, quest => isQuestPutRight(village, save, quest)) },
  { id: 'villages', of: village => sum(villages.map(({ id }) => howMuchIn(village, id))), done: (village, save) => sum(villages.map(({ id }) => tallyOf(village, save, id).done)), isOut: railcarRuns },
  { id: 'presents', of: village => wishers(village).length, done: (village, save) => count(wishers(village), who => save.presents[who] !== undefined), isOut: save => save.designs.length > 0 || presentsGiven(save) > 0 },
  { id: 'designs', of: village => village.designs.length, done: (village, save) => new Set(yourDesigns(village, save).map(({ id }) => id)).size },
  { id: 'finds', of: () => finds.length, done: (_, save) => count(finds, ({ id }) => (save.finds[id] ?? 0) > 0), isOut: isTideOut },
  { id: 'ducks', of: () => DUCKS.length, done: (_, save) => yourDucks(save).length, isOut: save => save.open.includes('pier') },
  // Half way through this year’s is still having been.
  { id: 'big-days', of: () => bigDays.length, done: (_, save) => count(bigDays, ({ id }) => soFarWith(save, id).year > 0) },
  { id: 'postcards', of: () => LETTERS_THERE_ARE, done: (_, save) => postcardsUp(save), isOut: isAfterTheLight },
  { id: 'printers', of: () => farPlaces.length, done: (_, save) => printersOutThere(save), isOut: isFarMapUp },
  { id: 'plans', of: () => plans.length, done: (_, save) => tallyOfPlans(save).done, isOut: arePlansOut },
  { id: 'chapters', of: () => chapters.length, done: (village, save) => count(chapters, chapter => progressOf(village, save, chapter) === 'over') },
  // A year has more of them than this, so nobody has to be about for every one.
  { id: 'small-things', of: () => SMALL_THINGS_IN_THE_BOOK, done: (_, save) => Math.min(smallThingsDone(save), SMALL_THINGS_IN_THE_BOOK), isOut: save => smallThingsDone(save) > 0 || smallThingToday(save) !== null },
]

/** What there is no such thing as all of, so the book only ever says how many, and is full without any of it. */
export type NoTopId = 'letters' | 'puzzles'
const noTops: readonly { id: NoTopId, done: (save: Save) => number }[] = [
  { id: 'letters', done: mendedAway },
  { id: 'puzzles', done: puzzlesDone },
]

export interface BookLine {
  id: RowId
  done: number
  of: number
  /** Not heard of yet, so the page keeps it to itself. */
  isBlank: boolean
}

export interface Book {
  lines: BookLine[]
  /** All of the lines together. */
  done: number
  of: number
  /** How many of each thing with no top, for the ones there is any of. */
  noTop: { id: NoTopId, done: number }[]
}

/** Everything there is to do, whoever you are. It only changes when something is added to the game. */
export const inTheBook = (village: Village): number => sum(bookRows.map(({ of }) => of(village)))

export function book(village: Village, save: Save): Book {
  const lines = bookRows.map(({ id, of, done, isOut }): BookLine => {
    const soFar = done(village, save)
    return { id, done: soFar, of: of(village), isBlank: soFar === 0 && isOut?.(save) === false }
  })
  return { lines, done: sum(lines.map(({ done }) => done)), of: inTheBook(village), noTop: noTops.map(({ id, done }) => ({ id, done: done(save) })).filter(({ done }) => done > 0) }
}

/** May has plenty in it already. */
export const isBookOut = ({ day }: Pick<Save, 'day'>): boolean => day >= data.fromDay

// What it gives you.

export type BookShellId = 'wood' | 'silk' | 'glow' | 'brass'
const SHELLS = data.shells as { id: BookShellId, share: number }[]
const mark = (id: BookShellId) => `shell-${id}`

export interface BookShell {
  id: BookShellId
  /** Out of 100. */
  share: number
  /** How much has to be done for it, of what there is now. */
  at: number
  isYours: boolean
}

/** The four plastics that come out of the book, and are never sold. One you have had is yours for good, whatever is added. */
export function bookShells(village: Village, save: Save): BookShell[] {
  const { done, of } = book(village, save)
  return SHELLS.map(({ id, share }) => {
    const at = Math.ceil(of * share / 100)
    return { id, share, at, isYours: save.seen.includes(mark(id)) || (isBookOut(save) && done >= at) }
  })
}

const hasAllShells = ({ seen }: Pick<Save, 'seen'>) => SHELLS.every(({ id }) => seen.includes(mark(id)))

/** Writes down the ones you have earned. The very same save when there is nothing new. */
export function keepBookShells(village: Village, save: Save): Save {
  if (hasAllShells(save))
    return save
  const fresh = bookShells(village, save).filter(({ id, isYours }) => isYours && !save.seen.includes(mark(id)))
  return fresh.length === 0 ? save : { ...save, seen: [...save.seen, ...fresh.map(({ id }) => mark(id))] }
}

// All of it.

/** In the save: how much there was the last time that was everything, and the last morning they all came round about it. */
export interface BookSoFar {
  counted: number
  day: number
}

/** The scene at the gate. */
export const EVERYTHING = 'that-is-everything'
/** How each of them is remembered to have said their one thing. */
export const AT_THE_GATE = 'gate-'

/** They are gone by dinner time. */
export const isEverybodyAtTheGate = ({ book: { day: came }, day, minute }: Pick<Save, 'book' | 'day' | 'minute'>): boolean => came === day && minute < data.gateUntil

export type HowFull = 'filling' | 'full' | 'more-now' | 'come-loose'

/** Full, or it was once and there is more in the game now, or it was and something has given way since. */
export function howFull(village: Village, save: Save): HowFull {
  const { done, of } = book(village, save)
  if (done >= of)
    return 'full'
  if (save.book.counted === 0)
    return 'filling'
  return of > save.book.counted ? 'more-now' : 'come-loose'
}

/**
 * Every morning: whatever plastic you have earned, and on the first after the last of it, everybody at your gate. If you
 * never went out they come again, and never on a big day, when they are all somewhere else. When something is added and you
 * do that too, Pat counts it all again. The very same save on any other morning.
 */
export function countUp(village: Village, morning: Save): Save {
  // Nobody is anywhere near half before the light, and the bed asks about a week of mornings at a time.
  if (!isBookOut(morning))
    return morning
  const save = keepBookShells(village, morning)
  const hasHeard = save.seen.includes(EVERYTHING)
  const of = inTheBook(village)
  if ((hasHeard && save.book.counted >= of) || bigDayIn(save, save.day) || !isAfterTheLight(save) || book(village, save).done < of)
    return save
  return { ...save, book: { counted: of, day: save.day }, seen: save.seen.filter(id => id !== EVERYTHING && !id.startsWith(AT_THE_GATE)) }
}
