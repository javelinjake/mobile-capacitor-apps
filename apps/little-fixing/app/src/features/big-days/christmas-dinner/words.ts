import type { christmasGame, Line, Who } from '@ld/little-fixing-core'
import { bigDayWords, christmasGame as game, jokes, novelties } from '@ld/little-fixing-core'
import { theLongest } from '../the-longest'

/** What the page of Christmas dinner says itself. The jokes, and what everybody says about them, are in `core/src/story/big-days`. */

export const TITLE = 'Christmas Dinner'
const { CRACKERS } = game
type Cracker = christmasGame.Cracker
type Ending = christmasGame.Ending

const COUNTED = ['No', 'One', 'Two', 'Three', 'Four', 'Five']
const ORDER = ['first', 'second', 'third', 'fourth', 'last']
const says = ({ who, words }: Line) => who ? `${who}: ${words}` : words
const pudding = () => bigDayWords['christmas-dinner']!.also!.pudding!.map(says)

export function offered(who: Who, at: number) {
  return at === 0
    ? `${who} has got hold of the other end of the first one. Have a good pull. Nobody’s ever hurt a cracker.`
    : `${who} has got hold of the other end of the ${ORDER[at]} one.`
}
export const PULLING = [
  'Nothing. It’s only stretched. Everybody’s stopped eating to watch.',
  'It creaked. Somebody’s got their fingers in their ears, and somebody else has got theirs in the custard.',
]
export function burst({ who, isYours, inside }: Cracker) {
  return isYours
    ? `Bang! You’ve got the big half. In it there’s ${novelties[inside]}. ${who} has got the joke.`
    : `Bang! ${who} has got the big half, and gives you what was in it: ${novelties[inside]}.`
}
export const reads = ({ who, joke }: Cracker) => `${who} reads it out. “${jokes[joke].asks}”`
export const reacts = ({ who, joke }: Cracker, ending: Ending) => `${who}: ${jokes[joke].says[ending]}`
/** What the whole table says, in one word, over everybody’s heads. */
export const CRIES: Record<Ending, string> = { groan: 'Ohhhh', sense: 'Hm', odd: 'Eh?' }

/** What Wren says when you ask her. The third time, it gets out. */
const HINTS = [
  'Wren: It’s the WORST one! It’s ALWAYS the worst one!',
  'Wren: Which one makes your face go funny? It’s that one!',
]
const PLACES = ['TOP', 'MIDDLE', 'BOTTOM'] as const
const gotOut = (place: typeof PLACES[number]) => `Wren: It’s the ${place} one! I SAID it! I wasn’t going to say it! I’m going to live under the table!`
export const hint = ({ endings }: Cracker, asked: number) => HINTS[asked] ?? gotOut(PLACES[endings.indexOf('groan')]!)

export const answerWords = (joke: christmasGame.JokeId, ending: Ending) => jokes[joke].ends[ending]
export const LONGEST_ANSWER = theLongest(Object.values(jokes).flatMap(({ ends }) => Object.values(ends)))

/** How it is going, a line for each thing. */
export function tally(at: number, said: readonly Ending[], won: readonly christmasGame.NoveltyId[]): string[] {
  const groans = game.groansIn(said)
  return [
    said.length === CRACKERS ? 'That’s all five of them.' : `Cracker ${at + 1} of ${CRACKERS}.`,
    said.length === 0 ? 'No groans yet.' : `${COUNTED[groans]} ${groans === 1 ? 'groan' : 'groans'} so far.`,
    won.length === 0 ? '' : `By your plate, there’s ${novelties[won.at(-1)!]}.`,
  ]
}

export const lightsOut = () => pudding()[0]!
export const comesIn = () => pudding()[1]!

/** Before it is in the room. */
export const LIGHTS_OUT = 'The café with the lights out, and everybody looking at the counter. A small blue light is coming round the end of it.'
/** All there is to see, for somebody who cannot. */
export function partyWords(everybody: readonly Who[], isYours: boolean, won: readonly christmasGame.NoveltyId[], hasPudding: boolean): string {
  if (hasPudding)
    return 'The café with the lights out. There’s a round pudding on the table with small blue flames on the top of it, and everybody’s faces in the light of it, all with a hat on.'
  const hats = isYours ? 'a paper hat that you printed' : 'a paper hat made of chip paper'
  const byYou = won.length === 0 ? '' : ` By your plate: ${won.map(id => novelties[id]).join(', ')}.`
  return `The whole of the café, from your chair: a long table with a red cloth, and dinner all the way along it, and ${everybody.join(', ')} on the other side of it, each with ${hats} on.${byYou}`
}

/** The most there will ever be to say, so that there is always room for it. */
export function longestOf(crackers: readonly Cracker[]): string[] {
  return theLongest([
    ...PULLING,
    ...HINTS,
    ...PLACES.map(gotOut),
    ...pudding(),
    ...crackers.flatMap((cracker, at) => [offered(cracker.who, at), burst(cracker), reads(cracker), ...(['groan', 'sense', 'odd'] as const).map(ending => reacts(cracker, ending))]),
  ])
}
