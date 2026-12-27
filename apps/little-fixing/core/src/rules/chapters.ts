import type { Save, Village, VillageId } from './types'
import written from './chapters.json'
import { isDone } from './items'
import { hasMetMerrin, isOtherLightOn } from './other-light'
import { isAllPutRight } from './sets'
import { hasBeenTo, isVillage, isVillageOpen, villages } from './villages'

/**
 * The chapters of the story, in the order the page tells them. A chapter is a row in `chapters.json`, and its words are in
 * `story/chapters`. One of three kinds: a part of the story so far, which goes from one repair to another; a village down
 * the line, which counts only once it is in `villages.json`; and a story with rules of its own, which says here when it can
 * begin and when it is over. How to add one is in docs/products/little-fixing/reference/adding-a-chapter.md.
 */

export interface Chapter {
  id: string
  /** The version of the game it came with. */
  since: string
  /** It begins when this part goes in, and ends when that one does. */
  from?: string
  until?: string
  isVillage?: true
  /** There is a letter about it, the first morning anybody can begin it. */
  hasLetter?: true
}

interface OwnRules {
  canBegin: (village: Village, save: Save) => boolean
  isOver: (village: Village, save: Save) => boolean
}

/** Every story with rules of its own. A new one is a line here. */
export const ownRules: Record<string, OwnRules> = {
  'other-light': { canBegin: (_, save) => isOtherLightOn(save), isOver: (_, save) => hasMetMerrin(save) },
}

/** Every row, with the villages that are still being built. For the check: anything else wants `chapters`. */
export const everyRow = written as Chapter[]
/** The first version there was. Nothing in it was ever new to anybody. */
export const FIRST_VERSION = everyRow[0]!.since

const hasRow = (id: string) => everyRow.some(chapter => chapter.id === id)
/** A village nobody has written a row for is still a village, and the check says that it wants one. */
const unlisted = villages.filter(({ id }) => !hasRow(id)).map(({ id }): Chapter => ({ id, since: FIRST_VERSION, isVillage: true }))

export const chapters: Chapter[] = [...everyRow.filter(({ id, isVillage: isOne }) => !isOne || isVillage(id)), ...unlisted]

export function canBegin(village: Village, save: Save, { id, from, isVillage: isOne }: Chapter): boolean {
  if (isOne)
    return isVillageOpen(save, id as VillageId)
  return ownRules[id]?.canBegin(village, save) ?? (from === undefined || isDone(village, save, from))
}

export function isChapterOver(village: Village, save: Save, { id, until, isVillage: isOne }: Chapter): boolean {
  if (isOne)
    return isAllPutRight(village, save, id as VillageId)
  return ownRules[id]?.isOver(village, save) ?? (until !== undefined && isDone(village, save, until))
}

export type Progress = 'to-come' | 'now' | 'over'

/** Where you are with one. You are not in the middle of a village until you have been there. */
export function progressOf(village: Village, save: Save, chapter: Chapter): Progress {
  const hasBegun = canBegin(village, save, chapter) && (!chapter.isVillage || hasBeenTo(save, chapter.id as VillageId))
  if (!hasBegun)
    return 'to-come'
  return isChapterOver(village, save, chapter) ? 'over' : 'now'
}
