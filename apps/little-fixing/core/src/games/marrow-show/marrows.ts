import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import numbers from './numbers.json'

/**
 * Six marrows on a table, in millimetres. Left alone, every marrow there has ever been is three times as long as it is wide,
 * and half as wide at the stalk end as it is in the middle. Two of these have not been left alone, and each of them has one
 * number that does not go with the other two.
 */

export const MEASURES = ['length', 'middle', 'stalk'] as const
export type Measure = typeof MEASURES[number]
export type Sizes = Readonly<Record<Measure, number>>

/** A bung in the end makes it longer, filler makes it fatter, and a sleeve makes the stalk end look like something. */
export type Help = 'bung' | 'filler' | 'sleeve'
const HELPS_WITH: Record<Help, Measure> = { bung: 'length', filler: 'middle', sleeve: 'stalk' }

export interface Marrow {
  who: Who
  /** What the callipers say. */
  sizes: Sizes
  /** What has been done to it, and how big it is without. */
  helped: { how: Help, really: Sizes } | null
}

/** In the order they are along the table. Places in it are what everything else here goes by. */
export type Show = readonly Marrow[]

export const OF_THEM = 6
export const ROSETTES = 3
const { smallest, step, threeToOne, twoToOne, gives, helped, nearEnough, pairs, others, helpedPlaces } = numbers
/** He has come second at every one of these there has been, so he is the second biggest of the ones that are all marrow. */
export const FITZ = numbers.secondEveryYear as Who

/** One that has been left alone, give or take a millimetre or two, because it is a marrow. */
function grown(dice: ReturnType<typeof bigDayDice>, wide: number): Sizes {
  const about = (mm: number, by: number) => mm + dice.int(-by, by)
  return { length: about(wide * threeToOne, gives.length), middle: about(wide, gives.middle), stalk: about(wide / twoToOne, gives.stalk) }
}

/** This year’s table. The two who have helped take turns, two at a time, so that nobody does it two years running. */
export function showFor(save: Pick<Save, 'seed' | 'day'>): Show {
  // Rolled as if for the first year, so that every year is the next two.
  const first = bigDayDice({ seed: save.seed, day: 1 }, 'marrow-show', 'who').int(0, pairs.length - 1)
  const pairOf = (year: number) => pairs[(first + year + pairs.length) % pairs.length]!
  const [pair, before] = [pairOf(yearOf(save.day)), pairOf(yearOf(save.day) - 1)]
  const dice = bigDayDice(save, 'marrow-show')
  const [one, two] = [dice.pick(helpedPlaces[0]!), dice.pick(helpedPlaces[1]!)]
  const places = [one, two === one ? two + 1 : two]
  // One of last year’s two is always back with a proper one, to say so.
  const back = dice.pick(before).who as Who
  const growers = [...others, ...pairs.flat().map(({ who }) => who)] as Who[]
  const rest = growers.filter(who => who !== back && !pair.some(helper => helper.who === who))
  const honest = dice.shuffle([back, ...dice.shuffle(rest).slice(0, OF_THEM - pair.length - 2)])
  honest.splice(1, 0, FITZ)
  const helpers = dice.shuffle(pair)
  const least = dice.int(smallest[0]!, smallest[1]!)

  // From the biggest to the smallest, a step at a time, and then along the table in any order.
  return dice.shuffle(Array.from({ length: OF_THEM }, (_, place): Marrow => {
    const really = grown(dice, twoToOne * Math.round((least + step * (OF_THEM - 1 - place)) / twoToOne))
    const helper = helpers[places.indexOf(place)]
    if (!helper)
      return { who: honest.shift()!, sizes: really, helped: null }
    const how = helper.how as Help
    const [from, to] = helped[how]
    return { who: helper.who as Who, sizes: { ...really, [HELPS_WITH[how]]: really[HELPS_WITH[how]] + dice.int(from!, to!) }, helped: { how, really } }
  }))
}

/** The three numbers added up, which is how big a marrow is, by the rules of the show. */
export const inAll = ({ length, middle, stalk }: Sizes): number => length + middle + stalk

/** What the length ought to be, going by the middle, and what the middle ought to be, going by the stalk end. */
export const oughtToBe = ({ middle, stalk }: Sizes) => ({ length: middle * threeToOne, middle: stalk * twoToOne })

/** The numbers do not go together. Everything there is to know is in the three of them. */
export function isOdd(sizes: Sizes): boolean {
  const ought = oughtToBe(sizes)
  return Math.abs(sizes.length - ought.length) > nearEnough.length || Math.abs(sizes.middle - ought.middle) > nearEnough.stalk
}

const placesOf = (show: Show, is: (marrow: Marrow) => boolean) => show.flatMap((marrow, at) => is(marrow) ? [at] : [])
export const helpedIn = (show: Show): number[] => placesOf(show, one => one.helped !== null)

/** First, second and third: the biggest three of the ones that are all marrow. */
export function rightOrder(show: Show): number[] {
  return placesOf(show, one => one.helped === null).toSorted((one, other) => inAll(show[other]!.sizes) - inAll(show[one]!.sizes)).slice(0, ROSETTES)
}
