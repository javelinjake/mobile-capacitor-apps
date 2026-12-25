/**
 * Sounds made from arithmetic, for a game that ships no audio files: short plain waveforms written into an array, then
 * handed to `createAudioManager` through its `loadBuffer`. Nothing to download, licence or cache.
 */
export const SYNTH_SAMPLE_RATE = 22050

/** A seeded noise source from -1 to 1, so a sound is the same every time it is made. */
export function synthNoise(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 0x80000000 - 1
  }
}

export interface SynthTone {
  /** Seconds from the start of the sound. */
  at: number
  seconds: number
  frequency: number
  gain: number
  /** How fast it dies away: higher is shorter. */
  decay: number
  /** Frequency at the end, for a tone that slides. The same as `frequency` by default. */
  slideTo?: number
}

/** Adds a sine tone with a soft attack. Samples past the end of the array are dropped. */
export function addTone(samples: Float32Array, { at, seconds, frequency, gain, decay, slideTo = frequency }: SynthTone) {
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  for (let i = 0; i < count && from + i < samples.length; i++) {
    const t = i / SYNTH_SAMPLE_RATE
    const attack = Math.min(1, i / (SYNTH_SAMPLE_RATE * 0.004))
    const cycles = frequency * t + (slideTo - frequency) * t * t / (2 * seconds)
    samples[from + i]! += Math.sin(Math.PI * 2 * cycles) * gain * Math.exp(-t * decay) * attack
  }
}

export interface SynthNoise {
  /** Seconds from the start of the sound. */
  at: number
  seconds: number
  gain: number
  /** From 0, a hiss, to nearly 1, a thud. */
  muffle: number
  seed: number
}

/** Adds a burst of noise that swells quickly and dies away: paper, a door, a cough. Samples past the end are dropped. */
export function addNoise(samples: Float32Array, { at, seconds, gain, muffle, seed }: SynthNoise) {
  const noise = synthNoise(seed)
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  let muffled = 0
  for (let i = 0; i < count && from + i < samples.length; i++) {
    muffled = muffled * muffle + noise() * (1 - muffle)
    const progress = i / count
    const swell = Math.min(1, progress * 12) * (1 - progress) ** 2
    samples[from + i]! += muffled * gain * swell
  }
}

/** Keeps every sample within what a speaker can play. Call it last. */
export function clipSamples(samples: Float32Array): Float32Array {
  for (let i = 0; i < samples.length; i++)
    samples[i] = Math.max(-1, Math.min(1, samples[i]!))
  return samples
}

/** The finished samples as a buffer, for `loadBuffer`. */
export function synthBuffer(context: BaseAudioContext, samples: Float32Array): AudioBuffer {
  const buffer = context.createBuffer(1, samples.length, SYNTH_SAMPLE_RATE)
  buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0)
  return buffer
}
