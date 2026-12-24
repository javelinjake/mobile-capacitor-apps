import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthBuffer, synthNoise } from '@ld/game'

/** The short ones, made from arithmetic, so there is no file to fetch. */
export type Blip = 'finish' | 'best' | 'first'

const NOTES: Record<Blip, Array<[at: number, frequency: number]>> = {
  finish: [[0, 440], [0.09, 440]],
  best: [[0, 523], [0.09, 659], [0.18, 784], [0.27, 1047]],
  first: [[0, 523], [0.09, 659], [0.18, 784], [0.27, 1047], [0.42, 784], [0.51, 1047], [0.6, 1319]],
}

export const BLIPS = Object.keys(NOTES) as Blip[]

export function blipSamples(blip: Blip): Float32Array {
  const notes = NOTES[blip]
  const samples = new Float32Array(Math.ceil((notes.at(-1)![0] + 0.4) * SYNTH_SAMPLE_RATE))
  for (const [at, frequency] of notes) {
    addTone(samples, { at, seconds: 0.35, frequency, gain: 0.3, decay: 9 })
    addTone(samples, { at, seconds: 0.2, frequency: frequency * 2, gain: 0.08, decay: 16 })
  }
  return clipSamples(samples)
}

/** Two seconds of hiss to play round and round. Tyres and sand are both this, filtered. */
export function hissBuffer(context: AudioContext): AudioBuffer {
  const next = synthNoise(7)
  return synthBuffer(context, Float32Array.from({ length: SYNTH_SAMPLE_RATE * 2 }, () => next() * 0.5))
}
