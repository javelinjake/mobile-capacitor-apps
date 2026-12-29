import type { LineId } from '@ld/flea-market-core'
import { addNoise, addTone, clipSamples, SYNTH_SAMPLE_RATE } from '@ld/game'

/** The short sounds, each made from arithmetic. Every line of things has its own, so you can hear what you've put down. */

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

/** China: high, thin, and gone at once. */
function clink(): Float32Array {
  const samples = silence(0.4)
  for (const [frequency, gain, decay] of [[2340, 0.24, 17], [3870, 0.15, 22], [5210, 0.08, 30]] as const)
    addTone(samples, { at: 0, seconds: 0.4, frequency, gain, decay })
  addTone(samples, { at: 0.07, seconds: 0.25, frequency: 2510, gain: 0.1, decay: 24 })
  return samples
}

/** Brass, with a match struck under it. */
function brass(): Float32Array {
  const samples = silence(0.5)
  for (const [frequency, gain, decay] of [[880, 0.2, 9], [1410, 0.12, 12], [2230, 0.05, 16]] as const)
    addTone(samples, { at: 0, seconds: 0.5, frequency, gain, decay })
  addNoise(samples, { at: 0, seconds: 0.14, gain: 0.35, muffle: 0.2, seed: 11 })
  return samples
}

/** Tick, tock. */
function ticks(): Float32Array {
  const samples = silence(0.5)
  for (const [at, frequency] of [[0, 1900], [0.24, 1500]] as const) {
    addTone(samples, { at, seconds: 0.05, frequency, gain: 0.3, decay: 75 })
    addNoise(samples, { at, seconds: 0.02, gain: 0.6, muffle: 0.3, seed: 5 })
  }
  return samples
}

/** A chair leg on floorboards. */
function knock(): Float32Array {
  const samples = silence(0.3)
  for (const at of [0, 0.07]) {
    addTone(samples, { at, seconds: 0.14, frequency: 215, slideTo: 170, gain: 0.45, decay: 30 })
    addNoise(samples, { at, seconds: 0.03, gain: 0.7, muffle: 0.7, seed: 21 })
  }
  return samples
}

/** Two notes on something that needs tuning. */
function notes(): Float32Array {
  const samples = silence(0.55)
  for (const [at, frequency] of [[0, 523], [0.12, 662]] as const) {
    addTone(samples, { at, seconds: 0.4, frequency, gain: 0.2, decay: 7 })
    addTone(samples, { at, seconds: 0.4, frequency: frequency * 2.01, gain: 0.08, decay: 9 })
  }
  return samples
}

/** Paper out of a frame. */
function paper(): Float32Array {
  const samples = silence(0.35)
  addNoise(samples, { at: 0, seconds: 0.16, gain: 0.5, muffle: 0.12, seed: 31 })
  addNoise(samples, { at: 0.13, seconds: 0.2, gain: 0.35, muffle: 0.3, seed: 32 })
  return samples
}

/** Blowing the dust off, and something better underneath. */
function dust(): Float32Array {
  const samples = silence(0.85)
  addNoise(samples, { at: 0, seconds: 0.42, gain: 1.1, muffle: 0.62, seed: 41 })
  for (const [at, frequency] of [[0.22, 784], [0.31, 988], [0.4, 1175]] as const)
    addTone(samples, { at, seconds: 0.45, frequency, gain: 0.16, decay: 9 })
  return samples
}

/** A box dragged to the back of the van. */
function van(): Float32Array {
  const samples = silence(0.35)
  addNoise(samples, { at: 0, seconds: 0.2, gain: 1.2, muffle: 0.85, seed: 51 })
  addTone(samples, { at: 0.13, seconds: 0.16, frequency: 128, slideTo: 92, gain: 0.5, decay: 24 })
  return samples
}

/** Coins in the tin, and more of them than you’d think. */
function coins(): Float32Array {
  const samples = silence(0.9)
  for (const [at, frequency] of [[0, 3150], [0.06, 3720], [0.13, 2890], [0.17, 4100], [0.27, 3380], [0.36, 3900]] as const) {
    addTone(samples, { at, seconds: 0.3, frequency, gain: 0.13, decay: 18 })
    addTone(samples, { at, seconds: 0.2, frequency: frequency * 1.47, gain: 0.06, decay: 26 })
  }
  addTone(samples, { at: 0.05, seconds: 0.7, frequency: 1047, gain: 0.12, decay: 6 })
  addTone(samples, { at: 0.18, seconds: 0.7, frequency: 1319, gain: 0.12, decay: 6 })
  return samples
}

/** Into the back of the scrap man’s lorry. */
function scrap(): Float32Array {
  const samples = silence(0.6)
  for (const [at, frequency] of [[0, 412], [0.05, 633], [0.19, 351]] as const)
    addTone(samples, { at, seconds: 0.4, frequency, slideTo: frequency * 0.93, gain: 0.22, decay: 12 })
  addNoise(samples, { at: 0, seconds: 0.3, gain: 0.8, muffle: 0.4, seed: 61 })
  return samples
}

/** The door, on the way out. */
function door(): Float32Array {
  const samples = silence(0.7)
  addTone(samples, { at: 0, seconds: 0.3, frequency: 294, slideTo: 220, gain: 0.22, decay: 6 })
  addNoise(samples, { at: 0.26, seconds: 0.2, gain: 2, muffle: 0.9, seed: 71 })
  addTone(samples, { at: 0.26, seconds: 0.3, frequency: 96, slideTo: 62, gain: 0.7, decay: 14 })
  return samples
}

/** Three bangs of a hammer, then what you’ve paid for. */
function mended(): Float32Array {
  const samples = silence(1.7)
  for (const at of [0, 0.19, 0.38]) {
    addTone(samples, { at, seconds: 0.12, frequency: 340, slideTo: 250, gain: 0.45, decay: 32 })
    addNoise(samples, { at, seconds: 0.03, gain: 0.8, muffle: 0.4, seed: 81 })
  }
  for (const [at, frequency] of [[0.65, 523], [0.75, 659], [0.85, 784], [0.98, 1047]] as const)
    addTone(samples, { at, seconds: 0.7, frequency, gain: 0.18, decay: 5 })
  return samples
}

/** The bell by the door, for opening up. */
function bell(): Float32Array {
  const samples = silence(1.1)
  for (const at of [0, 0.16]) {
    for (const [frequency, gain, decay] of [[1568, 0.2, 5], [3420, 0.08, 8], [784, 0.08, 6]] as const)
      addTone(samples, { at, seconds: 0.9, frequency, gain, decay })
  }
  return samples
}

const MAKERS = {
  'put-tea': clink,
  'put-light': brass,
  'put-time': ticks,
  'put-seat': knock,
  'put-sound': notes,
  'put-art': paper,
  dust,
  van,
  coins,
  scrap,
  door,
  mended,
  bell,
} satisfies Record<`put-${LineId}`, () => Float32Array> & Record<string, () => Float32Array>

export type OneShot = keyof typeof MAKERS
export const ONE_SHOTS = Object.keys(MAKERS) as OneShot[]

export const samplesOf = (sound: OneShot): Float32Array => clipSamples(MAKERS[sound]())
