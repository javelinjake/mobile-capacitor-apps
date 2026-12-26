import type { Line } from '@ld/little-fixing-core'
import { bearWords, cushionWords, feteGame as game, hooplaWords } from '@ld/little-fixing-core'

/** What the three pages of the Fete say themselves. Everybody’s own words are in `core/src/story/big-days/fete-stalls.ts`. */

export const said = ({ who, words }: Line) => who ? `${who}: ${words}` : words
const longer = (one: string, other: string) => other.length > one.length ? other : one
const longest = (lines: readonly Line[]) => lines.map(said).reduce(longer)

export const STALL_NAMES: Record<game.StallId, { title: string, go: string }> = {
  length: { title: 'Guess the length', go: 'On to the cushion' },
  hoopla: { title: 'Hoopla', go: 'On to the hoopla' },
  bear: { title: 'Name the bear', go: 'On to the bear' },
}
export const ALL_DONE = 'Show Mrs Lall'

const ROSETTES = { won: 'a rosette', lost: 'no rosette' } as const
/** What you have so far, for somebody who cannot see them pinned up. */
export function rosetteWords(rosettes: game.Rosettes): string {
  const all = game.STALLS.flatMap(stall => rosettes[stall] ? [`${ROSETTES[rosettes[stall]]} for ${STALL_NAMES[stall].title.toLowerCase()}`] : [])
  return all.length > 0 ? ` You have ${all.join(', ')}.` : ''
}

// Guess the length

const COUNTED = ['No', 'One', 'Two', 'Three'] as const
const PARTS = { 0: '', 0.25: ' and a quarter', 0.5: ' and a half', 0.75: ' and three quarters' } as const

/** "Two and a quarter rings long", which is all that anybody looking at it could tell you. */
export function ringsLong(mm: number): string {
  const rings = game.inRings(mm)
  const whole = Math.floor(rings)
  return `${COUNTED[whole]}${PARTS[rings - whole as keyof typeof PARTS]} ${rings === 1 ? 'ring' : 'rings'} long`
}

export function cushionPicture({ thing, long, guesses }: game.Cushion, rosettes: game.Rosettes): string {
  return `A velvet cushion with ${cushionWords.things[thing].name} on it, and a ring beside it, ${game.RING} millimetres across. It looks about ${ringsLong(long).toLowerCase()}. ${guesses.map(({ who, says }) => `${who} says ${says}`).join(', ')}.${rosetteWords(rosettes)}`
}
export const RING_BESIDE = `The ring beside it is ${game.RING} mm across.`
export const TAPE_OUT = 'Len gets his tape out. It goes quiet.'

export function measuredWords(cushion: game.Cushion, says: number): string {
  const { long } = cushion
  if (says === long)
    return `It’s ${long} mm. That’s what you said. To the millimetre.`
  const { who, says: theirs } = game.nearestOf(cushion)
  return game.isNearest(cushion, says) ? `It’s ${long} mm, and you said ${says}. Nobody was nearer.` : `It’s ${long} mm. ${who} was nearest, with ${theirs}.`
}
/** The two lines there are once he has measured, whichever way it went. */
export const LONGEST_VERDICT: Line = longer(cushionWords.won.words, cushionWords.lost.words) === cushionWords.won.words ? cushionWords.won : cushionWords.lost
export const LONGEST_OF_THE_CUSHION = longest(Object.values(cushionWords.things).map(({ says }) => says))

// Hoopla

export const acrossWords = (left: number) => left === 0 ? 'Middle' : `${Math.abs(left)} ${left < 0 ? 'left' : 'right'}`
export const hardWords = (hard: number) => `${hard} hard`
export const LEANING = 'Leaning in'
export const LEAN_IN = 'Lean in'
export const FLYING = 'Off it goes.'

export function hooplaPicture({ pegs, wind }: game.Hoopla, landed: readonly game.Landed[], rosettes: game.Rosettes): string {
  const won = landed.map(({ peg }) => peg)
  const standing = pegs.flatMap(({ prize, across, along }, index) => won.includes(index) ? [] : [`${hooplaWords.prizes[prize].name}, ${acrossWords(across).toLowerCase()} and ${along} hard`])
  return `A mat with chalk numbers on it, and a peg for each prize: ${standing.join('; ')}. The flag blows to the ${wind < 0 ? 'left' : 'right'}. ${game.GOES - landed.length} rings to throw.${rosetteWords(rosettes)}`
}
export const LONGEST_OF_THE_HOOPLA = longest([...Object.values(hooplaWords.prizes).map(({ won }) => won), ...Object.values(hooplaWords.blows), hooplaWords.leaning, ...Object.values(hooplaWords.missed), hooplaWords.all, hooplaWords.won, hooplaWords.lost])

/** How many so far. */
export const tallyWords = (over: number, left: number) => left === 0 ? `${over} out of ${game.GOES}` : `${over} over, ${left} to throw`

// Name the bear

/** Each on one line of its button, in large words on the narrowest phone, so nothing moves when you ask. */
const NOTES: Record<game.ClueKind, { so: string, not: string }> = {
  food: { so: 'It’s food', not: 'Not food' },
  person: { so: 'A person’s', not: 'Nobody’s' },
  long: { so: '6 and up', not: 'Up to 5' },
  e: { so: 'Has an E', not: 'No E' },
  double: { so: 'A double', not: 'No double' },
  early: { so: 'A to M', not: 'N to Z' },
}
export const clueSays = ({ kind, isSo }: game.Clue) => bearWords.clues[kind][isSo ? 'so' : 'not']
/** The same again in a few words, to look at while you think. */
export const clueNote = ({ kind, isSo }: game.Clue) => NOTES[kind][isSo ? 'so' : 'not']
export const NINE_NAMES = 'Nine names'
export const THATS_IT = 'That’s it'

export function bearPicture({ clues }: game.Bear, label: string | null, answer: string | null, rosettes: game.Rosettes): string {
  const hears = clues.map(clue => clueSays(clue).who!)
  const bear = `A very large bear on a very small chair, ${label ? `with a label round its neck that says ${label}` : 'with nothing written on its label'}.`
  const rest = answer ? `The card from the envelope says ${answer}.` : `Mrs Lall has the envelope. ${hears.slice(0, -1).join(', ')} and ${hears.at(-1)} have each been told something about it.`
  return `${bear} ${rest}${rosetteWords(rosettes)}`
}
export const LONGEST_OF_THE_BEAR = [longest([bearWords.asks, bearWords.right, bearWords.wrong, ...Object.values(bearWords.clues).flatMap(({ so, not }) => [so, not])]), ...Object.values(bearWords.tries)].reduce(longer)
