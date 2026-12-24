import { addTone, synthNoise } from '@ld/game'

/**
 * How each sound is made. There are no audio files: every one is drawn into memory the first time it is needed. Each
 * function fills an array of samples, so they can be read, and tested, without a speaker.
 */
export type Draw = (samples: Float32Array, rate: number) => void

export interface Sound { seconds: number, draw: Draw }

/** Muffled noise that starts at `at`, swells to `loud`, and dies away. `muffle` runs from 0 (hiss) to near 1 (thud). */
function addNoise(samples: Float32Array, rate: number, options: { at: number, seconds: number, loud: number, muffle: number, seed: number }) {
  const noise = synthNoise(options.seed)
  const from = Math.floor(options.at * rate)
  const count = Math.floor(options.seconds * rate)
  let muffled = 0
  for (let i = 0; i < count && from + i < samples.length; i++) {
    muffled = muffled * options.muffle + noise() * (1 - options.muffle)
    const progress = i / count
    const swell = Math.min(1, progress * 12) * (1 - progress) ** 2
    samples[from + i]! += muffled * options.loud * swell
  }
}

/** Chair legs on a wooden floor: the leg catches and slips, over and over, then the chair lands. */
const chair: Sound = {
  seconds: 0.34,
  draw: (samples, rate) => {
    for (let slip = 0; slip < 9; slip++)
      addNoise(samples, rate, { at: slip * 0.022, seconds: 0.026, loud: 1.5, muffle: 0.72, seed: slip + 1 })
    addTone(samples, { at: 0, seconds: 0.2, frequency: 176, slideTo: 148, gain: 0.12, decay: 6 })
    addTone(samples, { at: 0.22, seconds: 0.11, frequency: 96, gain: 0.5, decay: 34 })
  },
}

/** A fork tapped on a glass, twice. */
const glass: Sound = {
  seconds: 1.1,
  draw: (samples) => {
    for (const at of [0, 0.17]) {
      addTone(samples, { at, seconds: 0.9, frequency: 2350, gain: 0.26, decay: 6 })
      addTone(samples, { at, seconds: 0.7, frequency: 5210, gain: 0.1, decay: 10 })
      addTone(samples, { at, seconds: 0.3, frequency: 7930, gain: 0.05, decay: 22 })
    }
  },
}

/** One small cough, the kind that means something. */
const cough: Sound = {
  seconds: 0.42,
  draw: (samples, rate) => {
    addNoise(samples, rate, { at: 0, seconds: 0.13, loud: 2.6, muffle: 0.8, seed: 21 })
    addTone(samples, { at: 0, seconds: 0.12, frequency: 210, slideTo: 150, gain: 0.3, decay: 14 })
    addNoise(samples, rate, { at: 0.17, seconds: 0.2, loud: 2.2, muffle: 0.84, seed: 22 })
    addTone(samples, { at: 0.17, seconds: 0.16, frequency: 180, slideTo: 120, gain: 0.26, decay: 12 })
  },
}

/** A roomful of relatives going "hooray", more or less together. */
const cheer: Sound = {
  seconds: 1.7,
  draw: (samples, rate) => {
    addNoise(samples, rate, { at: 0, seconds: 1.6, loud: 0.9, muffle: 0.6, seed: 31 })
    const voices = [196, 233, 262, 294, 330, 392, 440, 523]
    voices.forEach((voice, index) => {
      const at = 0.02 + (index % 4) * 0.035
      addTone(samples, { at, seconds: 0.35, frequency: voice, slideTo: voice * 1.3, gain: 0.1, decay: 1 })
      addTone(samples, { at: at + 0.35, seconds: 1, frequency: voice * 1.3, slideTo: voice * 1.12, gain: 0.1, decay: 2.6 })
    })
  },
}

export const SOUNDS = { chair, glass, cough, cheer } as const
export type SoundName = keyof typeof SOUNDS
