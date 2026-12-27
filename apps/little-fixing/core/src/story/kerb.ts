import type { Box, Thing } from '../games/apart'
import type { BreakId } from '../games/breaks'
import type { Line } from './types'
import { tell } from './say'

/** Everything said about kerb day and the bench. What is said of each thing, and of every bit of it, is in `games/things`. */

const capital = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}`
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const some = (count: number) => NUMBERS[count] ?? `${count}`

export const theNote = ({ note }: Pick<Thing, 'note'>): Line => tell(`“PLEASE TAKE,” says a note on it. “${note}”`)

/** The first one. Nobody has told you what any of this is for, and there was no bench in your room this morning. */
export const firstUnderArm: Line[] = [tell('Under your arm it goes. Bex has put a bench up in your room, for taking things like this apart.')]
export const underArm: Line[] = [tell('Under your arm it goes. It’ll keep on the bench until you fancy it.')]

export const skipEmpty: Line[] = [tell('A skip. NO TIPPING, it says. It’s nearly all other signs that say NO TIPPING.')]

/** What the jar is for, which is all there is to say at an empty bench. */
export function atTheJar(jar: number): Line[] {
  if (jar === 0)
    return [tell('The bench, with nothing on it. The jar’s empty. It’s very nearly tidy.')]
  return [
    tell(`Nothing to take apart. There ${jar === 1 ? 'is one screw' : `are ${some(jar)} screws and springs`} in the jar.`),
    tell('Any one of them will put right something you’ve mended that droops, sticks or rattles.'),
  ]
}

/** One from the jar has gone in. `left` is how many there are now. */
export const putRight = (left: number): Line[] => [tell(`One from the jar, and it’s as steady as anything. ${left === 0 ? 'That was the last of them.' : `${capital(some(left))} left.`}`)]

// On the page.
export const TAP_ONE = 'Nothing breaks. Take off whatever has nothing on top of it.'
export const BACK_TO_IT = 'It’s all where you left it.'
export const ALL_OUT = 'That’s the lot. And there in the middle is the bit that failed. Have a closer look.'
export const askWhy = ({ failed }: Pick<Thing, 'failed'>) => `This is ${failed.name}. What went wrong with it?`

/** Not that one. What it would look like if it were, which is what to look for. */
export const notThat: Record<BreakId, string> = {
  worn: 'Not worn, or it would have gone round and shiny. Have another look.',
  snapped: 'Not snapped, or it would be in two, with rough edges. Have another look.',
  melted: 'Not melted, or it would have sagged, with a drip on it. Have another look.',
  missing: 'It’s all there, so it isn’t that. Have another look at the end of it.',
}

export const rightAnswer = (thing: Thing, name: string) => `${name}. ${thing.failed.why}`
export const keptDrawing = ({ makes }: Pick<Thing, 'makes'>) => `You’ve kept the drawing you could make from it: ${makes}.`
/** The first time, what they are for. */
export function forTheJar(count: number, isFirst: boolean): string {
  return isFirst
    ? `And ${some(count)} screws for the jar. One puts right anything you’ve mended that droops, sticks or rattles.`
    : `And ${some(count)} for the jar, screws and springs.`
}

const isAre = (count: number) => count === 1 ? 'is' : 'are'
const inARow = (names: readonly string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

/** Pulled at, and held. `on` is what lies on it, `first` what to go for, and `stuck` what the thing itself says when nothing is on it. */
export function creaks(on: readonly string[], first: readonly string[], stuck?: string): string {
  if (on.length === 0)
    return `It creaks. ${stuck ?? 'Something’s still got hold of it.'}`
  const [holder] = on
  if (first.length > 0 && !on.some(name => first.includes(name)))
    return `It creaks. It’s further down than it looks. Start with ${first[0]}.`
  return `It creaks. ${capital(on.find(name => first.includes(name)) ?? holder!)} is still on it.`
}

/** Pulled at the bit in the middle, which nothing need be lying on: it waits for all of them. `first` is what to go for. */
export const notYetOut = (first: string): string => `That’s the bit that failed. It comes out last. Start with ${first}.`

/** Third by third across the picture, for somebody who is listening: "at the top left", "in the middle". */
export function whereOn([x, y, width, height]: Box): string {
  const across = ['left', '', 'right'][Math.min(2, Math.max(0, Math.floor((x + width / 2) / (100 / 3))))]!
  const down = ['top', '', 'bottom'][Math.min(2, Math.max(0, Math.floor((y + height / 2) / (80 / 3))))]!
  return across || down ? `at the ${[down, across].filter(Boolean).join(' ')}` : 'in the middle'
}

/** What a piece is, where it is, and what is on it. */
export function aloud(name: string, at: Box, on: readonly string[]): string {
  return `${capital(name)}, ${whereOn(at)}. ${on.length > 0 ? `${capital(inARow(on))} ${isAre(on.length)} on it.` : 'Nothing’s on it.'}`
}
