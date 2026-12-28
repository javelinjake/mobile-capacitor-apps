import type { Save } from '../rules/types'
import type { Next } from './guide'
import type { Outcome } from './outcome'
import { awayLetter, openedFromAway, toMeasureFromAway } from '../rules/away'
import { aboutWhat, readLetter, unread } from '../rules/letters'
import { chapterStories } from '../story/chapters'
import { partWords } from '../story/parts'
import { tell } from './outcome'

/** The mat inside the front door. One page reads any letter there is, whoever it is from, and whatever was in the envelope is measured there. */

const isPostcard = (id: string) => aboutWhat(id).kind === 'postcard'

export function matLabel(save: Save): string {
  const [first] = unread(save)
  if (first)
    return isPostcard(first.id) ? 'Read the postcard' : 'Read the letter'
  const broken = toMeasureFromAway(save)
  return broken ? `Measure ${partWords[broken]!.thing}` : 'Look at your letters'
}

export function atTheMat(save: Save): Outcome {
  const broken = unread(save).length > 0 ? null : toMeasureFromAway(save)
  return { save, says: [], then: broken ? { kind: 'measure', part: broken } : { kind: 'letters' } }
}

/**
 * You have read it, and it goes on the pile with the rest. Anything broken that came with it is in your notebook now, and
 * with nothing else to read you can have the callipers out while you are there.
 */
export function letterRead(save: Save, id: string): Outcome {
  const after = openedFromAway(readLetter(save, id), id)
  if (after === save || aboutWhat(id).kind !== 'away')
    return { save: after, says: [] }
  const { job } = awayLetter(Number(aboutWhat(id).about))
  return { save: after, says: tell(partWords[job]!.broken), ...unread(after).length === 0 ? { then: { kind: 'measure', part: job } } : {} }
}

/** What they are asking you to come and see: the first scene of the chapter it is about. */
const hasBeenToSee = ({ seen }: Save, chapter: string) => seen.includes(chapterStories[chapter]?.scenes[0]?.id ?? '')

/** Somebody in the village has written to ask you to come, so it is read before you go. Once you have been it is old news, and keeps until you are home. */
export function hasInvitation(save: Save): boolean {
  return unread(save).map(({ id }) => aboutWhat(id)).some(({ kind, about }) => kind === 'chapter' && !hasBeenToSee(save, about))
}

/** For the line at the bottom. */
export function letterWaiting(save: Save): Next | null {
  const waiting = unread(save)
  if (waiting.length === 0)
    return null
  const cards = waiting.filter(({ id }) => isPostcard(id)).length
  const one = cards === 1 ? 'There’s a postcard on the mat' : 'There’s a letter on the mat'
  const two = cards === 2 ? 'There are two postcards on the mat' : cards === 1 ? 'There’s a letter and a postcard on the mat' : 'There are two letters on the mat'
  return { words: waiting.length === 1 ? one : two, to: { room: 'kitchen', thing: 'mat' } }
}
