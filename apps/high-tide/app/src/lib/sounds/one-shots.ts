import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/** The short sounds, each drawn in numbers. There are no sound files in this game. */
export const ONE_SHOTS = ['pat', 'scrape', 'slump', 'fall', 'star'] as const
export type OneShot = typeof ONE_SHOTS[number]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

interface Rush {
  seed: number
  at?: number
  seconds: number
  gain: number
  /** How much of the sharpness is taken off, from 0 to nearly 1. Wet sand is dull and dry sand is not. */
  dullness: number
  /** The part of it spent getting louder. */
  rise: number
}

/** A handful of sand moving: hiss, with its top taken off, that swells and dies. */
function addSand(samples: Float32Array, { seed, at = 0, seconds, gain, dullness, rise }: Rush) {
  const noise = synthNoise(seed)
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  let last = 0
  for (let index = 0; index < count && from + index < samples.length; index++) {
    last = last * dullness + noise() * (1 - dullness)
    const part = index / count
    const swell = part < rise ? part / rise : ((1 - part) / (1 - rise)) ** 2
    samples[from + index]! += last * swell * gain
  }
}

/** A flat hand on a pile of sand. */
function pat(): Float32Array {
  const samples = silence(0.18)
  addSand(samples, { seed: 5, seconds: 0.14, gain: 1.6, dullness: 0.86, rise: 0.04 })
  addTone(samples, { at: 0, seconds: 0.16, frequency: 130, slideTo: 80, gain: 0.45, decay: 26 })
  return samples
}

/** A spade going along. */
function scrape(): Float32Array {
  const samples = silence(0.34)
  addSand(samples, { seed: 17, seconds: 0.3, gain: 0.7, dullness: 0.35, rise: 0.3 })
  addSand(samples, { seed: 23, at: 0.06, seconds: 0.24, gain: 0.5, dullness: 0.7, rise: 0.4 })
  return samples
}

/** A wet wall sitting down. */
function slump(): Float32Array {
  const samples = silence(0.6)
  addSand(samples, { seed: 41, seconds: 0.55, gain: 3, dullness: 0.95, rise: 0.12 })
  addTone(samples, { at: 0.02, seconds: 0.4, frequency: 95, slideTo: 48, gain: 0.5, decay: 9 })
  return samples
}

/** The castle going. Quiet, almost polite. */
function fall(): Float32Array {
  const samples = silence(0.9)
  addSand(samples, { seed: 61, seconds: 0.7, gain: 0.8, dullness: 0.9, rise: 0.25 })
  addTone(samples, { at: 0.35, seconds: 0.5, frequency: 180, slideTo: 150, gain: 0.12, decay: 8 })
  return samples
}

/** One star. */
function star(): Float32Array {
  const samples = silence(0.7)
  addTone(samples, { at: 0, seconds: 0.7, frequency: 784, gain: 0.26, decay: 7 })
  addTone(samples, { at: 0, seconds: 0.7, frequency: 1176, gain: 0.12, decay: 9 })
  return samples
}

const MAKERS: Record<OneShot, () => Float32Array> = { pat, scrape, slump, fall, star }

export const samplesOf = (sound: OneShot): Float32Array => clipSamples(MAKERS[sound]())
