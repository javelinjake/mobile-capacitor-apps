import { addNoise, addTone, clipSamples, SYNTH_SAMPLE_RATE } from '@ld/game'

/** Every sound he makes, each drawn in numbers. There are no sound files in the game. */
export const ONE_SHOTS = ['blip-1', 'blip-2', 'blip-3', 'glug', 'yawn', 'pop', 'ding'] as const
export type OneShot = typeof ONE_SHOTS[number]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

/** A bubble coming up: a tone that hops upwards and is gone. */
function blip(pitch: number): Float32Array {
  const samples = silence(0.16)
  addTone(samples, { at: 0, seconds: 0.14, frequency: pitch, slideTo: pitch * 2.1, gain: 0.4, decay: 22 })
  addTone(samples, { at: 0.006, seconds: 0.08, frequency: pitch * 2, slideTo: pitch * 3.4, gain: 0.1, decay: 40 })
  return samples
}

/** Water out of a jug, three times, each a bit lower as the jug empties. */
function glug(): Float32Array {
  const samples = silence(0.85)
  for (const [at, pitch] of [[0, 260], [0.24, 230], [0.5, 205]] as const) {
    addTone(samples, { at, seconds: 0.2, frequency: pitch, slideTo: pitch * 1.75, gain: 0.45, decay: 13 })
    addNoise(samples, { at, seconds: 0.12, gain: 0.35, muffle: 0.86, seed: Math.round(pitch) })
  }
  return samples
}

/** Up a little, then a long way down. He's full. */
function yawn(): Float32Array {
  const samples = silence(1.35)
  addTone(samples, { at: 0, seconds: 0.45, frequency: 240, slideTo: 330, gain: 0.2, decay: 1.2 })
  addTone(samples, { at: 0.42, seconds: 0.9, frequency: 325, slideTo: 130, gain: 0.2, decay: 2.6 })
  addTone(samples, { at: 0.42, seconds: 0.9, frequency: 650, slideTo: 262, gain: 0.05, decay: 3.4 })
  addNoise(samples, { at: 0.05, seconds: 1.2, gain: 0.35, muffle: 0.8, seed: 5 })
  return samples
}

/** Over the top of the jar. */
function pop(): Float32Array {
  const samples = silence(0.3)
  addNoise(samples, { at: 0, seconds: 0.02, gain: 0.6, muffle: 0.4, seed: 3 })
  addTone(samples, { at: 0, seconds: 0.25, frequency: 190, slideTo: 520, gain: 0.5, decay: 14 })
  return samples
}

/** The oven. */
function ding(): Float32Array {
  const samples = silence(1.1)
  for (const [frequency, gain, decay] of [[1318, 0.28, 4], [2637, 0.1, 6], [3951, 0.05, 9]] as const)
    addTone(samples, { at: 0, seconds: 1.1, frequency, gain, decay })
  return samples
}

const MAKERS: Record<OneShot, () => Float32Array> = {
  'blip-1': () => blip(330),
  'blip-2': () => blip(392),
  'blip-3': () => blip(466),
  glug,
  yawn,
  pop,
  ding,
}

export function samplesOf(sound: OneShot): Float32Array {
  return clipSamples(MAKERS[sound]())
}
