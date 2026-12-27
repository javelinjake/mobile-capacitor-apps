import type { eggGame, Who } from '@ld/little-fixing-core'
import type { Step } from './steps'
import { eggWords, eggGame as game, hardWords, hidingWords, huntWords, seekerWords, whereWords } from '@ld/little-fixing-core'

/** What the page of the Egg Hunt says itself. What everybody says about eggs is in `core/src/story/big-days/egg-hunt-game.ts`. */

type HiddenEgg = eggGame.HiddenEgg
type Seeker = eggGame.Seeker

export const TITLE = 'The Egg Hunt'

const COUNTED = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`

/** Puts in who it is, where it is and how many. A number is only given a capital when the sentence starts with it. */
export function filled(words: string, { who = '', place, number = 0 }: { who?: string, place?: string, number?: number }): string {
  return words
    .replaceAll('{who}', who)
    .replaceAll('{place}', place ? hidingWords[place]!.name : '')
    .replace(/^\{number\}/, capital(COUNTED[number]!))
    .replaceAll('{number}', COUNTED[number]!)
}

export const START = `Marta: ${huntWords.start}`
export const ASKED = `Marta: ${huntWords.asked}`
export const READY = `Marta: ${huntWords.ready}`

/** “Wren: up high. Bea: inside things. Kit: by some food.” It is there the whole time that you are hiding them. */
export const whereTheyLook = (seekers: readonly Seeker[]) => seekers.map(({ who, where }) => `${who}: ${whereWords[where]}.`).join(' ')
export const thinksWords = ({ who, where }: Seeker) => `${who}: ${seekerWords[who]!.thinks[where]}`

/** Where you are, what sort of place that is, and how hard it would be to see the one in your hand. */
export function placeWords(egg: HiddenEgg): string {
  return `${capital(hidingWords[egg.place]!.name)}. ${hardWords[game.howHard(egg)]}`
}
/** In small letters under it: who would look there, if anybody. */
export function sortOf(place: string, seekers: readonly Seeker[]): string {
  const { where } = game.placeOf(place)
  const who = seekers.find(seeker => seeker.where === where)?.who
  return `It’s ${whereWords[where]}. ${who ? `${who} would look there.` : 'Nobody’s said that they’ll look there.'}`
}
/** The same, once you have picked a different egg up: that is what has just changed, so it comes first. */
export function forThisOne(egg: HiddenEgg, seekers: readonly Seeker[]): string {
  const who = seekers.find(({ where }) => where === game.placeOf(egg.place).where)?.who
  return `${hardWords[game.howHard(egg)]} ${who ? `${who} would look.` : 'Nobody’s said they would.'}`
}
export const putWords = (place: string) => hidingWords[place]!.put
export const eggName = (kind: eggGame.EggKind) => eggWords[kind].name
export const aboutEgg = (kind: eggGame.EggKind) => eggWords[kind].about
export const hereAlready = ({ place, kind }: HiddenEgg) => `${capital(hidingWords[place]!.name)}. There’s a ${eggWords[kind].name.toLowerCase()} one there already.`
export const LAST_YEARS = 'There’s an egg here already. It’s last year’s. You’d forgotten all about it. So had everybody.'

/** Everything there is to say at one step of the watching: what happens, and in small letters what they say about it. */
export function stepWords(step: Step, year: number): { says: string, small: string } {
  const words = seekerWords[step.who]!
  if (step.type === 'sets')
    return { says: `${step.who}: ${words.sets}`, small: step.moved ? filled(huntWords.moved, { place: step.moved }) : `${step.who} thinks that they’re ${whereWords[step.where]}.` }
  if (step.type === 'old')
    return { says: filled(huntWords.old, { who: step.who, place: step.egg.place }), small: '' }
  if (step.type === 'back') {
    const { some, one, none } = words.back
    const says = step.found > 1 ? some : step.found === 1 ? one : none
    return { says: `${step.who}: ${filled(says, { number: step.found })}`, small: step.found > step.shown ? filled(huntWords.more, { number: step.found }) : '' }
  }
  const lines = step.isFound ? words.found : words.past
  const place = hidingWords[step.egg.place]!
  return { says: filled(step.isFound ? place.found : place.past, { who: step.who }), small: `${step.who}: ${lines[(step.nth + year * 2) % lines.length]}` }
}
export const lookingWords = (who: Who) => `${who}’s having a look.`

/** How it all came out, and the one thing that you know and they do not. */
export function overWords({ left }: eggGame.Hunt): string {
  const [first] = left
  return left.length > 1 ? filled(huntWords.moreLeft, { place: first!.place, number: left.length }) : filled(huntWords.oneLeft, { place: first!.place })
}
export const countWords = (hidden: number) => hidden === 0 ? 'Twelve to hide.' : hidden === game.EGGS ? 'All twelve hidden.' : `${capital(COUNTED[hidden]!)} hidden, ${COUNTED[game.EGGS - hidden]} to go.`

const longer = (one: string, other: string) => other.length > one.length ? other : one
/** The most there will ever be to say, so that there is always room for it. */
export const LONGEST = [
  START,
  ASKED,
  READY,
  ...Object.values(eggWords).map(({ about }) => about),
  ...Object.values(hidingWords).flatMap(({ put, past, found }) => [put, filled(past, { who: 'Mrs Lall' }), filled(found, { who: 'Mrs Lall' })]),
  ...Object.entries(seekerWords).flatMap(([who, { thinks, back }]) => [...Object.values(thinks), ...Object.values(back)].map(words => `${who}: ${words}`)),
].reduce(longer)
export const LONGEST_SMALL = Object.entries(seekerWords).flatMap(([who, { past, found }]) => [...past, ...found].map(words => `${who}: ${words}`)).reduce(longer)

/** What there is to see, for somebody who cannot. */
export function pictureWords(place: string, egg: string | null, eggs: number): string {
  const { room } = game.placeOf(place)
  return `${room === 'garden' ? 'Your own garden' : 'The high street'}, close to: ${hidingWords[place]!.name}. ${egg ?? 'Nothing is hidden there.'} ${capital(COUNTED[eggs]!)} hidden altogether.`
}
export function lookingPicture(step: Step): string {
  const doing = step.type === 'sets' ? 'setting off to look for eggs' : step.type === 'back' ? 'back, with everything that there was to find' : `looking for eggs, close to: ${hidingWords[step.egg.place]!.name}`
  return `${step.who}, ${doing}. Everybody on the street is watching, and trying not to.`
}
