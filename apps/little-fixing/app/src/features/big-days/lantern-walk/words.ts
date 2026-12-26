import type { lanternGame, Line, Save } from '@ld/little-fixing-core'
import { bigDayWords, lanternGame as game } from '@ld/little-fixing-core'

/** What the page of the Lantern Walk says itself. What everybody says at your elbow is in `core/src/story/big-days`. */

type Lantern = lanternGame.Lantern
type Thickness = lanternGame.Thickness

const { ACROSS, alongTheWay, EMPTY_PANE, howItShines, isLantern, PICTURE_IDS, pictureOf, picturesFor, thicknessAt } = game

const also = () => bigDayWords['lantern-walk']!.also!
export const says = ({ who, words }: Line) => who ? `${who}: ${words}` : words
const first = (which: string) => says(also()[which]![0]!)

export const TITLE = 'The Lantern Walk'
export const START = 'Wren: Draw on it. Thin lets the light out, and thick keeps it in. Or have one of mine to start you off.'
export const AGAIN = 'You turn the lamp down, and it’s only plastic again. You can change any of it.'

/** The four of them. The shorter name goes on the button. */
export const THICK = [
  { name: 'Thin', long: 'As thin as it goes' },
  { name: 'Middling', long: 'Middling' },
  { name: 'Thicker', long: 'Thicker' },
  { name: 'Thick', long: 'As thick as it goes' },
] as const

/** What everything in the folder is called. */
const NAMES: Record<lanternGame.PictureId, string> = {
  moon: 'The moon',
  star: 'A star',
  boat: 'The red boat',
  house: 'Wren’s house',
  cat: 'The cat',
  tree: 'A tree',
  mushroom: 'A mushroom',
  fish: 'A fish',
  lighthouse: 'The lighthouse',
  owl: 'An owl',
  mug: 'A mug of tea',
  heart: 'A heart',
  bee: 'A bee',
  pumpkin: 'A pumpkin',
  tram: 'The tram',
  anchor: 'An anchor',
  sunset: 'A sunset',
  snowflake: 'A snowflake',
  marrow: 'The marrow',
  gulls: 'Some gulls',
}

/** One page of the folder. */
export interface Sheet {
  id: string
  name: string
  lantern: Lantern
  /** What Wren says as you turn to it. */
  says: string
}

/** What is in it: whatever you have drawn since you sat down, last year’s if there was one, an empty one, and Wren’s twelve. */
export function folderFor(save: Save, before: Lantern, drawn: readonly Lantern[]): Sheet[] {
  return [
    { id: 'empty', name: 'An empty one', lantern: EMPTY_PANE, says: first('empty') },
    ...drawn.map((lantern, index) => ({ id: `yours-${index}`, name: index === 0 ? 'Yours' : `Yours, number ${index + 1}`, lantern, says: first('yours') })),
    ...isLantern(before) ? [{ id: 'before', name: 'Last year’s', lantern: before, says: first('lastYears') }] : [],
    ...picturesFor(save).map(id => ({ id, name: NAMES[id], lantern: pictureOf(id), says: first(`picture-${id}`) })),
  ]
}

const FROM_THE_FOLDER = new Map(PICTURE_IDS.map(id => [pictureOf(id), NAMES[id]]))

/** What somebody at your elbow says once it is lit. Light it again and it is somebody else. */
export function litWords(save: Save, lantern: Lantern, times: number): string {
  const { guesses, tooBright, tooDark } = also()
  const shine = howItShines(lantern)
  if (shine === 'glowed' && FROM_THE_FOLDER.has(lantern))
    return first('known')
  const lines = { glowed: guesses!, bright: tooBright!, dark: tooDark! }[shine]
  return says(lines[(alongTheWay(save).guesses + times) % lines.length]!)
}

/** One part of the way: where it is, and what is said there. */
export interface Part {
  at: 'allotments' | 'marrow' | 'street' | 'harbour' | 'quay'
  saying: string
}

/** The whole walk. A dark one goes round the marrow again, and a bright one has company. */
export function partsOfTheWay(save: Save, lantern: Lantern): Part[] {
  const along = alongTheWay(save)
  const shine = howItShines(lantern)
  const part = (at: Part['at'], which: string, index = 0): Part => ({ at, saying: says(also()[which]![index]!) })
  return [
    part('allotments', 'setOff', along.setOff),
    ...shine === 'dark' ? [part('marrow', 'roundAgain')] : [],
    part('street', 'street', along.street),
    ...shine === 'bright' ? [part('street', 'moths')] : [],
    part('harbour', 'harbour', along.harbour),
    part('quay', 'quay', along.quay),
  ]
}

const nameOf = (lantern: Lantern) => FROM_THE_FOLDER.get(lantern)?.replace(/^(An?|The|Some|Wren’s) /, (word: string) => word.toLowerCase().replace('wren’s', 'Wren’s'))

/** How a picture is on the pane, for somebody who cannot see it. */
function paneWords(lantern: Lantern): string {
  const thick = [...lantern].filter(thickness => Number(thickness) >= 2).length
  const name = nameOf(lantern)
  if (lantern === EMPTY_PANE)
    return 'with nothing on it'
  return `with ${name ? `${name} on it` : 'your own picture on it'}, and ${thick} of its ${ACROSS * ACROSS} squares thick`
}

export function pictureWords(lantern: Lantern, isLit: boolean): string {
  return isLit
    ? `Your lantern, lit, ${paneWords(lantern)}. Everything round it has gone gold.`
    : `Your lantern on Wren’s bench in the dusk, not lit yet, ${paneWords(lantern)}. It’s ten squares by ten.`
}

const WHERE: Record<Part['at'], string> = {
  allotments: 'Twelve lanterns going down through the allotments in the dark, one behind the other, and yours at the front.',
  marrow: 'Twelve lanterns going round the marrow, and then round it again.',
  street: 'Twelve lanterns going along the high street in the dark, past the lit windows, with yours at the front.',
  harbour: 'Twelve lanterns coming along the harbour, with yours at the front, and the sea beside them.',
  quay: 'Everybody along the quay, faces lit from underneath, and every lantern on the rail and again upside down in the water.',
}

export const partWords = (at: Part['at'], lantern: Lantern) => `${WHERE[at]} Yours is the one ${paneWords(lantern)}.`

/** The square you are on, for the button that A is, and for anybody who is counting. */
export function squareWords(lantern: Lantern, square: number): string {
  return `Row ${Math.floor(square / ACROSS) + 1}, square ${square % ACROSS + 1}: ${THICK[thicknessAt(lantern, square)]!.name.toLowerCase()} now`
}

export const layWords = (thickness: Thickness, lantern: Lantern, square: number) => `Lay ${THICK[thickness].name.toLowerCase()} here. ${squareWords(lantern, square)}`

/** The most there will ever be to say, so that there is always room for it. */
export const LONGEST = [START, AGAIN, ...Object.values(also()).flat().map(says)].reduce((one, other) => other.length > one.length ? other : one)
