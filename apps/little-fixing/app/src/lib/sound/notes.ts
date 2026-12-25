import type { InstrumentId } from './instruments'

/**
 * How a tune is written down. Notes are numbered by their place in the scale, 1 to 7 and on to 8 for the octave above, so
 * the same tune can be moved to another key, or into a sad one, by changing one word.
 *
 * `'1 3 6 | 5*2 3 | - | r 4+6*1.5 4/2'` is four bars: `*2` lasts two beats, `/2` half of one, `r` is a rest, `4+6` is two
 * notes together, `-` is a whole bar with nothing in it, and `6b` or `4#` is half a step off the scale.
 */
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  /** Major with a raised fourth, which floats. */
  lydian: [0, 2, 4, 6, 7, 9, 11],
} as const

export type Mode = keyof typeof SCALES

export interface Line {
  instrument: InstrumentId
  /** From 0 to 1. */
  gain: number
  /** How many octaves up or down it plays. */
  octave?: number
  /** Seconds to swell in, for a long quiet chord. */
  swells?: number
  /** A few bars to a string. */
  notes: readonly string[]
}

export interface Tune {
  /** Beats a minute. */
  tempo: number
  /** Beats in a bar. */
  beats: number
  /** Note 1, as a piano key: 60 is middle C. */
  key: number
  mode: Mode
  /** How loud all of it is. Measured, so that the nine places sound as loud as each other on a phone. */
  volume: number
  lines: readonly Line[]
  /** The bar it starts slowing down from, and how much longer a beat is by the end. */
  slows?: { from: number, to: number }
}

export interface Written {
  /** Beats into the bar. */
  at: number
  beats: number
  /** The places in the scale, and any half step. Empty for a rest. */
  notes: { place: number, shift: number }[]
}

/** One note ready to play. */
export interface Sounding {
  /** As a piano key. */
  key: number
  /** Seconds into the bar. */
  at: number
  seconds: number
  gain: number
  instrument: InstrumentId
  swells?: number
}

export interface Bar {
  seconds: number
  notes: Sounding[]
}

const TOKEN = /^([^*/]+)(?:\*(\d+(?:\.\d+)?)|\/(\d+))?$/
const NOTE = /^(-?\d+)([b#]?)$/

/** The same bars again: `times(4, '1 5 8')` is four of them. */
export function times(count: number, bars: string): string {
  return Array.from({ length: count }, () => bars).join(' | ')
}

export function readBars(notes: readonly string[]): Written[][] {
  return notes.join(' | ').split('|').map(readBar)
}

function readBar(text: string): Written[] {
  const words = text.trim().split(/\s+/)
  if (words.length === 1 && words[0] === '-')
    return []
  let at = 0
  return words.map((word) => {
    const [, notes = '', longer, shorter] = TOKEN.exec(word) ?? []
    if (!notes)
      throw new Error(`No such note: "${word}" in "${text.trim()}".`)
    const beats = longer ? Number(longer) : shorter ? 1 / Number(shorter) : 1
    const written = { at, beats, notes: notes === 'r' ? [] : notes.split('+').map(note => readNote(note, text)) }
    at += beats
    return written
  })
}

function readNote(note: string, text: string): { place: number, shift: number } {
  const [, place, half] = NOTE.exec(note) ?? []
  if (!place)
    throw new Error(`No such note: "${note}" in "${text.trim()}".`)
  return { place: Number(place), shift: half === '#' ? 1 : half === 'b' ? -1 : 0 }
}

/** Half steps from note 1 to a place in the scale. */
export function stepsTo(mode: Mode, place: number): number {
  const scale = SCALES[mode]
  const octave = Math.floor((place - 1) / 7)
  return octave * 12 + scale[place - 1 - octave * 7]!
}

export function toHertz(key: number): number {
  return 440 * 2 ** ((key - 69) / 12)
}

/** How long a beat of this bar lasts, in seconds. */
function beatOf(tune: Tune, bar: number, bars: number): number {
  const beat = 60 / tune.tempo
  if (!tune.slows || bar < tune.slows.from)
    return beat
  return beat * (1 + (tune.slows.to - 1) * (bar - tune.slows.from + 1) / (bars - tune.slows.from))
}

const ready = new WeakMap<Tune, Bar[]>()

/** A tune worked out bar by bar, once. */
export function barsOf(tune: Tune): Bar[] {
  const found = ready.get(tune)
  if (found)
    return found
  const lines = tune.lines.map(line => ({ line, bars: readBars(line.notes) }))
  const count = Math.max(...lines.map(({ bars }) => bars.length))
  const bars = Array.from({ length: count }, (_, index) => {
    const beat = beatOf(tune, index, count)
    return {
      seconds: beat * tune.beats,
      notes: lines.flatMap(({ line, bars }) => (bars[index] ?? []).flatMap(written => soundingOf(tune, line, written, beat))),
    }
  })
  ready.set(tune, bars)
  return bars
}

function soundingOf(tune: Tune, line: Line, written: Written, beat: number): Sounding[] {
  return written.notes.map(({ place, shift }) => ({
    key: tune.key + 12 * (line.octave ?? 0) + stepsTo(tune.mode, place) + shift,
    at: written.at * beat,
    seconds: written.beats * beat,
    gain: line.gain * tune.volume * leanOf(line, written),
    instrument: line.instrument,
    ...line.swells !== undefined && { swells: line.swells },
  }))
}

/** Hands lean on the first beat of a bar, which is what makes it a waltz. A machine full of wind cannot. */
function leanOf({ instrument }: Line, { at }: Written): number {
  return at === 0 || instrument === 'organ' ? 1 : 0.86
}

export function secondsOf(tune: Tune): number {
  return barsOf(tune).reduce((sum, bar) => sum + bar.seconds, 0)
}
