import type { regattaGame as game, Line, RegattaRacer } from '@ld/little-fixing-core'
import { chipsWords, offWords, regattaGame, regattaWords, slipWords } from '@ld/little-fixing-core'

/** What the page of the Regatta says itself. What Mags and Olwen say is in `core/src/story/big-days/regatta-race.ts`. */

export const said = ({ who, words }: Line) => who ? `${who}: ${words}` : words
const longest = (lines: readonly string[]) => lines.reduce((one, other) => other.length > one.length ? other : one)
const every = (...tables: Record<string, Line>[]) => tables.flatMap(lines => Object.values(lines)).map(said)

export const TITLE = 'The Regatta'
export const ASK = 'Ask Mags'
export const TO_THE_START = 'To the start'
export const LET_GO = 'Let go!'
export const SHOUT = 'Shout!'
export const AND_THEN = 'And then?'
export const TO_THE_FINISH = 'Skip'
export const NEXT_HEAT = 'Next heat'
export const PRIZES = 'The prizes'

export const HULL_WORDS: Record<game.HullId, string> = { wide: 'Wide', long: 'Long', twin: 'Two' }
export const WEIGHT_WORDS: Record<game.WeightAt, string> = { front: 'Front', middle: 'Middle', back: 'Back' }
export const SAIL_WORDS: Record<game.SailSet, string> = { in: 'In', half: 'Half out', out: 'Out' }
const HULLS_IN_WORDS: Record<game.HullId, string> = { wide: 'a wide hull', long: 'a long hull', twin: 'two hulls side by side' }
const NOSES: Record<game.WeightAt, string> = { front: 'nose down', middle: 'level', back: 'nose up' }
const WATERS: Record<game.Water, string> = { flat: 'flat water', chop: 'little pointy waves', rollers: 'long slow rollers' }

export function slipPicture({ water, name }: game.Regatta, { hull, weight }: game.Boat): string {
  return `Your boat, “${name}”, tied up in the harbour, on ${WATERS[water]}. It has ${HULLS_IN_WORDS[hull]}, and it sits ${NOSES[weight]}.`
}

export const nameOf = (who: game.Sailor) => who === 'you' ? 'You' : who
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth', 'last'] as const
export const placeWords = (index: number) => PLACES[index]!

export function coursePicture({ water, name }: game.Regatta, heat: number, wind: game.Wind, sail: game.SailSet): string {
  return `Heat ${heat + 1} of ${regattaGame.HEATS}. Six toy boats on the line, on ${WATERS[water]}, with everybody along the harbour wall. ${slipWords.flags[wind].words} The sail on “${name}” is ${SAIL_WORDS[sail].toLowerCase()}.`
}

export function raceIsOver(order: readonly game.Sailor[]): string {
  return `They are all in. ${order.map((who, index) => `${nameOf(who)} ${placeWords(index)}`).join(', ')}.`
}

/** How that heat went for you, and how you stand. */
export function heatWords(place: number, standings: readonly game.Standing[], isLast: boolean): string {
  const now = standings.findIndex(({ who }) => who === 'you')
  const [first] = standings
  if (!isLast)
    return `You came ${placeWords(place)}. ${now === 0 ? 'You’re in front.' : `That makes you ${placeWords(now)} so far. ${nameOf(first!.who)} is in front.`}`
  return now === 0 ? `You came ${placeWords(place)}, and that’s all three heats. It’s you. You’ve won it.` : `You came ${placeWords(place)}. Over all three, ${nameOf(first!.who)} has it, and you’re ${placeWords(now)}.`
}

/** Kit, to whoever has come last. When that is you, you hear it from Kit soon enough. */
export function chipsFor(standings: readonly game.Standing[]): Line[] {
  const { who } = standings.at(-1)!
  return who === 'you' ? [] : [chipsWords[who as Exclude<RegattaRacer, 'you'>]]
}

export const LONGEST_OF_THE_SLIP = longest(every(slipWords.waters, slipWords.hulls, slipWords.weights, slipWords.hints))
export const LONGEST_OF_THE_HEATS = longest([...offWords.map(said), ...every(...Object.values(regattaWords), slipWords.flags, slipWords.sails)])
