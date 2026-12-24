/** The words the whole game is built from. One file, so a clue can never mean one thing to the maker and another to the player. */

export const PEOPLE_IDS = ['keith', 'jean', 'nan', 'mo', 'dev', 'sofia', 'ray', 'bev', 'tony', 'pat', 'chloe', 'marcus', 'priya', 'tom'] as const
export type Person = typeof PEOPLE_IDS[number]

export const FEATURE_IDS = ['cake', 'kitchen', 'speaker', 'door'] as const
export type Feature = typeof FEATURE_IDS[number]

/** Clues about two people. */
export const PAIR_KINDS = ['apart', 'together', 'opposite', 'leftOf', 'oneBetween'] as const
export type PairKind = typeof PAIR_KINDS[number]

/** Clues about one person and a place in the room. */
export const PLACE_KINDS = ['atFeature', 'notAtFeature'] as const
export type PlaceKind = typeof PLACE_KINDS[number]

export type ClueKind = PairKind | PlaceKind

export interface PairClue { kind: PairKind, a: Person, b: Person }
export interface PlaceClue { kind: PlaceKind, a: Person, feature: Feature }
export type Clue = PairClue | PlaceClue

/** A clue as the family says it. */
export type SpokenClue = Clue & { words: string }

export type Seats = 6 | 8 | 10

/** A nudge from Nan. It lights up clues and chairs and says why. It never seats anyone. */
export interface Hint {
  /** The guest it helps with. It is not shown once they are in the right chair. */
  about: Person
  title: string
  says: string
  /** Which clues to light up, by their place in the list. */
  clues: number[]
  /** Which chairs to light up. */
  chairs: number[]
}

export interface Wedding {
  /** The date for a daily ('2027-01-04'), or a name for the rest ('hall-07', 'first'). */
  id: string
  seats: Seats
  /** Always chairs 0 and 1. */
  couple: [Person, Person]
  guests: Person[]
  /** The chairs near each thing in the room. */
  features: Partial<Record<Feature, number[]>>
  clues: SpokenClue[]
  /** Who sits where. The index is the chair. */
  answer: Person[]
  hints: Hint[]
  /** How many times round the clues it takes to finish. One or two is gentle, five or more is a proper sit-down. */
  rounds: number
  /** Guests already in their chairs when it opens. Only the very first wedding has any. */
  seated?: Person[]
}

/** Which chair each person is in. Somebody who is still standing is not in it. */
export type Seating = Partial<Record<Person, number>>

export type ClueState = 'yes' | 'no' | 'not yet'
