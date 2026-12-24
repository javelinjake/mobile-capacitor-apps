import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/** The short sounds, each drawn in numbers. There are no sound files in this game. */
export const ONE_SHOTS = ['dark', 'back', 'trip', 'light', 'whistle'] as const
export type OneShot = typeof ONE_SHOTS[number]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

/** A switch the size of a door being thrown. */
function dark(): Float32Array {
  const samples = silence(0.45)
  const noise = synthNoise(7)
  for (let index = 0; index < samples.length * 0.12; index++)
    samples[index] = noise() * 0.5 * Math.exp(-index / 300)
  addTone(samples, { at: 0, seconds: 0.45, frequency: 120, slideTo: 45, gain: 0.8, decay: 9 })
  return samples
}

/** The same town, coming back. */
function back(): Float32Array {
  const samples = silence(0.5)
  addTone(samples, { at: 0, seconds: 0.3, frequency: 330, gain: 0.25, decay: 9 })
  addTone(samples, { at: 0.09, seconds: 0.4, frequency: 495, gain: 0.25, decay: 8 })
  return samples
}

/** A wind farm giving up. */
function trip(): Float32Array {
  const samples = silence(0.7)
  addTone(samples, { at: 0, seconds: 0.7, frequency: 520, slideTo: 160, gain: 0.35, decay: 4 })
  return samples
}

/** One of the three lights coming on. */
function light(): Float32Array {
  const samples = silence(0.6)
  addTone(samples, { at: 0, seconds: 0.6, frequency: 660, gain: 0.3, decay: 7 })
  addTone(samples, { at: 0, seconds: 0.6, frequency: 990, gain: 0.15, decay: 9 })
  return samples
}

/** The start of the day. */
function whistle(): Float32Array {
  const samples = silence(0.35)
  addTone(samples, { at: 0, seconds: 0.35, frequency: 2300, slideTo: 2350, gain: 0.16, decay: 6 })
  addTone(samples, { at: 0, seconds: 0.35, frequency: 2380, slideTo: 2300, gain: 0.12, decay: 6 })
  return samples
}

const MAKERS: Record<OneShot, () => Float32Array> = { dark, back, trip, light, whistle }

export function samplesOf(sound: OneShot): Float32Array {
  return clipSamples(MAKERS[sound]())
}
