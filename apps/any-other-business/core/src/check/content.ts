import type { Choice, Motion, Side } from '../types'
import { FACT_IDS, isFactId } from '../content/facts'
import { isRegularId } from '../content/regulars'
import { WELCOME } from '../rules/term'
import { METERS } from '../types'

/** What a motion may be. 110 characters still fits the card in large print. */
export const LIMITS = {
  text: 110,
  label: 22,
  title: 32,
  aside: 48,
  /** How far a meter’s changes may add up to, as a share of all of them. */
  lean: 0.1,
}

const SIDES: Side[] = ['yes', 'no']

function choicesOf(motion: Motion): Choice[] {
  return SIDES.map(side => motion[side])
}

function tooLong(what: string, text: string, limit: number): string[] {
  return text.length > limit ? [`${what} is ${text.length} characters. The most is ${limit}: “${text}”`] : []
}

function wordingProblems(motion: Motion): string[] {
  const words = [motion.text, motion.title, motion.aside, motion.yes.label, motion.no.label]
  return [
    ...tooLong('The text', motion.text, LIMITS.text),
    ...tooLong('The title', motion.title, LIMITS.title),
    ...tooLong('The aside', motion.aside, LIMITS.aside),
    ...choicesOf(motion).flatMap(choice => tooLong('A label', choice.label, LIMITS.label)),
    ...(words.some(text => /['"]/.test(text)) ? ['It has straight quotes. Use ’ and “ ”.'] : []),
  ]
}

/** Every fact that something can set. */
function factsThatCanBeSet(deck: Motion[]): Set<string> {
  return new Set(deck.flatMap(motion => choicesOf(motion).map(choice => choice.sets)).filter(fact => fact !== undefined))
}

function factProblems(motion: Motion, settable: Set<string>): string[] {
  const mentioned = [...(motion.needs ?? []), ...(motion.without ?? []), ...choicesOf(motion).flatMap(choice => [choice.sets, choice.clears])]
  const unknown = mentioned.filter(fact => fact !== undefined && !isFactId(fact))
  const neverSet = (motion.needs ?? []).filter(fact => !settable.has(fact))
  return [
    ...unknown.map(fact => `There is no fact called “${fact}”.`),
    ...neverSet.map(fact => `It needs “${fact}”, which nothing ever sets.`),
  ]
}

function moveProblems(motion: Motion): string[] {
  if (motion.id === WELCOME)
    return []
  return SIDES.filter(side => METERS.every(meter => !motion[side].moves[meter])).map(side => `Saying ${side} moves nothing.`)
}

function followUpProblems(motion: Motion, deck: Motion[], promised: Set<string>): string[] {
  const missing = choicesOf(motion)
    .map(choice => choice.followUp?.motion)
    .filter(id => id !== undefined && !deck.some(other => other.id === id))
  return [
    ...missing.map(id => `It leads to “${id}”, which doesn’t exist.`),
    ...(motion.waits && motion.id !== WELCOME && !promised.has(motion.id) ? ['It waits to be a follow-up, and nothing leads to it.'] : []),
  ]
}

function duplicates(deck: Motion[], what: (motion: Motion) => string): string[] {
  const seen = new Set<string>()
  return deck.map(what).filter(value => seen.has(value) || !seen.add(value))
}

/** Everything wrong with the deck, in words, each starting with the motion’s id. An empty list means it can ship. */
export function contentProblems(deck: Motion[]): string[] {
  const settable = factsThatCanBeSet(deck)
  const promised = new Set(deck.flatMap(motion => choicesOf(motion).map(choice => choice.followUp?.motion)).filter(id => id !== undefined))
  const problems = deck.flatMap(motion => [
    ...(isRegularId(motion.regular) ? [] : [`There is no regular called “${motion.regular}”.`]),
    ...wordingProblems(motion),
    ...factProblems(motion, settable),
    ...moveProblems(motion),
    ...followUpProblems(motion, deck, promised),
  ].map(problem => `${motion.id}: ${problem}`))
  return [
    ...problems,
    ...duplicates(deck, motion => motion.id).map(id => `${id}: Two motions have this id.`),
    ...duplicates(deck, motion => motion.text).map(text => `Two motions say “${text}”.`),
    ...FACT_IDS.filter(fact => !settable.has(fact)).map(fact => `Nothing ever sets the fact “${fact}”.`),
  ]
}
