import type { ClueKind } from '../../games/thinking-of'
import type { AreaId } from '../../rules/types'
import { blown } from './blown'
import { evenings } from './evenings'
import { oneLines } from './lines'
import { rattles } from './rattles'
import { warm } from './warm'

export { blown, evenings, oneLines, rattles, warm }
export { everySound, FROM_WHERE, HEARD, itIs, itSounds, listenTo } from './rattles'

/** Every word about the small things there are to see to from January to March. What each of them is, is in `rules/small-things.json`. */

const all: Record<string, { hint: string, did: string }> = { ...blown, ...warm, ...oneLines, ...evenings, ...rattles }
export const hintFor = (id: string): string => all[id]!.hint
/** For the calendar, once it is done. */
export const didWords = (id: string): string => `You ${all[id]!.did}.`

export const PICK_IT_UP = 'Pick it up'
export const POUR_IT = 'Pour it on'
export const spendTheEvening = (who: string): string => `Spend the evening with ${who}`
/** For the line at the bottom, until it is one. */
export const thisEvening = (who: string): string => `Look in on ${who} this evening`

/** On the page with a patch on it. */
export const lineWords = {
  how: 'Slide along it, or tap the next square. Tap one you’ve done to go back.',
  covered: 'All of it, in one line.',
  stuck: 'Nowhere to go from there. Tap one you’ve done, to go back.',
  left: (count: number) => count === 1 ? 'One to go.' : `${count} to go.`,
  help: 'Show me one',
  again: 'Start again',
} as const

const WHERE: Partial<Record<AreaId, string>> = {
  home: 'at your house',
  street: 'on the high street',
  harbour: 'at the harbour',
  allotments: 'on the allotments',
  station: 'at the station',
  pier: 'on the pier',
  works: 'at the works',
  observatory: 'up at the observatory',
  lighthouse: 'at the lighthouse',
}
/** What they say about it. `fact` is what `FACTS` makes of the clue. */
export const clueWords: Record<ClueKind, (fact: string) => string> = {
  where: area => `It’s ${WHERE[area as AreaId]!}.`,
  plastic: plastic => `You made it in ${plastic}.`,
  pieces: count => count === 'one' ? 'There’s only the one of it.' : 'There’s more than one of it.',
  who: who => `It was for ${who}.`,
  letter: letter => `It starts with ${'AEFHILMNORSX'.includes(letter) ? 'an' : 'a'} ${letter}.`,
}
/** On the page for an evening. */
export const eveningWords = {
  question: 'What am I thinking of?',
  yes: ['That’s it!', 'Got it.', 'That’s the one.'],
  no: 'Not that one.',
  more: 'Go on',
  next: 'Another one',
  last: 'Time to go',
} as const
