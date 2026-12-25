import type { OtherVillage, Part, Save } from '@ld/little-fixing-core'
import { areaName, countFitted, countIn, everyPart, hasCracked, isDone, isUnsigned, partsOf, partWords, stillToPrint, told, village, villageOf, wantsAnother } from '@ld/little-fixing-core'

/** What the pegboard says about one hook. A part nobody has asked for is never named: it is just a hook. */

export type PegState = 'made' | 'asked' | 'empty'

export function pegState(save: Save, id: string): PegState {
  if (isDone(village, save, id))
    return 'made'
  return save.asked.includes(id) ? 'asked' : 'empty'
}

/** Down the line they start again at one. */
function hookName({ id, number }: Part): string {
  const where = villageOf(id)
  return where ? `${where.name}, hook ${number}` : `Hook ${number}`
}

/** For the hook’s button: what is on it, or as much as you know about what is not. */
export function pegName(save: Save, part: Part): string {
  const state = pegState(save, part.id)
  return state === 'made' ? part.name : `${state === 'asked' ? part.name : hookName(part)}, not made yet`
}

export const pegTitle = (save: Save, part: Part): string => pegState(save, part.id) === 'empty' ? hookName(part) : part.name

/** "3 of 11", for a village’s own row. */
export const countedIn = (save: Save, one: OtherVillage): string => `${countIn(save, one)} of ${partsOf(one).length}`

/** How full it is: the sixty, or the row that what you are looking at hangs in. */
export function howFull(save: Save, part: Part | null): string {
  const where = part && villageOf(part.id)
  return where ? countedIn(save, where) : `${countFitted(village, save)} of ${village.parts.length}`
}

/** Who it was for, on which day, and what it changed. */
export function pegStory(save: Save, part: Part): string {
  const state = pegState(save, part.id)
  const isSecret = isUnsigned(save, part.id)
  if (state === 'empty')
    return 'An empty hook. Somebody needs this one, and hasn’t said so yet.'
  if (state === 'asked')
    return `${isSecret ? 'Somebody' : part.who} wants this. ${howFar(save, part)}`
  return `For ${isSecret ? 'somebody' : part.who}, day ${save.fitted[part.id]!.day}. ${since(save, part)}`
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

function since(save: Save, { id, who, opens }: Part): string {
  const { carry, mended } = partWords[id]!
  const isMany = told.isOrAre(carry) === 'are'
  if (hasCracked(village, save, id))
    return `${isMany ? 'They’ve' : 'It’s'} cracked since, and ${who} could do with another.`
  if (wantsAnother(village, save, id))
    return `${who} would like another one, just the same.`
  if (opens)
    return `${isMany ? 'They' : 'It'} let you into ${inASentence(areaName(village, opens))}.`
  return told.changes[id]?.[0]?.words ?? mended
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
