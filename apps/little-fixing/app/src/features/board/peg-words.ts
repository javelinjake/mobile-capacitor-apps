import type { Part, Save } from '@ld/little-fixing-core'
import { areaName, countFitted, dayInWords, everyPart, hasCracked, isDoingAgain, isDone, isNeatJob, isUnsigned, lookOf, partWords, stillToPrint, told, village, wantsAnother } from '@ld/little-fixing-core'
import { countedIn, rowOf } from './peg-rows'

/** What the pegboard says about one hook. A part nobody has asked for is never named: it is just a hook. */

export type PegState = 'made' | 'asked' | 'empty'

export function pegState(save: Save, id: string): PegState {
  if (isDone(village, save, id))
    return 'made'
  return save.asked.includes(id) ? 'asked' : 'empty'
}

/** Every row under the sixty starts again at one. */
function hookName(part: Part): string {
  const row = rowOf(part)
  return row ? `${row.name}, hook ${row.parts.findIndex(({ id }) => id === part.id) + 1}` : `Hook ${part.number}`
}

/** For the hook’s button: what is on it, or as much as you know about what is not. */
export function pegName(save: Save, part: Part): string {
  const state = pegState(save, part.id)
  if (state === 'made')
    return isNeatJob(village, save, part.id) ? `${part.name}, on a brass hook` : part.name
  return `${state === 'asked' ? part.name : hookName(part)}, not made yet`
}

export const pegTitle = (save: Save, part: Part): string => pegState(save, part.id) === 'empty' ? hookName(part) : part.name

/** How full it is: the sixty, or the row that what you are looking at hangs in. */
export function howFull(save: Save, part: Part | null): string {
  const row = part && rowOf(part)
  return row ? countedIn(save, row) : `${countFitted(village, save)} of ${village.parts.length}`
}

/** What nobody is waiting for, by where it comes from. */
const EMPTY: Record<string, string> = {
  quest: 'An empty hook. Nobody needs this one, but somebody would like it.',
  you: 'An empty hook. Something at home hasn’t come off in your hand yet. Give it time.',
}

/** Who it was for, on which day, and what it changed. */
export function pegStory(save: Save, part: Part): string {
  const state = pegState(save, part.id)
  const isSecret = isUnsigned(save, part.id)
  if (state === 'empty')
    return EMPTY[part.comesFrom ?? ''] ?? 'An empty hook. Somebody needs this one, and hasn’t said so yet.'
  if (part.comesFrom === 'you')
    return state === 'asked' ? `This one’s for your own house. ${howFar(save, part)}` : `For your own house, on ${dayInWords(save.fitted[part.id]!.day, save.day)}. ${since(save, part)}`
  if (state === 'asked')
    return `${isSecret ? 'Somebody' : part.who} wants this. ${howFar(save, part)}`
  return `For ${isSecret ? 'somebody' : part.who}, on ${dayInWords(save.fitted[part.id]!.day, save.day)}. ${since(save, part)}`
}

function howFar(save: Save, { id, pieces = 1 }: Part): string {
  const fitted = save.fitted[id]?.pieces ?? 0
  if (fitted > 0)
    return `${fitted} of the ${pieces} pieces ${fitted === 1 ? 'is' : 'are'} in.`
  if (!save.measured.includes(id))
    return 'You haven’t measured it yet.'
  return stillToPrint(village, save, id) > 0 ? 'It’s measured, and ready to print.' : 'It’s on its way.'
}

/** "The harbour" and "High street", as they go in the middle of a sentence. */
const inASentence = (name: string) => name.startsWith('The ') ? `the ${name.slice(4)}` : `the ${name.toLowerCase()}`

/** "The pegs" are, and "the catch" is. */
const isPlural = (id: string) => told.isOrAre(partWords[id]!.carry) === 'are'

function since(save: Save, { id, who, opens, comesFrom }: Part): string {
  const { mended } = partWords[id]!
  const isMany = isPlural(id)
  if (hasCracked(village, save, id))
    return `${isMany ? 'They’ve' : 'It’s'} cracked since, and ${comesFrom === 'you' ? 'the house' : who} could do with another.`
  if (isDoingAgain(village, save, id))
    return `You’re making ${isMany ? 'them' : 'it'} again, ${whatFor(save, id)}. What’s in still works.`
  const wrong = lookOf(village, save, id)
  if (wrong)
    return wrong
  if (wantsAnother(village, save, id))
    return `${who} would like another one, just the same.`
  if (opens)
    return `${isMany ? 'They' : 'It'} let you into ${inASentence(areaName(village, opens))}.`
  return told.changes[id]?.[0]?.words ?? mended
}

/** A hook that is brass already stays brass, whatever is showing on the one that is in now. */
function whatFor(save: Save, id: string): string {
  return isNeatJob(village, save, id) ? `to put ${isPlural(id) ? 'them' : 'it'} right` : 'for a brass hook'
}

/** On the button that puts it back in the notebook. */
export function againWords(save: Save, id: string): string {
  return `Make ${isPlural(id) ? 'them' : 'it'} again, ${whatFor(save, id)}`
}

/** The hook to look at first: the last thing you made, or nothing at all on the first morning. */
export function newestPeg(save: Save): Part | null {
  const made = everyPart(village).filter(({ id }) => isDone(village, save, id))
  return made.reduce<Part | null>((newest, part) => !newest || save.fitted[part.id]!.day >= save.fitted[newest.id]!.day ? part : newest, null)
}

/** How many copies you have sold, once the save counts them. Until then nobody knows, so nothing is said. */
export function soldSoFar(save: Save & { sold?: Record<string, number> }, id: string): number | null {
  return save.sold ? save.sold[id] ?? 0 : null
}
