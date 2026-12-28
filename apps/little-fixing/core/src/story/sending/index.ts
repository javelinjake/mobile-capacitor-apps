import type { AwayLetter } from '../../rules/away'
import type { LetterWords, Stranger } from '../chapters/types'
import type { HandedOn } from './handed-on'
import type { FarWords } from './types'
import { farPlaces, KEEPS, readPrintLetter } from '../../rules/sending'
import { sinceThen, writerOf } from '../away'
import { handedOn } from './handed-on'
import { firstPlaces } from './places-one'
import { secondPlaces } from './places-two'

export { handedOn } from './handed-on'
export type { FarWords } from './types'

/** Every word about a printer for somebody else: the letter that asks, Pat’s map, and what each place writes back. */

export const farWords: Record<string, FarWords> = { ...firstPlaces, ...secondPlaces }

/** The first of the pens there has it for the first printer, and the next for the next one. */
const PENS = 3
const writer = (place: string, go: number): Stranger => writerOf({ place: farPlaces.findIndex(({ id }) => id === place), writer: (go - 1) % PENS } as AwayLetter)

/** "the bakery, Upper Dribble", and "the bakery", for where there is less room. */
export const farName = (place: string): string => writer(place, 1).place
export const farShort = (place: string): string => farName(place).split(', ')[0]!

/** What the bedtime page calls it. */
export const printerFor = (place: string): string => `A printer for ${farShort(place)}`

/** The letter that starts it. It is from the first place that ever wrote. */
export function ideaWords(): LetterWords {
  return {
    from: writer('ferry', 1),
    about: 'A question from the ferry hut',
    says: [
      'It’s the ferry hut. This isn’t about anything broken. We’ve been talking, and we’ve got a question.',
      'Could we do what you do? We’d want a printer. We’d want somebody to tell us which way up it goes.',
      'We asked your post office what it’d cost to send one. Pat’s put a map up, so you can see how far we are.',
      'There’s no hurry. We only thought that if you’d got one going spare, we’d look after it.',
    ],
  }
}

/** Each of the ones it can be handed on to, in turn, and never the same from two places at once. */
export const handedTo = (place: string, go: number) => handedOn[(farPlaces.findIndex(({ id }) => id === place) * 5 + go - KEEPS - 1) % handedOn.length]!

export const passedOn = ({ to, made, says }: HandedOn): string[] => [`Thank you! We’ve got two, so this one’s gone to ${to}.`, `The first thing they made was ${made}.`, says]

function bodyOf(place: string, go: number, news: keyof Pick<FarWords, 'hoped' | 'other' | 'next' | 'later'>): string[] {
  const words = farWords[place]!
  if (go === 1)
    return [words[news]]
  if (go <= KEEPS)
    return [words.second]
  return passedOn(handedTo(place, go))
}

/** What comes back from there. */
export function printWords(about: string): LetterWords | undefined {
  const letter = readPrintLetter(about)
  if (!letter)
    return undefined
  const { place, go, news } = letter
  // They sign off once. By the next letter you know them, and it would be the very same words again.
  const isFirst = go === 1 && news !== 'next' && news !== 'later'
  return {
    from: writer(place, go),
    about: go === 1 && news === 'next' ? 'What they made next' : go === 1 && news === 'later' ? 'How it’s all going' : go > KEEPS ? 'A printer that was handed on' : go === 1 ? 'The first thing they made' : 'Another printer',
    says: [...bodyOf(place, go, news), ...isFirst ? [sinceThen[place]!.bye] : []],
  }
}

export const sendingWords = {
  title: 'Somewhere else',
  label: 'Look at Pat’s map',
  intro: 'Everywhere that’s written to you. Pat can send a printer to any of them.',
  /** Nobody has room for a printer that has not come yet. */
  onItsWay: 'It’s gone. They’ll write when they’ve made something.',
  spools: 'What goes in with it? One spool, or two.',
  noSpools: 'It’ll want something to print with.',
  another: 'They’ve got one. They could always use another.',
  handOn: 'They’ve got two. They say they’ll hand the next one on to somebody who hasn’t.',
  short: (pounds: string) => `It’ll be ${pounds}. That’s mostly the journey.`,
  sent: (place: string) => `That’s gone to ${place}. Pat’s tied a bit of wool on the map.`,
  newMap: 'There’s a map up at Pat’s',
} as const

/** For the line at the bottom, once there is the money for one. */
export const couldSend = (place: string): string => `You could send a printer to ${place}`

/** Who made it, for something small on your shelf that came from one of them. Nothing for anything else. */
export function whoSent(item: string): string | null {
  const from = farPlaces.find(({ gift }) => gift === item)
  return from ? `They made it at ${farShort(from.id)}` : null
}
