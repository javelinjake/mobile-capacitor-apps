import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/** Every short sound, drawn in numbers. There are no sound files in this game. */
export const CALLS = ['ewe', 'lamb', 'ram', 'gate', 'thatllDo', 'owl', 'beep', 'star'] as const
export type Call = typeof CALLS[number]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

/** What makes a noise sound like "aa": the two bands of pitch a mouth held open lets through. */
const MOUTH = [{ at: 780, width: 260, loud: 1 }, { at: 1750, width: 420, loud: 0.55 }]

const throughTheMouth = (pitch: number) => MOUTH.reduce((sum, { at, width, loud }) => sum + loud * Math.exp(-(((pitch - at) / width) ** 2)), 0.05)

interface Voice { pitch: number, seconds: number, wobble: number, seed: number }

/** A bleat: a buzzy voice through an open mouth, wobbling, and falling a little at the end. */
function baa({ pitch, seconds, wobble, seed }: Voice): Float32Array {
  const samples = silence(seconds)
  const breath = synthNoise(seed)
  const voices = Array.from({ length: 14 }, (_, index) => ({ times: index + 1, loud: throughTheMouth(pitch * (index + 1)) }))
  let turn = 0
  for (let i = 0; i < samples.length; i++) {
    const at = i / samples.length
    const second = i / SYNTH_SAMPLE_RATE
    const shake = Math.sin(second * Math.PI * 2 * wobble)
    turn += Math.PI * 2 * pitch * (1.04 - at * 0.14 + shake * 0.018) / SYNTH_SAMPLE_RATE
    const voice = voices.reduce((sum, { times, loud }) => sum + Math.sin(turn * times) * loud, 0)
    // The mouth opens quickly and shuts slowly, and the wobble is what makes it a sheep.
    const mouth = Math.min(1, at / 0.08) * Math.min(1, (1 - at) / 0.35)
    samples[i] = (voice * 0.2 + breath() * 0.03) * mouth * (0.62 + 0.38 * shake)
  }
  return samples
}

/** The latch of a wooden gate, after the last one is in. */
function gate(): Float32Array {
  const samples = silence(0.55)
  const noise = synthNoise(5)
  for (const [at, loud] of [[0, 0.7], [0.13, 0.4]]) {
    const from = Math.floor(at * SYNTH_SAMPLE_RATE)
    for (let i = 0; i < 1400; i++)
      samples[from + i] += noise() * loud * 0.5 * Math.exp(-i / 190)
    addTone(samples, { at, seconds: 0.3, frequency: 175, slideTo: 80, gain: loud, decay: 16 })
    addTone(samples, { at, seconds: 0.1, frequency: 900, gain: loud * 0.2, decay: 50 })
  }
  return samples
}

/** The shepherd calling the dog in: one long note down, one short one up. "That'll do." */
function thatllDo(): Float32Array {
  const samples = silence(0.95)
  addTone(samples, { at: 0, seconds: 0.5, frequency: 1850, slideTo: 1180, gain: 0.32, decay: 2.4 })
  addTone(samples, { at: 0.52, seconds: 0.4, frequency: 1180, slideTo: 1560, gain: 0.34, decay: 4 })
  addTone(samples, { at: 0.52, seconds: 0.4, frequency: 2360, slideTo: 3120, gain: 0.05, decay: 5 })
  return samples
}

/** It is getting dark. */
function owl(): Float32Array {
  const samples = silence(1.5)
  for (const [at, seconds] of [[0, 0.32], [0.5, 0.16], [0.72, 0.75]]) {
    addTone(samples, { at, seconds, frequency: 385, slideTo: 360, gain: 0.34, decay: 3.2 / seconds * 0.6 })
    addTone(samples, { at, seconds, frequency: 770, slideTo: 720, gain: 0.05, decay: 3.2 / seconds * 0.7 })
  }
  return samples
}

/** The car, waiting for them to cross. A polite one. */
function beep(): Float32Array {
  const samples = silence(0.42)
  for (const at of [0, 0.2]) {
    addTone(samples, { at, seconds: 0.14, frequency: 415, gain: 0.2, decay: 5 })
    addTone(samples, { at, seconds: 0.14, frequency: 523, gain: 0.18, decay: 5 })
    addTone(samples, { at, seconds: 0.14, frequency: 1245, gain: 0.05, decay: 8 })
  }
  return samples
}

/** One of the three stars. */
function star(): Float32Array {
  const samples = silence(0.6)
  addTone(samples, { at: 0, seconds: 0.6, frequency: 740, gain: 0.24, decay: 7 })
  addTone(samples, { at: 0, seconds: 0.6, frequency: 1110, gain: 0.12, decay: 9 })
  return samples
}

const MAKERS: Record<Call, () => Float32Array> = {
  ewe: () => baa({ pitch: 262, seconds: 0.62, wobble: 7.5, seed: 1 }),
  lamb: () => baa({ pitch: 455, seconds: 0.42, wobble: 9.5, seed: 2 }),
  ram: () => baa({ pitch: 158, seconds: 0.78, wobble: 6, seed: 3 }),
  gate,
  thatllDo,
  owl,
  beep,
  star,
}

export function samplesOf(call: Call): Float32Array {
  return clipSamples(MAKERS[call]())
}

const PATTER_SECONDS = 2

/** Two seconds of small feet on grass, to play round and round. */
export function patterSamples(): Float32Array {
  const samples = silence(PATTER_SECONDS)
  const noise = synthNoise(17)
  const chance = synthNoise(23)
  const anywhere = () => Math.floor((chance() + 1) / 2 * samples.length)
  for (let foot = 0; foot < 150; foot++) {
    const from = anywhere()
    const loud = 0.12 + (chance() + 1) * 0.1
    const long = 130 + (chance() + 1) * 120
    let soft = 0
    for (let i = 0; i < long * 5; i++) {
      // Smoothed, so it is a thud on turf and not a click on stone.
      soft += (noise() - soft) * 0.16
      // A footstep near the end carries on at the start, so nobody can hear the join.
      samples[(from + i) % samples.length] += soft * loud * 2.4 * Math.exp(-i / long)
    }
  }
  return clipSamples(samples)
}
