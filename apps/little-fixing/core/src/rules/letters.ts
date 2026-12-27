import type { Save, Village } from './types'
import { canBegin, chapters } from './chapters'

/**
 * Letters come through the front door, and wait on the mat. There are different kinds, and the mat does not know one from
 * another: a new kind is a line in `KINDS`, and its words are in `story/letters.ts`. An id is the kind and then whatever it
 * is about, so `chapter:other-light`.
 */

export interface Letter {
  id: string
  /** The day it came. */
  day: number
  isRead?: true
}

export interface LetterKind {
  /** What its ids begin with. */
  kind: string
  /** Everything it would send this morning, the soonest wanted first. It need not look at what has come already. */
  due: (village: Village, morning: Save) => string[]
  /** Whether this version of the game knows the letter. One that it does not is let go of. */
  isKnown: (about: string) => boolean
}

/** A chapter you can begin and have not finished, for everybody, whatever else they have done. */
const aboutChapters: LetterKind = {
  kind: 'chapter',
  due: (village, save) => chapters.filter(chapter => chapter.hasLetter && canBegin(village, save, chapter)).map(({ id }) => id),
  isKnown: about => chapters.some(({ id, hasLetter }) => id === about && hasLetter),
}

/** The kinds, in the order they go through the door when there is only room for some of them. */
export const KINDS: LetterKind[] = [aboutChapters]

/** Nobody ever comes down to a pile. The rest come when there is room. */
export const MOST_ON_THE_MAT = 2

export const unread = ({ letters }: Pick<Save, 'letters'>): Letter[] => letters.filter(({ isRead }) => !isRead)

/** Whatever has come this morning, on top of what is there. No letter ever comes twice. The very same save when there is none. */
export function lettersCome(village: Village, morning: Save, kinds: readonly LetterKind[] = KINDS): Save {
  const room = MOST_ON_THE_MAT - unread(morning).length
  if (room <= 0)
    return morning
  const hasCome = new Set(morning.letters.map(({ id }) => id))
  const fresh = kinds.flatMap(({ kind, due }) => due(village, morning).map(about => `${kind}:${about}`)).filter(id => !hasCome.has(id)).slice(0, room)
  return fresh.length === 0 ? morning : { ...morning, letters: [...morning.letters, ...fresh.map((id): Letter => ({ id, day: morning.day }))] }
}

export function readLetter(save: Save, id: string): Save {
  if (!unread(save).some(letter => letter.id === id))
    return save
  return { ...save, letters: save.letters.map(letter => letter.id === id ? { ...letter, isRead: true } : letter) }
}

/** "chapter" and "other-light", out of `chapter:other-light`. */
export function aboutWhat(id: string): { kind: string, about: string } {
  const colon = id.indexOf(':')
  return { kind: id.slice(0, colon), about: id.slice(colon + 1) }
}

export function isKnownLetter(id: string): boolean {
  const { kind, about } = aboutWhat(id)
  return KINDS.some(one => one.kind === kind && one.isKnown(about))
}
