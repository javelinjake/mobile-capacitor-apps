import type { SynthSound } from '@ld/game'
import { addTone, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/**
 * Every sound in the field, made out of arithmetic (there are no audio files). Mud is filtered noise with something round
 * and low underneath it; the higher the pull, the higher the pop.
 */
export const POPS = 6
export const SPLATS = 3

interface Squelch {
  at?: number
  seconds: number
  /** How bright it is at the start and the end, 0 to 1. */
  from: number
  to: number
  gain: number
  decay: number
  seed: number
  /** How bubbly: wobbles a second. */
  wobble?: number
}

/** Wet noise: a low-pass filter that opens or shuts while it plays, wobbling as it goes. */
export function addSquelch(samples: Float32Array, { at = 0, seconds, from, to, gain, decay, seed, wobble = 0 }: Squelch) {
  const noise = synthNoise(seed)
  const start = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  let low = 0
  let lower = 0
  for (let i = 0; i < count && start + i < samples.length; i++) {
    const t = i / SYNTH_SAMPLE_RATE
    const open = from + (to - from) * i / count
    const cut = open * (wobble ? 0.6 + 0.4 * Math.sin(Math.PI * 2 * wobble * t) : 1)
    low += (noise() - low) * cut
    lower += (low - lower) * cut
    const attack = Math.min(1, i / 90)
    samples[start + i]! += lower * gain * Math.exp(-t * decay) * attack
  }
}

function chord(notes: number[], { gap, each, gain, decay }: { gap: number, each: number, gain: number, decay: number }) {
  return (samples: Float32Array) =>
    notes.forEach((frequency, i) => addTone(samples, { at: i * gap, seconds: each, frequency, gain, decay }))
}

/** A few hundred voices saying nothing in particular, going up. */
function cheer(samples: Float32Array, gain: number) {
  addSquelch(samples, { seconds: 1.5, from: 0.12, to: 0.3, gain: gain * 1.4, decay: 1.5, seed: 91, wobble: 9 })
  for (let i = 0; i < 14; i++)
    addTone(samples, { at: (i * 0.071) % 0.45, seconds: 0.8, frequency: 300 + (i * 97) % 420, slideTo: 420 + (i * 131) % 560, gain: gain * 0.07, decay: 2.4 })
}

function pop(step: number): SynthSound {
  return {
    seconds: 0.42,
    draw: (samples) => {
    // The suck, then the pop.
      addSquelch(samples, { seconds: 0.13, from: 0.05, to: 0.42, gain: 1.5, decay: 1, seed: 11 + step, wobble: 26 })
      const note = 196 * 2 ** ([0, 4, 7, 12, 16, 19][step]! / 12)
      addTone(samples, { at: 0.12, seconds: 0.2, frequency: note * 0.7, slideTo: note * 2.6, gain: 0.75, decay: 13 })
      addSquelch(samples, { at: 0.13, seconds: 0.24, from: 0.5, to: 0.08, gain: 0.9, decay: 13, seed: 31 + step })
    },
  }
}

function splat(step: number): SynthSound {
  return {
    seconds: 0.3,
    draw: (samples) => {
      addSquelch(samples, { seconds: 0.28, from: 0.5 - step * 0.08, to: 0.05, gain: 1.5, decay: 14, seed: 51 + step * 7, wobble: 18 + step * 6 })
      addTone(samples, { at: 0, seconds: 0.12, frequency: 150 - step * 18, slideTo: 66, gain: 0.5, decay: 22 })
    },
  }
}

const sounds = {
  served: { seconds: 0.16, draw: chord([1568], { gap: 0, each: 0.15, gain: 0.16, decay: 26 }) },
  flop: {
    seconds: 0.85,
    draw: (samples) => {
      addTone(samples, { at: 0, seconds: 0.26, frequency: 320, slideTo: 720, gain: 0.2, decay: 4 })
      addSquelch(samples, { at: 0.22, seconds: 0.6, from: 0.55, to: 0.08, gain: 1.6, decay: 6, seed: 71, wobble: 24 })
    },
  },
  ride: {
    seconds: 0.95,
    draw: (samples) => {
      addTone(samples, { at: 0, seconds: 0.5, frequency: 520, slideTo: 1180, gain: 0.13, decay: 2 })
      addTone(samples, { at: 0.04, seconds: 0.5, frequency: 660, slideTo: 1420, gain: 0.08, decay: 2 })
      addSquelch(samples, { at: 0.38, seconds: 0.55, from: 0.6, to: 0.07, gain: 1.7, decay: 7, seed: 73, wobble: 17 })
    },
  },
  splosh: {
    seconds: 1.1,
    draw: (samples) => {
      addSquelch(samples, { seconds: 1, from: 0.45, to: 0.03, gain: 2.2, decay: 4, seed: 81, wobble: 11 })
      addTone(samples, { at: 0, seconds: 0.4, frequency: 130, slideTo: 48, gain: 0.7, decay: 8 })
    },
  },
  tip: {
    seconds: 0.6,
    draw: (samples) => {
      addSquelch(samples, { seconds: 0.55, from: 0.3, to: 0.04, gain: 2, decay: 7, seed: 83, wobble: 14 })
      addTone(samples, { at: 0, seconds: 0.3, frequency: 96, slideTo: 42, gain: 0.8, decay: 10 })
    },
  },
  chug: {
    seconds: 0.2,
    draw: (samples) => {
      addTone(samples, { at: 0, seconds: 0.09, frequency: 74, slideTo: 58, gain: 0.55, decay: 26 })
      addTone(samples, { at: 0.09, seconds: 0.09, frequency: 82, slideTo: 60, gain: 0.45, decay: 26 })
      addSquelch(samples, { seconds: 0.18, from: 0.12, to: 0.05, gain: 0.8, decay: 12, seed: 87 })
    },
  },
  sign: { seconds: 0.5, draw: chord([784, 784, 1175], { gap: 0.1, each: 0.16, gain: 0.3, decay: 16 }) },
  sent: { seconds: 0.3, draw: chord([523, 784], { gap: 0.07, each: 0.18, gain: 0.28, decay: 16 }) },
  done: { seconds: 0.5, draw: chord([523, 659, 988], { gap: 0.07, each: 0.28, gain: 0.28, decay: 11 }) },
  no: { seconds: 0.25, draw: samples => addTone(samples, { at: 0, seconds: 0.22, frequency: 170, slideTo: 120, gain: 0.45, decay: 12 }) },
  stuck: {
    seconds: 0.4,
    draw: (samples) => {
      addSquelch(samples, { seconds: 0.36, from: 0.3, to: 0.06, gain: 1.3, decay: 7, seed: 89, wobble: 12 })
      addTone(samples, { at: 0.05, seconds: 0.3, frequency: 420, slideTo: 250, gain: 0.18, decay: 6 })
    },
  },
  put: {
    seconds: 0.22,
    draw: (samples) => {
      addTone(samples, { at: 0, seconds: 0.14, frequency: 170, slideTo: 82, gain: 0.7, decay: 22 })
      addSquelch(samples, { at: 0.01, seconds: 0.16, from: 0.25, to: 0.06, gain: 0.8, decay: 18, seed: 93 })
    },
  },
  board: { seconds: 0.1, draw: samples => addTone(samples, { at: 0, seconds: 0.09, frequency: 410, slideTo: 240, gain: 0.5, decay: 42 }) },
  back: { seconds: 0.25, draw: chord([392, 294], { gap: 0.07, each: 0.16, gain: 0.3, decay: 18 }) },
  trouble: { seconds: 0.9, draw: chord([392, 370, 349, 262], { gap: 0.15, each: 0.36, gain: 0.32, decay: 6 }) },
  gates: {
    seconds: 1.6,
    draw: (samples) => {
      cheer(samples, 1)
      chord([392, 523, 659, 784], { gap: 0.09, each: 0.5, gain: 0.2, decay: 5 })(samples)
    },
  },
  cheer: { seconds: 1.5, draw: samples => cheer(samples, 1) },
  star: { seconds: 0.5, draw: chord([784, 1175, 1568], { gap: 0.06, each: 0.36, gain: 0.26, decay: 9 }) },
} satisfies Record<string, SynthSound>

export type SoundName = keyof typeof sounds | `pop${number}` | `splat${number}`

export const SOUNDS: Readonly<Record<SoundName, SynthSound>> = {
  ...sounds,
  ...Object.fromEntries(Array.from({ length: POPS }, (_, i) => [`pop${i}`, pop(i)])),
  ...Object.fromEntries(Array.from({ length: SPLATS }, (_, i) => [`splat${i}`, splat(i)])),
}
