import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import numbers from './numbers.json'

/**
 * Christmas dinner: five crackers, each pulled with somebody at the table, and a joke in every one. You say how you think
 * it ends, out of three. One of them is sensible, one is a bit odd, and the third is so bad that it has to be the one. What
 * you are after is the groan.
 */

export const CRACKERS = numbers.crackers
/** How many times somebody has to pull before it goes. Nobody can do it wrong, or too late. */
export const TUGS = numbers.tugs

export type JokeId
  = | 'stamp' | 'tram' | 'printer' | 'music-box' | 'fish' | 'marrow' | 'bees' | 'lobster' | 'train' | 'breakfast'
    | 'end' | 'brown' | 'computer' | 'piano' | 'sea' | 'scarecrow' | 'maybe' | 'wreck' | 'tender' | 'moon'
export type NoveltyId = 'comb' | 'frog' | 'tape' | 'spanner' | 'moustache' | 'die' | 'glass' | 'ring' | 'whistle' | 'puzzle'
/** What the joke says, what anybody would say who had thought about it, and something else altogether. */
export type Ending = 'groan' | 'sense' | 'odd'

/**
 * The twenty there are, and whoever each of them is for, who is always the one that gets it. Everybody has two, one for every
 * other year, so however few there are at the table nobody ever hears last year’s again.
 */
export const JOKES = numbers.jokes as { id: JokeId, who: Who, years: 'odd' | 'even' }[]
export const NOVELTIES = numbers.novelties as NoveltyId[]
const ENDINGS: readonly Ending[] = ['groan', 'sense', 'odd']

export interface Cracker {
  joke: JokeId
  /** On the other end of it. */
  who: Who
  /** The three ways it might finish, in the order they are on the page. */
  endings: Ending[]
  inside: NoveltyId
  /** Whoever gets the big half. It makes no difference to anything, and everybody looks. */
  isYours: boolean
}

type Year = Pick<Save, 'seed' | 'day'>

/** Five of them from so many along, in an order of the village’s own that never changes. */
function fiveOf<Thing>(save: Year, label: string, things: readonly Thing[], along: number): Thing[] {
  const inOrder = bigDayDice({ seed: save.seed, day: 1 }, 'christmas-dinner', label).shuffle([...things])
  return Array.from({ length: CRACKERS }, (_, index) => inOrder[(along * CRACKERS + index) % inOrder.length]!)
}

/** This year’s half of the jokes, told by whoever is here. Two years on, that half begins further along. */
function jokesFor(save: Year, here: readonly Who[]) {
  const year = yearOf(save.day)
  const theirs = JOKES.filter(({ years }) => years === (year % 2 === 1 ? 'odd' : 'even'))
  const known = theirs.filter(({ who }) => here.includes(who))
  return fiveOf(save, 'jokes', known.length < CRACKERS ? theirs : known, Math.floor(year / 2))
}

/** This year’s, for whoever is round the table. */
export function crackersFor(save: Year, here: readonly Who[]): Cracker[] {
  const inside = fiveOf(save, 'novelties', NOVELTIES, yearOf(save.day) - 1)
  return jokesFor(save, here).map(({ id: joke, who }, index) => {
    const dice = bigDayDice(save, 'christmas-dinner', joke)
    return { joke, who, endings: dice.shuffle([...ENDINGS]), inside: inside[index]!, isYours: dice.next() < 0.5 }
  })
}

/** What you have said to each so far, to go on from if the game is shut half way through the sprouts. */
export const asBookmark = (said: readonly Ending[]) => said.join(' ')
export const fromBookmark = (words = ''): Ending[] => words.split(' ').filter((word): word is Ending => (ENDINGS as readonly string[]).includes(word)).slice(0, CRACKERS)

export const groansIn = (said: readonly Ending[]) => said.filter(ending => ending === 'groan').length

/** Every one of them, enough of them, or hardly any. Nobody has ever been sorry about a joke that made sense. */
export function howItWent(said: readonly Ending[]): 'roof' | 'groans' | 'sense' {
  const { roof, groans } = numbers.groansFor
  const many = groansIn(said)
  return many >= roof ? 'roof' : many >= groans ? 'groans' : 'sense'
}
