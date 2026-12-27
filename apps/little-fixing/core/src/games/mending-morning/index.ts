import type { PlasticId, Save, Who } from '../../rules/types'
import type { BreakId } from '../breaks'
import { bigDayDice } from '../../rules/big-day'
import { yearOf } from '../../rules/calendar'
import rules from './things.json'

/**
 * Mending Morning: eight people, each with something broken in a bag. You turn it over, look at how it broke and hear where
 * it lives, and say what went wrong and what to make the next one in. Nothing is ever timed, and everybody goes home with
 * theirs mended either way: when you are out, Len does it with tape.
 */

export type ThingId = 'coat-hook' | 'mixer-gear' | 'soap-dish' | 'points-roller' | 'cab-visor' | 'basket-clip' | 'satchel-loop' | 'trolley-wheel' | 'dinosaur' | 'castle' | 'frog' | 'tongs' | 'gate-pin' | 'clock-foot' | 'fridge-pull' | 'chess-queen' | 'gnome-hat' | 'blind-acorn' | 'pepper-mill' | 'pan-handle'

export interface BrokenThing {
  id: ThingId
  who: Who
  /** How it broke, and what the next one should be made of. */
  broke: BreakId
  plastic: PlasticId
}

/** What you said about one of them. */
export interface Reading { broke: BreakId, plastic: PlasticId }

const people = Object.entries(rules.people).map(([who, things]) => things.map(thing => ({ ...thing, who }) as BrokenThing))

/** All twenty, whoever they belong to. */
export const THINGS: readonly BrokenThing[] = people.flat()
export const thingCalled = (id: ThingId): BrokenThing => THINGS.find(thing => thing.id === id)!

/** Two things each, or three: after this many years everybody is back to the first, and it is the same eight again. */
export const YEARS_BEFORE_AGAIN = people.reduce((years, { length }) => {
  let both = years
  while (both % length > 0)
    both += years
  return both
}, 1)

/** What everybody brings when they are all this far down their own lists. */
export const bagsAt = (turn: number): BrokenThing[] => people.map(things => things[turn % things.length]!)

/**
 * This year’s eight, in the order they are standing in. Everybody has a list of their own and brings the next thing on it, so
 * nobody ever turns up with the same thing two years running. Where they start is the dice’s business.
 */
export function mendingMorningFor(save: Pick<Save, 'seed' | 'day'>): BrokenThing[] {
  // Rolled as if for the first year, so that every year is the one after the last.
  const from = bigDayDice({ seed: save.seed, day: 1 }, 'mending-morning').int(1, YEARS_BEFORE_AGAIN)
  return bigDayDice(save, 'mending-morning', 'queue').shuffle(bagsAt(from + yearOf(save.day)))
}

/** You were right about both. */
export const isReadRight = ({ broke, plastic }: BrokenThing, read: Reading): boolean => read.broke === broke && read.plastic === plastic

/** How one of them went home: with a new part on, or with Len’s tape. */
export type Settled = 'right' | 'taped'
const LETTERS: Record<string, Settled> = { r: 'right', t: 'taped' }

/** The ones seen to so far, in order, as a word to keep half way through: `rrt`. */
export const asBookmark = (settled: readonly Settled[]): string => settled.map(one => one[0]).join('')

/** And read back. There is always one left to do: a morning with nothing left in it is over. */
export const fromBookmark = (bookmark = ''): Settled[] => [...bookmark].flatMap(letter => LETTERS[letter] ?? []).slice(0, people.length - 1)

const ends = rules.ends as [string, number][]

/** How the morning went, from how many of the eight you were right about. */
export const howItWent = (right: number): string => ends.find(([, atLeast]) => right >= atLeast)![0]
