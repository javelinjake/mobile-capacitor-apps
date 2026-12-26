import type { HowItWent } from '../../rules/big-day'
import type { Save, Who } from '../../rules/types'
import type { Show } from './marrows'
import { lastYearAt } from '../../rules/big-day'
import { FITZ, helpedIn, rightOrder } from './marrows'

/** What you make of them: who has a rosette, which two you think have been helped, and whether you say so. */

export interface Judging {
  /** First, second and third, by their places along the table. */
  rosettes: readonly number[]
  /** The ones with a question mark by them. */
  marked: readonly number[]
  /** You told everybody. */
  isSaid: boolean
}

export type Went = 'said' | 'quiet' | 'near' | 'popped' | 'left'

const areTheSame = (some: readonly number[], others: readonly number[]) => some.length === others.length && some.every(one => others.includes(one))

/** You have found both of them, and nobody else. */
export const hasFound = (show: Show, marked: readonly number[]): boolean => areTheSame(helpedIn(show), marked)
/** The rosettes that have gone to one that is not all marrow. It never stays a secret, with a pin in it. */
export const poppedIn = (show: Show, rosettes: readonly number[]): number[] => rosettes.filter(at => show[at]!.helped)
/** The ones you said something about that were as honest as the day is long. */
export const wronglySaid = (show: Show, { marked, isSaid }: Judging): number[] => isSaid ? marked.filter(at => !show[at]!.helped) : []

/** How it goes, and what is kept until next year: whether you said, and whose they were. */
export function howItWent(show: Show, judging: Judging): HowItWent & { went: Went } {
  const { rosettes, marked, isSaid } = judging
  const right = rightOrder(show).filter((at, place) => rosettes[place] === at).length
  const went = poppedIn(show, rosettes).length > 0 ? 'popped' : !hasFound(show, marked) ? 'near' : isSaid ? 'said' : 'quiet'
  return { went, place: right, answer: helpedIn(show).map(at => show[at]!.who).join(', ') }
}

/** Walked off with the callipers in your pocket. Somebody does it with string. */
export const LEFT: HowItWent = { went: 'left' }

/** Where you have put Fitz. It makes no difference. He comes second, and it is nobody’s doing, and it is not in the rules. */
export function fitzIs(show: Show, rosettes: readonly number[]): 'first' | 'second' | 'third' | 'nowhere' {
  return (['first', 'second', 'third'] as const)[rosettes.findIndex(at => show[at]!.who === FITZ)] ?? 'nowhere'
}

/** Who has which once he has. Whoever had the blue one has whatever he had, and would not have it any other way. */
export function settled(show: Show, rosettes: readonly number[]): number[] {
  const his = show.findIndex(({ who }) => who === FITZ)
  const [blue] = rosettes.slice(1)
  return rosettes.map((at, place) => place === 1 ? his : at === his ? blue! : at)
}

/** The two whose marrows you found out last year, and whether you said so. They have not forgotten either way. */
export function remembered(save: Save): { said: boolean, who: Who[] } | null {
  const { went, answer } = lastYearAt(save, 'marrow-show') ?? {}
  return (went === 'said' || went === 'quiet') && answer ? { said: went === 'said', who: answer.split(', ') as Who[] } : null
}
