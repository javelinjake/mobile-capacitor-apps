import type { FitState, Knack, Save } from '@ld/little-fixing-core'
import { find, isUnsigned, noRing, partWords, ringPrinted, village } from '@ld/little-fixing-core'

/** Everything the page about how much room to leave says. It tells you what each stop is like, and never which is right. */

/** What a gap that size is like, which is a fact and not a hint. */
const LIKE = [
  'No room at all. It would be the size you measured, and nothing more.',
  '0.1 mm all round. That’s about as thick as a piece of paper.',
  '0.2 mm all round. That’s two pieces of paper.',
  '0.3 mm all round. That’s a thin bit of card.',
  '0.4 mm all round. That’s about a fingernail.',
] as const

/** Said before you have touched anything: the first time, and once you have a feel for it. */
const BEFORE: Record<Knack, string> = {
  new: 'The one that’s lit is right. That’s just this once, to show you.',
  learning: 'How much room should there be round it?',
  hint: 'You’ve a feel for this now. It’s one of the ones that are lit.',
  usual: 'You know how this goes. Or it’s one of the ones that are lit.',
}

const RING = ringPrinted[0]!.words

export const titleFor = (part: string) => `Room for ${partWords[part]!.carry}`

export type Saying = 'before' | 'like' | 'ring'

export function sayingFor(saying: Saying, knack: Knack, { stop }: Pick<FitState, 'stop'>): string {
  return saying === 'before' ? BEFORE[knack] : saying === 'ring' ? RING : LIKE[stop]!
}

/** The longest of them all, for the room that is kept. */
export const LONGEST = [...LIKE, ...Object.values(BEFORE), RING].reduce((longest, words) => words.length > longest.length ? words : longest)

/** What whoever wants it says about how it is used. The answer is in there. */
export function clueFor(save: Save, part: string): string {
  const { fitClue, who } = find(village, part)
  return isUnsigned(save, part) ? `“${fitClue}” It isn’t signed.` : `“${fitClue}” ${who}`
}

/** What the picture is of, for anybody who cannot see it. */
export const pictureOf = (part: string, { stop }: Pick<FitState, 'stop'>) =>
  `${capital(partWords[part]!.carry)}, from the end, with ${stop === 0 ? 'no gap' : `a gap of ${(stop / 10).toFixed(1)} mm`} round it`

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** Under the button for a test ring: what it costs, or why there isn’t one to be had. */
export function ringNote(reason: 'known' | 'no-plastic' | 'late' | null, plastic: string, minutes: number): string {
  if (reason === 'known')
    return 'You’ve tried one of those. Anything crossed off is a long way out.'
  return reason ? noRing[reason] : `One print of ${plastic}, and ${minutes} minutes.`
}
