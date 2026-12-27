import type { Who } from '@ld/little-fixing-core'
import type { Instrument } from './instruments'
import { synthNoise } from '@ld/game'
import { evenOvertones } from './instruments'
import { toHertz } from './notes'
import { villageVoices } from './villages'

/** How somebody sounds. Nobody says a word: they mumble, and you know who it is. */
export interface Voice {
  /** Their own note, as a piano key. No two people share one. */
  key: number
  /** Seconds for one sound. Slow talkers take longer. */
  pace: number
  /** How far they go up and down, in half steps. */
  lilt: number
  /** How bright the voice is: a big chest is below 1, and a child above it. */
  size: number
}

export const VOICES: Record<Who, Voice> = {
  // Short sentences, and he means more than he says.
  'Len': { key: 43, pace: 0.15, lilt: 1.2, size: 0.86 },
  // Announcements, even at breakfast: all on one note.
  'Arthur': { key: 44, pace: 0.16, lilt: 0.5, size: 0.9 },
  // Gloomy.
  'Mr Cole': { key: 45, pace: 0.18, lilt: 1, size: 0.84 },
  // Grand.
  'Fitz': { key: 46, pace: 0.15, lilt: 3.5, size: 0.92 },
  // Haggles for fun.
  'Dov': { key: 47, pace: 0.115, lilt: 3, size: 0.9 },
  // Half asleep.
  'Dev': { key: 48, pace: 0.19, lilt: 0.8, size: 0.93 },
  // Cheerful, and always slightly late.
  'Tomasz': { key: 49, pace: 0.11, lilt: 3.2, size: 0.95 },
  // Loud. Everything is a story about weather.
  'Mags': { key: 50, pace: 0.13, lilt: 4, size: 0.98 },
  // Nineteen, and over-confident.
  'Kit': { key: 51, pace: 0.105, lilt: 2.6, size: 1 },
  // Sharp, tired, exact.
  'Ida': { key: 52, pace: 0.14, lilt: 1.4, size: 1.08 },
  // Slow, warm, exact.
  'Joyce': { key: 53, pace: 0.18, lilt: 2, size: 0.98 },
  // Showman outside, engineer inside.
  'Olwen': { key: 54, pace: 0.13, lilt: 4.2, size: 1.03 },
  // Formal. Every sentence finished.
  'Mrs Lall': { key: 55, pace: 0.16, lilt: 1.8, size: 1.06 },
  // Precise.
  'Noor': { key: 56, pace: 0.125, lilt: 1.1, size: 1.08 },
  // Brisk, nosy, kind.
  'Pat': { key: 57, pace: 0.11, lilt: 3, size: 1.1 },
  // Tired, funny, organised.
  'Marta': { key: 58, pace: 0.125, lilt: 2.2, size: 1.08 },
  // Calls everyone love.
  'Sunita': { key: 59, pace: 0.13, lilt: 3.4, size: 1.06 },
  // Dry and quick.
  'Bex': { key: 60, pace: 0.105, lilt: 2, size: 1.12 },
  // Curious.
  'Ines': { key: 61, pace: 0.12, lilt: 2.8, size: 1.14 },
  // A child, asking the question everyone else is avoiding.
  'Wren': { key: 66, pace: 0.1, lilt: 3.6, size: 1.3 },
  // Hardly used, and glad to be.
  'Merrin': { key: 40, pace: 0.17, lilt: 1.6, size: 0.94 },
  ...villageVoices,
}

/** Where the mouth puts its two loud places, in hertz: mostly shut, as you would hear it through a wall. */
const MOUTHS = [
  { low: 280, high: 900 },
  { low: 420, high: 1050 },
  { low: 560, high: 1200 },
  { low: 350, high: 1500 },
  { low: 480, high: 850 },
]

/** Even “Oh.” is two sounds, so it can be heard to go down at the end. */
const FEWEST = 2
const LETTERS_A_SOUND = 9

/** One sound of a mumble. */
export interface Mutter {
  /** Which of the five mouth shapes. */
  mouth: number
  at: number
  seconds: number
  hertz: number
  slidesTo: number
  gain: number
}

/**
 * A line of speech as a mumble: longer for longer words, a breath at a comma, down at a full stop and up at a question.
 * The same line from the same person always sounds the same.
 */
export function mumble(who: Who, words: string): Mutter[] {
  const line = words.trim()
  if (!line)
    return []
  const { key, pace, lilt } = VOICES[who]
  const dice = synthNoise([...line].reduce((sum, letter) => Math.imul(sum, 31) + letter.codePointAt(0)!, key))
  const count = Math.max(FEWEST, Math.round(line.length / LETTERS_A_SOUND))
  let at = 0
  return Array.from({ length: count }, (_, index) => {
    const piece = line.slice(Math.floor(index * line.length / count), Math.floor((index + 1) * line.length / count))
    const isLast = index === count - 1
    const stressed = index % 3 === 0
    const seconds = pace * (isLast ? 1.35 : 1 + dice() * 0.15)
    const from = key + dice() * lilt * 0.5 + (stressed ? lilt * 0.4 : 0)
    const to = from + turnOf(piece, isLast) * Math.max(1, lilt * 0.6)
    const mouth = Math.floor((dice() + 1) / 2 * MOUTHS.length) % MOUTHS.length
    const mutter = {
      mouth,
      at,
      seconds: seconds * 0.8,
      hertz: toHertz(from),
      slidesTo: toHertz(to),
      gain: (stressed ? 1 : 0.78) * (isLast ? 0.85 : 1) * evenness(who, mouth),
    }
    at += seconds + (/[,.?!]/.test(piece) && !isLast ? pace * 0.9 : 0)
    return mutter
  })
}

/** Which way the voice goes at the end of a piece of a sentence. */
function turnOf(piece: string, isLast: boolean): number {
  if (piece.includes('?'))
    return 1.6
  if (piece.includes('!'))
    return 0.8
  return isLast || piece.includes('.') ? -1.4 : -0.2
}

/** How long a mumble lasts, in seconds. */
export function mumbleSeconds(mutters: readonly Mutter[]): number {
  const last = mutters.at(-1)
  return last ? last.at + last.seconds : 0
}

/** Below this many hertz, a phone's speaker gives up. */
const SPEAKER_LOSES = 500
const EVEN = 0.3

const mouths = new Map<string, Instrument>()

/** Somebody's mouth, open one of five ways, as an instrument. */
export function mouthOf(who: Who, mouth: number): Instrument {
  const name = `${who} ${mouth}`
  const found = mouths.get(name)
  if (found)
    return found
  const { key, size } = VOICES[who]
  const { low, high } = MOUTHS[mouth]!
  const hertz = toHertz(key)
  const overtones = Array.from({ length: Math.min(28, Math.floor(2600 / hertz)) }, (_, index) => {
    const at = hertz * (index + 1)
    return (hill(at, low * size, 130) + 0.32 * hill(at, high * size, 190) + 0.05) / Math.sqrt(index + 1)
  })
  const made: Instrument = { overtones, rises: 0.018, settles: 0.12, holds: 0.7, stops: 0.022 }
  mouths.set(name, made)
  return made
}

/**
 * How much to turn somebody up or down, so nobody is louder than anybody else. A phone's speaker loses most of a low note,
 * so it is what is left of the voice after that which is made the same.
 */
function evenness(who: Who, mouth: number): number {
  const hertz = toHertz(VOICES[who].key)
  const heard = evenOvertones(mouthOf(who, mouth)).map((level, index) => {
    const at = (hertz * (index + 1)) ** 2
    return (level * at / (at + SPEAKER_LOSES ** 2)) ** 2
  })
  return EVEN / Math.sqrt(heard.reduce((sum, level) => sum + level, 0))
}

/** One loud place in a voice: 1 at the middle of it, and less on either side. */
function hill(hertz: number, middle: number, width: number): number {
  return 1 / (1 + ((hertz - middle) / width) ** 2)
}
