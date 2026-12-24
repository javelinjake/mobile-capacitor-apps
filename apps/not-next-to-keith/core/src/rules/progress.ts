import type { FeudId } from '../family/feuds'
import type { StoryPiece } from '../family/stories'
import type { Person, Wedding } from '../types'
import type { Playing } from './playing'
import type { Save } from './save'
import { GAME } from '../config'
import { lineAfter } from '../family/after-lines'
import { feudsAt, piecesFound, STORIES } from '../family/stories'
import { isArchive, isFreeArchive } from './archive'
import { startPlaying } from './playing'
import { finishDaily } from './streak'
import { openingSeating } from './table'
import { isDaily } from './today'

export const INTRO_IDS = ['first', 'second'] as const

export function isIntro(id: string): boolean {
  const intros: readonly string[] = INTRO_IDS
  return intros.includes(id)
}

export function isSolvedAlready(save: Save, id: string): boolean {
  return save.solved[id] !== undefined
}

export function weddingsSolved(save: Save): number {
  return Object.keys(save.solved).length
}

/** The introduction wedding to play next, or nothing once both are done or skipped. */
export function introToPlay(save: Save): typeof INTRO_IDS[number] | undefined {
  return save.skippedIntro ? undefined : INTRO_IDS.find(id => !isSolvedAlready(save, id))
}

/**
 * Whether a wedding is open. Today's always is. So are the introduction, a few in each archive size, and anything
 * already solved. Missed dailies and the rest of the archive open with the purchase. Tomorrow never does.
 */
export function isOpen(save: Save, id: string, today: string): boolean {
  if (isDaily(id))
    return id === today || (id < today && (save.noAds || isSolvedAlready(save, id)))
  if (isArchive(id))
    return save.noAds || isFreeArchive(id) || isSolvedAlready(save, id)
  return isIntro(id)
}

/** The wedding as it was left, or a fresh start. */
export function pickUpWhereLeft(save: Save, wedding: Wedding): Playing {
  const saved = save.tables[wedding.id]
  if (!saved)
    return startPlaying(wedding)
  const people = [...wedding.couple, ...wedding.guests]
  const isSameWedding = (Object.keys(saved.seating) as Person[]).every(person => people.includes(person))
  return isSameWedding ? { ...saved, before: [] } : startPlaying(wedding)
}

/** Whether anybody has been given a chair yet, beyond those already sitting when it opened. */
export function isUnderWay(save: Save, wedding: Wedding): boolean {
  const { seating } = pickUpWhereLeft(save, wedding)
  return Object.keys(seating).length > Object.keys(openingSeating(wedding)).length
}

/** Puts a half-finished wedding away. */
export function keepTable(save: Save, id: string, playing: Playing): Save {
  const { before: _before, ...table } = playing
  return { ...save, tables: { ...save.tables, [id]: table } }
}

function meet(met: readonly Person[], people: readonly Person[]): Person[] {
  return [...met, ...people.filter(person => !met.includes(person))]
}

function countFeuds(save: Save, here: readonly FeudId[]): Save['feuds'] {
  const feuds = { ...save.feuds }
  for (const id of here)
    feuds[id] = (feuds[id] ?? 0) + 1
  return feuds
}

/** The story pieces between two saves: what this wedding turned up. */
export function newPieces(before: Save, after: Save): StoryPiece[] {
  return Object.values(STORIES).flatMap((story) => {
    const had = piecesFound(before.feuds[story.id] ?? 0)
    const has = piecesFound(after.feuds[story.id] ?? 0)
    return story.pieces.slice(had, has)
  })
}

/**
 * Finishing a wedding: the result is kept, the streak moves if it was today's, new relatives go in the album, and any
 * feud at the table is one wedding nearer its next piece. Solving one again changes nothing.
 */
export function finishWedding(save: Save, wedding: Wedding, playing: Playing, today: string): Save {
  const { [wedding.id]: _done, ...tables } = save.tables
  if (isSolvedAlready(save, wedding.id))
    return { ...save, tables }

  const people = wedding.answer
  const result = {
    seconds: Math.round(playing.seconds),
    keithMoves: playing.keithMoves,
    hints: playing.hintsShown.length,
    line: lineAfter(wedding, save.lastCouple),
  }
  const { streak, bestStreak, lastDaily } = finishDaily(save, wedding.id, today)
  return {
    ...save,
    tables,
    solved: { ...save.solved, [wedding.id]: result },
    streak,
    bestStreak,
    ...(lastDaily === undefined ? {} : { lastDaily }),
    met: meet(save.met, people),
    feuds: countFeuds(save, feudsAt(people)),
    lastCouple: [...wedding.couple],
  }
}

/** One free hint each wedding, and any already seen can be read again. The purchase makes them all free. */
export function isHintFree(save: Save, playing: Playing, hint: number): boolean {
  return save.noAds || playing.hintsShown.includes(hint) || playing.hintsShown.length < GAME.freeHints
}

/** The purchase is offered once, after the seventh wedding. */
export function shouldOfferPurchase(save: Save): boolean {
  return !save.noAds && !save.offered && weddingsSolved(save) >= GAME.offerAfter
}

/** The reminder is offered once, after the third wedding. */
export function shouldOfferReminder(save: Save): boolean {
  return !save.reminderOffered && !save.settings.reminder.on && weddingsSolved(save) >= GAME.reminderAfter
}

/** One full-screen ad after a wedding is solved, at most twice a day, and never once they have paid. */
export function mayShowAd(save: Save, today: string): boolean {
  const shownToday = save.ads.day === today ? save.ads.shown : 0
  return !save.noAds && shownToday < GAME.adsPerDay
}

export function countAd(save: Save, today: string): Save {
  const shownToday = save.ads.day === today ? save.ads.shown : 0
  return { ...save, ads: { day: today, shown: shownToday + 1 } }
}
