import type { mendingGame } from '@ld/little-fixing-core'
import { BREAKS, breakCalled, mendingGame as game, mendingThings, village } from '@ld/little-fixing-core'

/** What the page of Mending Morning says itself. What everybody says about their own things is in `core/src/story/big-days/mending-morning-things.ts`. */

type Thing = mendingGame.BrokenThing
type Reading = mendingGame.Reading

export const TITLE = 'Mending Morning'
export const WHAT_BROKE = 'What went wrong with it?'
export const WHAT_NEXT = 'What should the next one be made of?'

export const wordsFor = ({ id }: Thing) => mendingThings[id]
const says = ({ who }: Thing, words: string) => `${who}: ${words}`

export function bagWords({ who }: Thing, index: number, count: number): string {
  if (index === 0)
    return `${who} puts a bag down in front of you, and looks at it, and looks at you.`
  return index === count - 1 ? `${who} is the last. It’s a small bag, and they’ve been holding it since nine.` : `It’s ${who} next, with a bag.`
}

export const outWords = (thing: Thing) => says(thing, wordsFor(thing).brings)
export const clueWords = (thing: Thing) => says(thing, wordsFor(thing).clue)
export const signWords = (thing: Thing) => wordsFor(thing).sign
export const FRONT_AGAIN = 'That’s the front of it again.'

/** Right or not, what it was, and then where it lives if you have heard: that is all there is to go on for the plastic. */
export function brokeWords(thing: Thing, broke: Reading['broke'], hasHeard: boolean): string {
  const { name, tell } = breakCalled(thing.broke)
  const was = broke === thing.broke ? `${name}. That’s what did it.` : `${thing.broke === 'missing' ? 'There’s a bit missing' : `It’s ${name.toLowerCase()}`}, this one.`
  return `${was} ${hasHeard ? clueWords(thing) : tell}`
}

export const afterWords = (thing: Thing, isRight: boolean) => says(thing, isRight ? wordsFor(thing).right : wordsFor(thing).taped)

/** Once it is settled: what the answer was, if that was not what you said. */
export function readWords(thing: Thing, { broke, plastic }: Reading): string {
  const [knewHow, knewWhat] = [broke === thing.broke, plastic === thing.plastic]
  if (knewHow && knewWhat)
    return 'You read it right.'
  const how = thing.broke === 'missing' ? 'a bit was missing' : `it was ${breakCalled(thing.broke).name.toLowerCase()}`
  if (knewWhat)
    return `${plastic} was right, but ${how}.`
  return knewHow ? `It wanted ${thing.plastic}, not ${plastic}.` : `This time ${how}, and it wanted ${thing.plastic}.`
}

export const goodFor = (plastic: string) => village.plastics.find(({ id }) => id === plastic)!.inShort

/** The most there will ever be to say, so that there is always room for it. */
export const LONGEST = game.THINGS.flatMap(thing => [
  outWords(thing),
  clueWords(thing),
  signWords(thing),
  ...BREAKS.flatMap(({ id }) => [brokeWords(thing, id, true), brokeWords(thing, id, false)]),
  afterWords(thing, true),
  afterWords(thing, false),
]).reduce((longest, words) => words.length > longest.length ? words : longest)

/** What there is to see, for somebody who cannot. The break itself is never named, only that there is one to look at. */
export function pictureWords(thing: Thing, { isShut, side, isMended, isTaped, mended, taped, left }: { isShut: boolean, side: 'front' | 'back', isMended: boolean, isTaped: boolean, mended: number, taped: number, left: number }): string {
  const out = isShut
    ? 'a paper bag, with something in it'
    : isMended
      ? `${wordsFor(thing).name}, as good as new`
      : isTaped ? `${wordsFor(thing).name}, with a lot of tape round it` : `${wordsFor(thing).name}, ${side === 'front' ? 'broken' : 'turned over, with a label tied to the back'}`
  return `A table with a checked cloth, and on it ${out}. ${mended} mended, ${taped} taped, ${left} still to come.`
}
