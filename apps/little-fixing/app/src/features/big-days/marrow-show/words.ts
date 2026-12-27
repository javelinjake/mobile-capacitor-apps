import type { marrowGame as game, Grower, Line } from '@ld/little-fixing-core'
import { growers, joyceSays, marrowGame, marrowLines } from '@ld/little-fixing-core'

/** What the page of the Marrow Show says itself. What everybody at it says is in `core/src/story/big-days/marrow-table.ts`. */

export const said = ({ who, words }: Line) => who ? `${who}: ${words}` : words

export const TITLE = 'The Marrow Show'
export const MEASURE_NAMES: Record<game.Measure, string> = { length: 'Length', middle: 'Middle', stalk: 'Stalk end' }
export const NOT_YET = '...'
export const MEASURE_IT = 'Measure it'
export const NEXT_ONE = 'Next one'
export const THE_ROSETTES = 'The rosettes'
export const BEFORE = 'The one before'
export const AFTER = 'The one after'
export const QUESTION_MARK = 'Question mark'
export const MARK_IT = 'Mark it'
export const MARKED = 'Marked'
export const ASK_JOYCE = 'Ask Joyce'
export const SIX_MARROWS = 'Six marrows'
export const BACK = 'Go back'
export const THATS_THE_ORDER = 'That’s it'
export const SAY_NOTHING = 'Say nothing'
export const SAY_SO = 'Say so'
export const AND_THEN = 'And then?'
export const THE_END = 'Show’s over'

/** What Joyce has to say, one after another, for as long as you go on asking. */
export const JOYCE = [joyceSays.rule, joyceSays.order]

export const PLACES = ['first', 'second', 'third'] as const
const and = (names: readonly string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** So far, on one of them, for somebody who cannot see it. */
export function closeUpPicture(show: game.Show, at: number, done: readonly game.Measure[], isMarked: boolean): string {
  const { who, sizes } = show[at]!
  const known = marrowGame.MEASURES.filter(measure => done.includes(measure)).map(measure => `${MEASURE_NAMES[measure].toLowerCase()} ${sizes[measure]}`)
  return `Marrow ${at + 1} of ${show.length}, on a white cloth. The card says “${growers[who as Grower].card}”, and it’s ${who}’s. ${known.length > 0 ? `In your notebook: ${known.join(', ')}.` : 'You haven’t measured it.'}${isMarked ? ' It has your question mark by it.' : ''}`
}

export function standPicture(show: game.Show, rosettes: readonly number[]): string {
  const given = rosettes.map((at, place) => `${show[at]!.who}’s is ${PLACES[place]}`)
  return `Six marrows on two steps, and whoever grew them, standing behind. ${given.length > 0 ? `${and(given)}.` : 'There are three rosettes to give out.'}`
}

/** What you have in your notebook about one, under its name. */
export const totalOf = (sizes: game.Sizes, done: readonly game.Measure[]) => done.length === marrowGame.MEASURES.length ? String(marrowGame.inAll(sizes)) : NOT_YET

export function markedWords(show: game.Show, marked: readonly number[]): string {
  return `You’ve a question mark by ${and(marked.map(at => `${show[at]!.who}’s`))}. Nobody’s seen your notebook.`
}

export const LONGEST = Object.values(marrowLines).flat().map(said).reduce((one, other) => other.length > one.length ? other : one)
