import type { bonfireGame, Line, Save, Who } from '@ld/little-fixing-core'
import { asItGoes, bigDayWords, bonfireThanks, bonfireTheirs, capital, fireworks, bonfireGame as game, wishWords } from '@ld/little-fixing-core'
import { theLongest } from '../the-longest'

/** What the page of Bonfire Night says itself. What everybody else says is in `core/src/story/big-days`. */

type Kind = bonfireGame.Kind
type Wish = bonfireGame.Wish
type Order = bonfireGame.Order

const { isGranted, KINDS, leftOf } = game

/** The seven kinds and a way to take one out again, in two rows of four. */
export const CHOICES: readonly (readonly (Kind | 'out')[])[] = [KINDS.slice(0, 4), [...KINDS.slice(4), 'out']]

const also = () => bigDayWords['bonfire-night']!.also!
export const says = ({ who, words }: Line) => who ? `${who}: ${words}` : words
const byWho = (which: string, who: Who) => says(also()[which]!.find(line => line.who === who) ?? also()[which]![0]!)
const only = (which: string) => says(also()[which]![0]!)

export const TITLE = 'Bonfire Night'
export const START = 'Noor: Choose what goes in number one. Or tap somebody, and they’ll tell you what they’d like.'
const ALL_PLEASED = 'Noor: That’s ten, and five out of five. I’m quite all right. It’s smoke. There’s no smoke yet. Say when.'
const PLEASED = ['nobody’s pleased yet', 'one person’s pleased', 'two people are pleased', 'three people are pleased', 'four people are pleased']
const pleased = (who: string) => `Noor: That’s ten, and ${who}. There is a way to please all five. Have another look, or say when.`
/** All ten of them are out, and this many have what they asked for, so that nobody only finds out once it is too late to change. */
export function full(wishes: readonly Wish[], order: Order): string {
  const happy = PLEASED[wishes.filter(wish => isGranted(wish, order) === true).length]
  return happy ? pleased(happy) : ALL_PLEASED
}
export const wishAsked = (wish: Wish) => says(wishWords(wish))
export const thanksFrom = (who: Who) => `${who}: ${bonfireThanks[who]}`
export const labelOn = (kind: Kind) => `Noor: ${fireworks[kind].label}`
export const kitHelps = () => only('kitHelps')
export const ready = () => only('ready')
export const dark = () => only('dark')
export const fire = () => only('fire')
/** Somebody cannot bear it. Fitz only wants his own back. */
export const notTheHat = (keeper: Who, isYours: boolean) => isYours ? byWho('hat', keeper) : byWho('hatBack', 'Fitz')

export const emptied = (tube: number) => `Number ${tube + 1} is empty again.`
export const nothingIn = (tube: number) => `There’s nothing in number ${tube + 1}.`
/** There are none left in the box, so it is one that was out already. */
export const moved = (kind: Kind, from: number, to: number) => `${capital(fireworks[kind].a)} has gone from number ${from + 1} to number ${to + 1}.`
export const isIn = (kind: Kind, tube: number) => `${capital(fireworks[kind].a)} is in number ${tube + 1}.`

/** The same, once all ten are out and there is only changing them over. */
export const changeOver = (kind: Kind, tube: number) => `${isIn(kind, tube)} Choose another, and they’ll change places.`

/** What gets said as number `at` goes up: by whoever had asked for it, or else by whoever is standing nearest. */
export function asItWent(save: Save, wishes: readonly Wish[], order: readonly Kind[], at: number): string {
  const whose = game.whoseWasIt(wishes, order, at)
  const kind = order[at]!
  return whose ? `${whose}: ${bonfireTheirs[whose]}` : says(asItGoes[kind][game.wordsFor(save, order, asItGoes[kind].length)[at]!]!)
}

/** For the button on a tube, in the picture. */
export const tubeWords = (order: Order, tube: number) => `Number ${tube + 1}: ${order[tube] ? fireworks[order[tube]].a : 'empty'}`
/** And the one on somebody who has asked for something. */
export function askerWords(wish: Wish, order: Order): string {
  const granted = isGranted(wish, order)
  return `${wish.who}, who ${granted === null ? 'is waiting to see' : granted ? 'has got what they asked for' : 'won’t get what they asked for like this'}`
}
export const kindWords = (box: readonly Kind[], order: Order, kind: Kind) => `${fireworks[kind].name}, ${leftOf(box, order, kind) === 0 ? 'none left in the box, so it’ll be one that’s out already' : `${leftOf(box, order, kind)} left`}`
export const nameOf = (kind: Kind) => fireworks[kind].name

/** What there is to see, for somebody who cannot. */
export function rackWords(order: Order, wishes: readonly Wish[]): string {
  const [out, happy] = [order.filter(kind => kind !== null).length, wishes.filter(wish => isGranted(wish, order) === true)]
  const people = `Behind them ${wishes.map(({ who }) => who).join(', ')} have each asked for something, and ${happy.length === 0 ? 'nobody has it yet' : `${happy.length} of the five have it now`}.`
  return `Ten tubes in the sand, at the end of the jetty in the dark, and ${out} of them ${out === 1 ? 'has a firework in it' : 'have a firework in them'}. ${people}`
}

const SEEN: Record<Kind, string> = {
  fountain: 'A fountain of gold sparks standing up out of the sea, as high as a house, and coming down again on both sides.',
  wheel: 'A wheel going round and round on its post, throwing sparks off its edges.',
  candle: 'Six balls of light going up one after another, each a different colour, and each opening like a small flower.',
  rocket: 'A line going up, and then a great round ball of coloured sparks that fills the sky, and slowly falls.',
  willow: 'A golden weeping willow, as big as the bay, with every branch coming slowly down to the water.',
  crackler: 'A soft ball of silver that goes off again at the ends, in a hundred little stars.',
  whistler: 'One thin wobbling line, going up into the dark, and nothing at all at the end of it.',
}
export function skyWords(kind: Kind | null) {
  return kind
    ? `${SEEN[kind]} It’s all there again upside down in the water, and the backs of everybody’s heads are lit up by it.`
    : 'The dark sea, the lighthouse and the pier, and everybody along the quay with their backs to you, looking up.'
}
export const DARK_WORDS = 'It’s dark, and there are more stars than there were. Nobody along the quay has moved.'
export const guyWords = (isYours: boolean) => `The guy, sitting on top of the bonfire in his wheelbarrow and ${isYours ? 'the hat you printed' : 'Fitz’s hat'}, with everybody round him.`
export const fireWords = (keeper: Who, isYours: boolean) => `The bonfire, taller than anybody, and everybody round it gone orange. ${isYours ? `${keeper} is standing next to it in a very good hat.` : 'Fitz has his hat on again.'}`

/** The most there will ever be to say, so that there is always room for it. */
export const LONGEST = theLongest([START, ALL_PLEASED, ...PLEASED.map(pleased), ...KINDS.map(labelOn), ...Object.values(also()).flat().map(says)])
