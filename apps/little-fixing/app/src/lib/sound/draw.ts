import { SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'
import { drawWave } from './instruments'

/** Brushes for drawing sounds, beside the tone and the noise in `@ld/game`. */

/** A number that changes on the way through a sound, or round a loop: given 0 at the start and 1 at the end. */
export type Course = (through: number) => number

interface Band {
  /** The middle of what is let through, in hertz. */
  middle: Course
  /** How narrow it is: 0.5 is a wide hush, 5 is nearly a whistle. */
  narrow: number
}

/** How many samples share one working-out of the slow things, pitch and loudness. An old phone draws ten times quicker for it. */
const STRETCH = 32

/** Noise with only one part of it let through. */
function drawNoise(count: number, seed: number, { middle, narrow }: Band, throughAt: (index: number) => number): Float32Array {
  const samples = new Float32Array(count)
  const noise = synthNoise(seed)
  let [low, band, step] = [0, 0, 0]
  for (let index = 0; index < count; index++) {
    if (index % STRETCH === 0)
      step = 2 * Math.sin(Math.PI * Math.min(middle(throughAt(index)), SYNTH_SAMPLE_RATE / 6.5) / SYNTH_SAMPLE_RATE)
    low += step * band
    band += step * (noise() - low - band / narrow)
    samples[index] = band / narrow
  }
  return samples
}

/** One value for every sample, worked out at each stretch and drawn straight in between. */
function follow(course: Course, count: number): (index: number) => number {
  let [from, slope] = [course(0), 0]
  return (index) => {
    const into = index % STRETCH
    if (into === 0) {
      from = course(index / count)
      slope = (course(Math.min(1, (index + STRETCH) / count)) - from) / STRETCH
    }
    return from + slope * into
  }
}

const TABLE = 2048

/** One turn of a wave, to read from instead of adding up its overtones every time. */
function tableOf(overtones: readonly number[]): Float32Array {
  return Float32Array.from(drawWave(overtones, TABLE))
}

export interface Hush extends Band {
  at: number
  seconds: number
  gain: number
  seed: number
  /** How loud it is on the way through. By default it swells and dies away. */
  level?: Course
}

/** A breath of noise: paper, gravel, a drawer sliding. */
export function addHush(samples: Float32Array, { at, seconds, gain, seed, middle, narrow, level = swell }: Hush) {
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  const noise = drawNoise(count, seed, { middle, narrow }, index => index / count)
  for (let index = 0; index < count && from + index < samples.length; index++)
    samples[from + index]! += noise[index]! * gain * level(index / count)
}

/** Nothing, up to 1 in the middle, and back to nothing. */
export function swell(through: number): number {
  return Math.sin(Math.PI * through) ** 2
}

/** All at once, then away. */
export function away(through: number): number {
  return (1 - through) ** 3 * Math.min(1, through * 30)
}

export interface Call {
  at: number
  seconds: number
  gain: number
  hertz: Course
  overtones: readonly number[]
  level?: Course
}

/** A voice that bends: a gull, a hinge. */
export function addCall(samples: Float32Array, { at, seconds, gain, hertz, overtones, level = swell }: Call) {
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  const [table, pitch, loudness] = [tableOf(overtones), follow(hertz, count), follow(level, count)]
  let turns = 0
  for (let index = 0; index < count && from + index < samples.length; index++) {
    samples[from + index]! += table[Math.floor(turns * TABLE) % TABLE]! * gain * loudness(index)
    turns += pitch(index) / SYNTH_SAMPLE_RATE
  }
}

/** How much longer a loop's noise is made than the loop, so its end can be laid over its beginning. */
const JOIN_SECONDS = 0.5

export interface LoopedHush extends Band {
  gain: number
  seed: number
  level: Course
}

/** Noise with no beginning or end: `middle` and `level` must come back to where they started. */
export function addLoopedHush(samples: Float32Array, { middle, narrow, gain, seed, level }: LoopedHush) {
  const count = samples.length
  const join = Math.floor(JOIN_SECONDS * SYNTH_SAMPLE_RATE)
  const noise = drawNoise(count + join, seed, { middle, narrow }, index => index / count % 1)
  const loudness = follow(level, count)
  for (let index = 0; index < count; index++) {
    let value = noise[index]!
    if (index < join) {
      // Two different noises: their loudness adds as squares, so this keeps it level.
      const over = index / join
      value = value * Math.sqrt(over) + noise[count + index]! * Math.sqrt(1 - over)
    }
    samples[index]! += value * gain * loudness(index)
  }
}

export interface LoopedTone {
  hertz: number
  gain: number
  overtones?: readonly number[]
  level?: Course
  /** How far the pitch wanders, in turns of the wave, and how many times a loop. */
  wanders?: { by: number, times: number }
}

/** A note with no beginning or end. Its pitch is moved a hair, so a whole number of waves fits the loop. */
export function addLoopedTone(samples: Float32Array, { hertz, gain, overtones = [1], level = () => 1, wanders }: LoopedTone) {
  const count = samples.length
  const turnsInAll = Math.round(hertz * count / SYNTH_SAMPLE_RATE)
  const [table, loudness] = [tableOf(overtones), follow(level, count)]
  // Each note starts somewhere else in its wave: several starting together would tick once a loop.
  const begins = turnsInAll + hertz * 0.618 % 1
  const wander = follow(through => wanders ? wanders.by * Math.sin(2 * Math.PI * wanders.times * through) : 0, count)
  for (let index = 0; index < count; index++) {
    const turns = begins + turnsInAll * (index / count) + wander(index)
    samples[index]! += table[Math.floor(turns * TABLE) % TABLE]! * gain * loudness(index)
  }
}

/** Something short put into a loop. What runs off the end carries on at the beginning. */
export function addWrapped(samples: Float32Array, at: number, seconds: number, draw: (samples: Float32Array) => void) {
  const piece = new Float32Array(Math.floor(seconds * SYNTH_SAMPLE_RATE))
  draw(piece)
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  for (let index = 0; index < piece.length; index++)
    samples[(from + index) % samples.length]! += piece[index]!
}

/** A wave on a beach, somewhere round a loop: `middle` is when it breaks, and it takes longer to go out than to come in. */
export function wave(middle: number, width: number): Course {
  return (through) => {
    const off = (through - middle + 1.5) % 1 - 0.5
    return Math.exp(-((off / (off < 0 ? width * 0.6 : width * 1.4)) ** 2))
  }
}
