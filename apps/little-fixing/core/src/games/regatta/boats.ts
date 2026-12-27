import type { Save, Who } from '../../rules/types'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import numbers from './numbers.json'

/**
 * The Regatta: six toy boats and three heats. You choose a hull and where the weight goes, and before each heat you set the
 * sail to the flag. After that nobody can do anything about it, which is the good part.
 */

export type HullId = 'wide' | 'long' | 'twin'
export type WeightAt = 'front' | 'middle' | 'back'
export type SailSet = 'in' | 'half' | 'out'
/** Where the wind comes from, looking the way the boats are going. */
export type Wind = 'ahead' | 'across' | 'behind'
export type Water = 'flat' | 'chop' | 'rollers'
/** You, or whoever’s boat it is. */
export type Sailor = 'you' | Who

export const HULLS = numbers.hulls as HullId[]
export const WEIGHTS = numbers.weights as WeightAt[]
export const SAILS = numbers.sails as SailSet[]
export const WINDS = numbers.winds as Wind[]
export const WATERS = Object.keys(numbers.waters) as Water[]
export const OTHERS = numbers.others as Who[]
export const { heats: HEATS } = numbers

export interface Boat {
  hull: HullId
  weight: WeightAt
}

export interface Regatta {
  /** The same all day, and never the same two years running. */
  water: Water
  /** One for each heat, and never the same for all three. */
  winds: Wind[]
  /** How well each of the others is set, heat by heat. The same sum as yours comes to. */
  others: { who: Who, scores: number[] }[]
  /** What you have painted on the back of yours. */
  name: string
}

export function regattaFor(save: Pick<Save, 'seed' | 'day'>): Regatta {
  const dice = bigDayDice(save, 'regatta', 'heats')
  // Rolled as if for the first year, so that every year is the next kind of water.
  const first = bigDayDice({ seed: save.seed, day: 1 }, 'regatta', 'water').int(0, WATERS.length - 1)
  const [one, other] = dice.shuffle(WINDS)
  const winds = dice.shuffle([one!, other!, dice.pick(WINDS)])
  const heats = winds.map(() => dice.shuffle(numbers.form).map(form => form + (dice.next() * 2 - 1) * numbers.onTheDay))
  return {
    water: WATERS[(first + yearOf(save.day)) % WATERS.length]!,
    winds,
    others: OTHERS.map((who, index) => ({ who, scores: heats.map(scores => scores[index]!) })),
    name: dice.pick(numbers.names),
  }
}

/** The hull that likes this water best, and where it wants the weight. */
export function bestFor(water: Water): Boat {
  const { hull, weight } = numbers.waters[water]
  return { hull: mostOf(hull), weight: mostOf(weight) }
}
export const sailFor = (wind: Wind): SailSet => mostOf(numbers.sail[wind])

function mostOf<Key extends string>(worth: Record<Key, number>): Key {
  return (Object.keys(worth) as Key[]).reduce((best, key) => worth[key] > worth[best] ? key : best)
}

/** How well a boat is set for a heat: so much for the hull, for the weight and for the sail. */
export function wellSet({ water }: Regatta, wind: Wind, { hull, weight }: Boat, sail: SailSet): number {
  return numbers.waters[water].hull[hull] + numbers.waters[water].weight[weight] + numbers.sail[wind][sail]
}

/** What is on the back of the sign when you are not there to see to it yourself. */
export const SAIL_IF_YOU_ARE_NOT_THERE: SailSet = 'half'
