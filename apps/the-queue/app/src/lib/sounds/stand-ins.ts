import type { Background } from './what-plays'
import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/**
 * Stand-ins, until there are recordings: every sound in the game, drawn in numbers. docs/the-queue/LEFT-TO-DO.md says how
 * to put a recording in its place.
 */
export const SOUNDS = ['shuffle', 'tut', 'urn', 'stamp'] as const satisfies readonly (Background | 'stamp')[]
export type Sound = typeof SOUNDS[number]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

/** Adds a scrape of hiss that swells and dies away. The higher `softness`, the duller it is. */
function addScrape(samples: Float32Array, { at, seconds, gain, softness, seed }: { at: number, seconds: number, gain: number, softness: number, seed: number }) {
  const noise = synthNoise(seed)
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const length = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  let dull = 0
  for (let index = 0; index < length && from + index < samples.length; index++) {
    dull += (noise() - dull) / softness
    samples[from + index]! += dull * gain * Math.sin(Math.PI * index / length) ** 2
  }
}

/** Two shoes, a few inches. */
function shuffle(): Float32Array {
  const samples = silence(0.62)
  addScrape(samples, { at: 0, seconds: 0.26, gain: 0.5, softness: 5, seed: 3 })
  addScrape(samples, { at: 0.3, seconds: 0.3, gain: 0.38, softness: 6, seed: 8 })
  return samples
}

/** Tut, tut. */
function tut(): Float32Array {
  const samples = silence(0.42)
  for (const at of [0, 0.24]) {
    addScrape(samples, { at, seconds: 0.022, gain: 0.8, softness: 1.4, seed: 5 })
    addTone(samples, { at, seconds: 0.05, frequency: 1750, slideTo: 1150, gain: 0.34, decay: 70 })
  }
  return samples
}

/** The urn coming to the boil and thinking better of it. */
function urn(): Float32Array {
  const samples = silence(2.6)
  addScrape(samples, { at: 0, seconds: 2.6, gain: 0.5, softness: 14, seed: 11 })
  const pops = synthNoise(17)
  for (let at = 0.3; at < 2.2; at += 0.07 + Math.abs(pops()) * 0.09)
    addTone(samples, { at, seconds: 0.07, frequency: 260 + Math.abs(pops()) * 260, slideTo: 620, gain: 0.1, decay: 40 })
  return samples
}

/** The only big sound in the game. */
function stamp(): Float32Array {
  const samples = silence(0.7)
  addScrape(samples, { at: 0, seconds: 0.03, gain: 1, softness: 2, seed: 2 })
  addTone(samples, { at: 0, seconds: 0.7, frequency: 130, slideTo: 42, gain: 1, decay: 8 })
  addTone(samples, { at: 0.01, seconds: 0.3, frequency: 260, slideTo: 90, gain: 0.4, decay: 16 })
  return samples
}

const MAKERS: Record<Sound, () => Float32Array> = { shuffle, tut, urn, stamp }

export function samplesOf(sound: Sound): Float32Array {
  return clipSamples(MAKERS[sound]())
}
