import { addNoise, addTone, clipSamples, SYNTH_SAMPLE_RATE } from '@ld/game'

/** The short sounds, each drawn in numbers. There are no sound files in this game yet: see docs, "A real thud". */
export const THUDS = ['thud-1', 'thud-2', 'thud-3', 'thud-4'] as const
export const ONE_SHOTS = [...THUDS, 'wall', 'bell', 'lost'] as const
export type OneShot = typeof ONE_SHOTS[number]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

/** A dart going into sisal: a click of the point, then a short, dull knock from the board behind it. */
function thud(seed: number, pitch: number, knock: number): Float32Array {
  const samples = silence(0.24)
  addNoise(samples, { at: 0, seconds: 0.012, gain: 0.5, muffle: 0.2, seed })
  addNoise(samples, { at: 0.002, seconds: 0.09, gain: 2.4, muffle: 0.93, seed: seed + 50 })
  addTone(samples, { at: 0.002, seconds: 0.2, frequency: pitch, slideTo: pitch * 0.6, gain: knock, decay: 26 })
  addTone(samples, { at: 0.004, seconds: 0.08, frequency: pitch * 3.1, gain: 0.1, decay: 55 })
  return samples
}

/** Off the board: it hits the wall, and then the floor. */
function wall(): Float32Array {
  const samples = silence(0.6)
  addNoise(samples, { at: 0, seconds: 0.03, gain: 0.7, muffle: 0.35, seed: 9 })
  addTone(samples, { at: 0, seconds: 0.12, frequency: 210, slideTo: 150, gain: 0.35, decay: 30 })
  addTone(samples, { at: 0.27, seconds: 0.12, frequency: 1450, gain: 0.12, decay: 38 })
  addNoise(samples, { at: 0.27, seconds: 0.03, gain: 0.35, muffle: 0.3, seed: 12 })
  addTone(samples, { at: 0.38, seconds: 0.1, frequency: 1620, gain: 0.07, decay: 42 })
  return samples
}

/** The bell over the bar, for a match won. */
function bell(): Float32Array {
  const samples = silence(1.3)
  for (const [frequency, gain, decay] of [[1046, 0.3, 3.4], [2512, 0.15, 5], [3140, 0.08, 7], [523, 0.1, 4]] as const)
    addTone(samples, { at: 0, seconds: 1.3, frequency, gain, decay })
  return samples
}

/** A match lost: two low notes going the wrong way. */
function lost(): Float32Array {
  const samples = silence(0.75)
  addTone(samples, { at: 0, seconds: 0.35, frequency: 196, gain: 0.35, decay: 7 })
  addTone(samples, { at: 0.2, seconds: 0.55, frequency: 147, slideTo: 138, gain: 0.4, decay: 5 })
  return samples
}

const MAKERS: Record<OneShot, () => Float32Array> = {
  'thud-1': () => thud(3, 118, 0.75),
  'thud-2': () => thud(17, 108, 0.85),
  'thud-3': () => thud(29, 126, 0.7),
  'thud-4': () => thud(41, 113, 0.8),
  wall,
  bell,
  lost,
}

export function samplesOf(sound: OneShot): Float32Array {
  return clipSamples(MAKERS[sound]())
}
