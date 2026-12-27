import type { FitState, Knack, PlasticId, Save } from '@ld/little-fixing-core'
import { everyPart, find, FIT, FIT_STOPS, isUnsigned, noRing, partWords, ringPrinted, village, whoseIs } from '@ld/little-fixing-core'

/** Everything the page about how much room to leave says. It tells you what each stop is like, and never which is right. */

/** What a gap that size is like, which is a fact and not a hint. */
const LIKE = [
  'No room at all. The size you measured, and nothing more.',
  '0.1 mm all round. That’s about a piece of paper.',
  '0.2 mm all round. That’s two pieces of paper.',
  '0.3 mm all round. That’s a thin bit of card.',
  '0.4 mm all round. That’s about a fingernail.',
] as const

/** Said before you have touched anything: the first time, and once you have a feel for it. Which of them it is goes by the part. */
const BEFORE: Record<Knack, readonly string[]> = {
  new: ['The one that’s lit is right. Just this once, to show you.'],
  // Dov only says it the once, and it is all anybody needs to know. Which of the three this is, is the puzzle.
  learning: ['A bit to stay, more to come off, more again to turn.'],
  hint: [
    'You’ve a feel for this now. It’s one of the ones that are lit.',
    'One of the lit ones. You’d have said so yourself.',
    'It’s down to the ones that are lit. You’re getting good.',
  ],
  usual: [
    'You know how this goes. Or it’s one of the ones that are lit.',
    'Another of these. It’ll be one of the lit ones.',
    'You could do this in your sleep. The lit ones are there if not.',
    'Your thumbs know this one. If they don’t, look at the lit ones.',
    'One of the lit ones, and you know which. You nearly always do.',
  ],
}

const RING = ringPrinted[0]!.words

export const titleFor = (part: string) => `Room for ${partWords[part]!.carry}`

export type Saying = 'before' | 'like' | 'ring'

export function sayingFor(saying: Saying, knack: Knack, part: string, { stop }: Pick<FitState, 'stop'>): string {
  return saying === 'before' ? beforeFor(knack, part) : saying === 'ring' ? RING : LIKE[stop]!
}

/** The same every time you open it for one part, and something else for the next. */
function beforeFor(knack: Knack, part: string): string {
  const fits = everyPart(village).filter(({ fit }) => fit !== undefined)
  return BEFORE[knack][fits.findIndex(({ id }) => id === part) % BEFORE[knack].length]!
}

function longestOf(all: readonly string[]): string {
  return all.reduce((longest, words) => words.length > longest.length ? words : longest)
}

/** The longest of them all, for the room that is kept. */
export const LONGEST = longestOf([...LIKE, ...Object.values(BEFORE).flat(), RING])

/** What whoever wants it says about how it is used. The answer is in there. */
export function clueFor(save: Save, part: string): string {
  const { fitClue } = find(village, part)
  return isUnsigned(save, part) ? `“${fitClue}” It isn’t signed.` : `“${fitClue}” ${whoseIs(village, save, part)}`
}

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** What the picture is of, for anybody who cannot see it. */
export function pictureOf(part: string, { stop }: Pick<FitState, 'stop'>) {
  return `${capital(partWords[part]!.carry)}, from the end, with ${stop === 0 ? 'no gap' : `a gap of ${FIT_STOPS[stop]} mm`} round it`
}

const KNOWN = 'You’ve tried one of those.'

/** Beside the button for a test ring: what it costs, or why there isn’t one to be had. */
export function ringNote(reason: 'known' | 'no-plastic' | 'late' | null, plastic: PlasticId): string {
  if (reason === 'known')
    return KNOWN
  return reason ? noRing[reason] : `One print of ${plastic}, and ${FIT.ringMinutes} minutes.`
}

/** The longest of those, for the room that is kept. */
export const LONGEST_NOTE = longestOf([KNOWN, ...Object.values(noRing), ringNote(null, 'Nylon')])
